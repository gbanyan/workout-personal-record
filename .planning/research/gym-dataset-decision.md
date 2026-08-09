# Gym-first exercise dataset decision

> Review date: 2026-08-09 (Asia/Taipei)
>
> Scope: a private, self-hosted workout log running on a VPS or NAS. Open data is
> preferred, but every text, image, GIF, and video asset must pass its own
> provenance and license check.

## Decision

Use a curated, gym-first local catalog as the product source of truth. Use
`free-exercise-db` and/or an exported `wger` snapshot as research and seed
inputs, never as a runtime dependency. Import only normalized metadata first;
add media only when the individual asset has an explicit reusable license.

The existing seed already contains roughly 50 common gym movements and records
its source revision in `exercise_metadata`. The next data milestone should
expand the controlled equipment vocabulary before adding hundreds of records:

- free weights: barbell, plates, dumbbell, kettlebell, EZ bar;
- racks and benches: squat rack, power rack, flat/incline/decline bench;
- cable: functional trainer, lat pulldown, seated cable row;
- selectorized machines: chest press, pec deck, leg extension, leg curl;
- plate-loaded machines: leg press, hack squat, plate-loaded row;
- fixed path: Smith machine;
- cardio and bodyweight/suspension as separate lower-priority groups.

This avoids the current flat `machine` label becoming the only answer for
different gym stations and makes filtering useful on a phone.

## Candidate comparison

| Candidate | Useful part | License/provenance decision | Role in this repo |
| --- | --- | --- | --- |
| [wger](https://github.com/wger-project/wger) / [API docs](https://wger.readthedocs.io/en/latest/api/api.html) | Normalized exercise, muscle, equipment and category model; public REST API with filtering and pagination; community translations | The application is AGPL-3.0-or-later, while exercise/ingredient content is licensed per entry. Do not assume one license covers every image or exercise. | Best schema/taxonomy reference and a candidate ETL source. Store source ID, revision, license and attribution per imported record. |
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) / [license](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE.md) | 800+ JSON records with stable IDs, equipment, muscles, instructions and image paths; simple to vendor | Repository license is Unlicense. The upstream repo does not provide a separate per-image rights ledger, so treat media provenance as unresolved until audited. | Safe default for text/category seed after review; current seed intentionally ships no upstream media. |
| [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) | 1,324 records, equipment filters, step arrays, 10 instruction languages, images/GIFs and explicit media IDs | The README says metadata/instruction text is MIT, but media is © Gym visual and governed by separate terms; reuse requires the appropriate media permission/license and attribution. | Useful comparison and possible metadata source; do not copy its media by default. Chinese should be reviewed for zh-TW quality. |
| [Kaggle gym exercises](https://www.kaggle.com/datasets/ambarishdeb/gym-exercises-dataset) | About 470 gym-oriented rows and equipment descriptions | A CC0 label from the uploader does not resolve the README's stated upstream collection from bodybuilding.com. Provenance is not strong enough for the canonical seed. | Research-only candidate; reject for automatic ingestion. |
| [Wikimedia Commons exercise equipment](https://commons.wikimedia.org/wiki/Category:Exercise_equipment) | Large pool of photos/diagrams, often useful for equipment reference | License is file-by-file, not category-wide. Some files are CC0, others require attribution/share-alike or have other terms. | Manual allowlist only; save author, source URL, license and attribution with each asset. |

Commercial sources such as [RepDB](https://repdb.co/free-exercise-dataset/),
[Vital Animations](https://vitalanimations.com/) and [ExerciseDB](https://exercisedb.io/gym-software-exercise-database)
can provide polished gym illustrations, but they are optional paid/licensed
inputs rather than open-data dependencies. They should remain behind a
separate media adapter so the catalog works without them.

## Recommended internal record

The existing `exercises` and `exercise_metadata` tables are a good MVP
boundary, but the next migration should preserve the following fields even if
some remain nullable:

```text
stable_id / slug
localized names (en, zh-TW, fallback)
equipment family + equipment variant
movement pattern (squat, hinge, horizontal push, vertical pull, isolation...)
resistance profile (free-weight, cable, selectorized, plate-loaded, bodyweight)
primary and secondary muscles
bilateral / unilateral
setup, ordered execution steps, cues, expected ROM, common mistakes
source dataset, source ID, source revision, source URL
license, attribution, reviewed_at
media assets: URL/path, type, checksum, license, attribution, source URL
```

Keep this app content separate from personal records. User-owned workout data
should continue to hold load, unit, reps, set type, RPE/RIR, rest, tempo, notes,
and gym-specific settings such as seat/pad/pin position. A source exercise
description must never overwrite those user notes.

## Import and media rules

1. Download a pinned source snapshot into a staging area; do not fetch exercise
   data from the browser or depend on a third-party API at request time.
2. Validate source schema, deduplicate by source ID plus normalized name, map
   equipment into the controlled vocabulary, and emit an add/update/deprecate
   diff before touching SQLite.
3. Store source revision and license metadata for every system row. A missing
   license is a rejected record, not an implicit permission.
4. Keep external media out of the first seed. Prefer small, original SVG
   diagrams produced for this app; otherwise import only an allowlisted asset
   with explicit rights and show attribution in the detail view.
5. Use English as the fallback when a source lacks Traditional Chinese. Do not
   silently label Simplified Chinese as `zh-TW`; review and localize gym terms
   such as cable, selectorized, plate-loaded, rack and Smith machine.
6. Every dataset update gets a license/provenance review and a seed rerun test;
   it must not delete custom exercises or change IDs referenced by old logs.

## Research-agent artifacts

The four Herdr research passes are retained alongside this decision:

- [`gym-equipment-datasets.md`](./gym-equipment-datasets.md)
- [`exercise-media-licensing.md`](./exercise-media-licensing.md)
- [`gym-exercise-guides.md`](./gym-exercise-guides.md)
- [`dataset-audit-v2.md`](./dataset-audit-v2.md)

Those notes are useful raw research. This document is the integration decision
and records the stricter per-asset licensing rule used for implementation.
