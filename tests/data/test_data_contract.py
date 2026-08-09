import csv
import io
import json
import sqlite3
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def migrated_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(":memory:")
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.executescript((ROOT / "migrations/0001_initial.sql").read_text())
    connection.execute("PRAGMA foreign_keys = OFF")
    connection.executescript((ROOT / "migrations/0002_normalize_workout_domain.sql").read_text())
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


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


if __name__ == "__main__":
    unittest.main()
