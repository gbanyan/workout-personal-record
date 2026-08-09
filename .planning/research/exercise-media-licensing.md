# Exercise Media Licensing Research

This document outlines the licensing details of various exercise databases and media sources for use in a personal self-hosted workout app.

## Candidate Sources

> Raw research pass. The integrated decision in `gym-dataset-decision.md`
> supersedes blanket media-safety wording: repository/data licenses do not
> automatically clear third-party images or GIFs.

### 1. yuhonas/free-exercise-db (metadata-first candidate)
* **Dataset License**: The repository publishes an Unlicense for its code/data.
* **Media License**: The repository exposes image paths but does not provide a
  per-asset rights ledger; do not assume every image is Public Domain without
  auditing provenance.
* **Attribution Requirements**: Follow the actual asset/source terms; do not
  infer "none" from the repository-level license.
* **Media URLs/API**: Available as a static JSON dataset on GitHub containing paths to images/GIFs. ([GitHub Repo](https://github.com/yuhonas/free-exercise-db))
* **Permissions**: The text/data license is permissive; media permissions must
  be established separately.
* **Restrictions**: Media provenance is unresolved until reviewed.
* **Safety/Status**: ✅ **Safe for metadata-first use**; media is not approved
  by default.

### 2. wger
* **Dataset License**: CC-BY-SA 3.0 (Creative Commons Attribution Share-Alike)
* **Media License**: Mixed. Assets vary individually (CC-BY-SA, CC-BY, Public Domain).
* **Attribution Requirements**: Required on a per-asset basis (using the `license_author` and `license` metadata fields).
* **Media URLs/API**: REST API provided via a self-hosted backend instance. 
* **Permissions**: Commercial, derivative, and self-hosted use permitted, provided the terms of CC-BY-SA 3.0 are met.
* **Restrictions**: The "Share-Alike" provision means derivative databases must also be shared under CC-BY-SA. The mixed media licensing requires you to track and accurately display attribution per image/video, which can complicate the frontend UI.
* **Safety/Status**: ✅ **Safe** (with caveats). Requires diligent attribution and metadata handling.

### 3. ExerciseDB.io / exercisedb-api
* **Dataset License**: AGPL-3.0 for API codebase; commercial JSON/GIF downloads are under a restrictive proprietary limited-use license.
* **Media License**: Proprietary (for official datasets) or unknown/unverified (in community forks).
* **Attribution Requirements**: Varies. Check the specific repository or commercial terms.
* **Media URLs/API**: Exercisedb.io (paid download) or various GitHub forks (REST API / JSON).
* **Permissions**: Self-hosting the API open-source project requires your code interacting with it to comply with AGPL-3.0. Commercial media usage requires purchasing a license (which forbids reselling the raw assets).
* **Restrictions**: Strong copyleft (AGPL) for API code. Commercial media usage has strict anti-competition/redistribution limits. Free forks often contain uncleared/ripped media.
* **Safety/Status**: ⚠️ **Flagged as Unsafe/High Risk** for unquestioned open usage. Requires careful navigation of legal terms or a paid commercial license.

### 4. MuscleWiki
* **Dataset License**: Proprietary / Copyrighted.
* **Media License**: Proprietary / Copyrighted.
* **Attribution Requirements**: Usage without a paid API plan is strictly forbidden.
* **Media URLs/API**: Paid API access only.
* **Permissions**: Commercial and self-hosted use is ONLY allowed under their paid API agreement. No open-source or free use rights.
* **Restrictions**: Closed proprietary system. Scraping or unofficial use violates terms of service and copyright.
* **Safety/Status**: ⚠️ **Flagged as Unsafe**. Do not use without an official paid contract.

## Conclusion and Recommendation

**Recommendation**: **yuhonas/free-exercise-db**

For a personal self-hosted workout app, `yuhonas/free-exercise-db` is by far the easiest and safest choice. It is distributed under the Unlicense, putting both the structural dataset and the media directly into the public domain. This avoids all complexities associated with per-image attribution (wger) or copyleft/commercial restrictions (ExerciseDB/MuscleWiki). 

If a fully-fledged backend is desired instead of a static JSON file, **wger** is the best established open-source alternative, provided you are willing to implement the required per-asset attribution logic in your application.
