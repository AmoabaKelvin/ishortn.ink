import { describe, expect, it } from "bun:test";

import { filePlanRows } from "./file-plan-rows";

const freeColumn = Object.fromEntries(filePlanRows.map((row) => [row.label, row.values[0]]));

describe("filePlanRows", () => {
  it("fills the Free column from the plan constants", () => {
    expect(freeColumn).toEqual({
      Price: "$0",
      "New short links per month": "30",
      "Tracked clicks per month": "1,000",
      "Date range in the dashboard": "Last 7 days",
      "QR codes": "5",
      "Password on a link": "No",
      "Email when a link's destination stops loading": "No",
      "Custom domains": "None",
    });
  });
});
