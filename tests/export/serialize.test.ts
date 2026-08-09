import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  serializeWorkoutExportCsv,
  serializeWorkoutExportJson,
} from "../../lib/export/serialize";

describe("workout export serialization", () => {
  it("preserves decimal strings and quotes RFC 4180 cells", () => {
    const csv = serializeWorkoutExportCsv([
      { load: "12.50", notes: 'slow, then "fast"\nsecond line' },
    ]);

    assert.equal(
      csv,
      'load,notes\r\n12.50,"slow, then ""fast""\nsecond line"'
    );
  });

  it("neutralizes spreadsheet formulas in textual cells", () => {
    const csv = serializeWorkoutExportCsv([
      { notes: "=HYPERLINK(\"https://example.test\")", load: 10 },
    ]);

    assert.equal(csv, 'notes,load\r\n"\'=HYPERLINK(""https://example.test"")",10');
  });

  it("uses a versioned JSON envelope", () => {
    assert.deepEqual(JSON.parse(serializeWorkoutExportJson([{ load: "2.50" }])), {
      version: 1,
      rows: [{ load: "2.50" }],
    });
  });
});
