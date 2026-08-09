import csv
import io
import json
import sqlite3
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def apply_migration(connection: sqlite3.Connection, migration: Path) -> None:
    if migration.name == "0002_normalize_workout_domain.sql":
        connection.commit()
        connection.execute("PRAGMA foreign_keys = OFF")
    connection.executescript(migration.read_text())
    connection.execute("PRAGMA foreign_keys = ON")


def migrated_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(":memory:")
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    for migration in sorted((ROOT / "migrations").glob("[0-9][0-9][0-9][0-9]_*.sql")):
        apply_migration(connection, migration)
    return connection


class MigrationUpgradeTests(unittest.TestCase):
    def test_empty_bootstrap_applies_every_migration(self) -> None:
        connection = migrated_connection()
        try:
            tables = {
                row[0]
                for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                )
            }
            self.assertIn("workout_exercises", tables)
            self.assertIn("exercise_metadata", tables)
            self.assertEqual(connection.execute("PRAGMA foreign_key_check").fetchall(), [])
        finally:
            connection.close()

    def test_legacy_sets_are_preserved_and_normalized(self) -> None:
        connection = sqlite3.connect(":memory:")
        connection.execute("PRAGMA foreign_keys = ON")
        migrations = ROOT / "migrations"
        try:
            apply_migration(connection, migrations / "0001_initial.sql")
            connection.execute(
                "INSERT INTO user(id, email, createdAt, updatedAt) VALUES ('u1', 'u1@example.test', 1, 1)"
            )
            connection.execute(
                "INSERT INTO exercises(id, canonical_name, muscle_group, is_custom) VALUES ('e1', 'bench', 'chest', 0)"
            )
            connection.execute(
                "INSERT INTO workouts(id, user_id, date) VALUES ('w1', 'u1', '2026-08-01')"
            )
            connection.executemany(
                "INSERT INTO sets(id, workout_id, exercise_id, weight, reps, set_number) VALUES (?, 'w1', 'e1', ?, 8, ?)",
                [("s1", 10, 1), ("s2", 12, 2)],
            )
            apply_migration(connection, migrations / "0002_normalize_workout_domain.sql")
            apply_migration(
                connection, migrations / "0003_enforce_workout_exercise_identity.sql"
            )
            apply_migration(
                connection, migrations / "0004_activity_and_cardio_metrics.sql"
            )

            self.assertEqual(
                connection.execute("SELECT COUNT(*) FROM workout_exercises").fetchone()[0],
                1,
            )
            self.assertEqual(connection.execute("SELECT COUNT(*) FROM sets").fetchone()[0], 2)
            self.assertEqual(
                connection.execute(
                    "SELECT exercise_type FROM exercises WHERE id = 'e1'"
                ).fetchone()[0],
                "strength",
            )
            self.assertEqual(
                connection.execute(
                    "SELECT load, distance_unit, heart_rate_avg, calories FROM sets WHERE id = 's1'"
                ).fetchone(),
                ("10", "km", None, None),
            )
            self.assertEqual(connection.execute("PRAGMA foreign_key_check").fetchall(), [])
        finally:
            connection.close()

    def test_duplicate_normalized_blocks_fail_without_deleting_data(self) -> None:
        connection = sqlite3.connect(":memory:")
        connection.execute("PRAGMA foreign_keys = ON")
        migrations = ROOT / "migrations"
        try:
            apply_migration(connection, migrations / "0001_initial.sql")
            apply_migration(connection, migrations / "0002_normalize_workout_domain.sql")
            connection.execute(
                "INSERT INTO user(id, email, createdAt, updatedAt) VALUES ('u1', 'u1@example.test', 1, 1)"
            )
            connection.execute(
                "INSERT INTO exercises(id, canonical_name, muscle_group, is_custom) VALUES ('e1', 'bench', 'chest', 0)"
            )
            connection.execute(
                "INSERT INTO workouts(id, user_id, date) VALUES ('w1', 'u1', '2026-08-01')"
            )
            connection.executemany(
                "INSERT INTO workout_exercises(id, workout_id, exercise_id, position) VALUES (?, 'w1', 'e1', ?)",
                [("we1", 1), ("we2", 2)],
            )

            with self.assertRaisesRegex(
                sqlite3.IntegrityError,
                "migration_0003_duplicate_blocks_merge_required_no_rows_changed",
            ):
                apply_migration(
                    connection,
                    migrations / "0003_enforce_workout_exercise_identity.sql",
                )

            self.assertEqual(
                connection.execute("SELECT COUNT(*) FROM workout_exercises").fetchone()[0],
                2,
            )
        finally:
            connection.close()


class DataSecurityContractTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db = migrated_connection()
        self.db.executemany(
            "INSERT INTO user(id, email, createdAt, updatedAt) VALUES (?, ?, 1, 1)",
            [("u1", "u1@example.test"), ("u2", "u2@example.test")],
        )
        self.db.executemany(
            "INSERT INTO exercises(id, canonical_name, muscle_group, is_custom, user_id) VALUES (?, ?, 'chest', ?, ?)",
            [("system", "bench", 0, None), ("u1custom", "secret", 1, "u1")],
        )
        self.db.executemany(
            "INSERT INTO exercise_aliases(id, exercise_id, alias, language, is_primary) VALUES (?, ?, ?, 'en', 1)",
            [("a-system", "system", "Bench",), ("a-custom", "u1custom", "Secret",)],
        )
        self.db.executemany(
            "INSERT INTO workouts(id, user_id, date) VALUES (?, ?, ?)",
            [("w1", "u1", "2026-08-01"), ("w2", "u2", "2026-08-01")],
        )
        self.db.executemany(
            "INSERT INTO workout_exercises(id, workout_id, exercise_id, position) VALUES (?, ?, ?, 1)",
            [("we1", "w1", "system"), ("we2", "w2", "system")],
        )
        self.db.execute(
            "INSERT INTO sets(id, workout_exercise_id, set_number, load, load_unit, reps) VALUES ('s1', 'we1', 1, '12.50', 'kg', 8)"
        )
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()

    def test_cross_user_read_does_not_return_workout(self) -> None:
        row = self.db.execute(
            "SELECT id FROM workouts WHERE id = ? AND user_id = ?", ("w1", "u2")
        ).fetchone()
        self.assertIsNone(row)

    def test_cross_user_write_requires_owned_workout_and_visible_exercise(self) -> None:
        self.db.execute(
            """
            INSERT INTO workout_exercises(id, workout_id, exercise_id, position)
            SELECT 'attack-we', ?, ?, 2
            WHERE EXISTS (SELECT 1 FROM workouts WHERE id = ? AND user_id = ?)
              AND EXISTS (
                SELECT 1 FROM exercises
                WHERE id = ? AND (is_custom = 0 OR user_id = ?)
              )
            """,
            ("w1", "u1custom", "w1", "u2", "u1custom", "u2"),
        )
        self.assertEqual(self.db.execute("SELECT changes()").fetchone()[0], 0)
        self.assertIsNone(self.db.execute("SELECT 1 FROM workout_exercises WHERE id = 'attack-we'").fetchone())

    def test_cross_user_delete_does_not_remove_set(self) -> None:
        self.db.execute(
            """
            DELETE FROM sets
            WHERE id = ?
              AND EXISTS (
                SELECT 1
                FROM workout_exercises we
                JOIN workouts w ON w.id = we.workout_id
                WHERE we.id = sets.workout_exercise_id AND w.user_id = ?
              )
            """,
            ("s1", "u2"),
        )
        self.assertEqual(self.db.execute("SELECT changes()").fetchone()[0], 0)
        self.assertIsNotNone(self.db.execute("SELECT 1 FROM sets WHERE id = 's1'").fetchone())

    def test_decimal_and_domain_fields_round_trip_in_json_and_csv(self) -> None:
        row = dict(
            self.db.execute(
                """
                SELECT w.date, we.position, s.load, s.load_unit, s.reps,
                       s.set_type, s.rest_seconds, s.duration_seconds,
                       s.distance, s.side, s.tempo, s.notes, s.completed
                FROM sets s
                JOIN workout_exercises we ON we.id = s.workout_exercise_id
                JOIN workouts w ON w.id = we.workout_id
                WHERE w.user_id = 'u1'
                """
            ).fetchone()
        )
        self.assertEqual(row["load"], "12.50")
        self.assertEqual(json.loads(json.dumps(row))["load"], "12.50")

        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=list(row))
        writer.writeheader()
        writer.writerow(row)
        parsed = next(csv.DictReader(io.StringIO(output.getvalue())))
        self.assertEqual(parsed["load"], "12.50")
        self.assertEqual(parsed["load_unit"], "kg")

    def test_constraints_and_foreign_keys_are_enabled(self) -> None:
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO sets(id, workout_exercise_id, set_number, load, load_unit, reps) VALUES ('bad', 'we1', 1, '1', 'kg', 1)"
            )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO sets(id, workout_exercise_id, set_number, load, load_unit, reps, rpe) VALUES ('bad-rpe', 'we1', 2, '1', 'kg', 1, 11)"
            )

    def test_cardio_and_hiit_metrics_accept_duration_only_sets(self) -> None:
        self.db.execute(
            "INSERT INTO exercises(id, canonical_name, muscle_group, exercise_type, is_custom) VALUES ('hiit', 'hiit-circuit', 'hiit', 'hiit', 0)"
        )
        self.db.execute(
            "INSERT INTO workout_exercises(id, workout_id, exercise_id, position) VALUES ('we-hiit', 'w1', 'hiit', 2)"
        )
        self.db.execute(
            """
            INSERT INTO sets(
              id, workout_exercise_id, set_number, set_type, load, load_unit,
              reps, duration_seconds, distance_unit, heart_rate_avg,
              heart_rate_max, calories
            ) VALUES ('hiit-interval', 'we-hiit', 1, 'interval', '0', 'none',
                      NULL, 45, 'km', 140, 170, 12)
            """
        )
        self.db.execute(
            "INSERT INTO sets(id, workout_exercise_id, set_number, set_type, load, load_unit, duration_seconds) VALUES ('hiit-recovery', 'we-hiit', 2, 'recovery', '0', 'none', 15)"
        )

        row = self.db.execute(
            "SELECT set_type, reps, duration_seconds, heart_rate_avg, heart_rate_max, calories FROM sets WHERE id = 'hiit-interval'"
        ).fetchone()
        self.assertEqual(tuple(row), ("interval", None, 45, 140, 170, 12))

        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO sets(id, workout_exercise_id, set_number, load, load_unit, distance_unit) VALUES ('bad-unit', 'we-hiit', 3, '0', 'none', 'mile')"
            )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO sets(id, workout_exercise_id, set_number, load, load_unit, heart_rate_avg) VALUES ('bad-hr', 'we-hiit', 3, '0', 'none', 29)"
            )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO sets(id, workout_exercise_id, set_number, load, load_unit, heart_rate_avg, heart_rate_max) VALUES ('bad-hr-order', 'we-hiit', 3, '0', 'none', 180, 170)"
            )

    def test_workout_has_only_one_block_per_exercise(self) -> None:
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO workout_exercises(id, workout_id, exercise_id, position) VALUES ('duplicate', 'w1', 'system', 2)"
            )


if __name__ == "__main__":
    unittest.main()
