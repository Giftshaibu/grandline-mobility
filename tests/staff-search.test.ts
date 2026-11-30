import { describe, it, expect } from "vitest";
import { parseStaffSearch, staffLabel } from "../src/lib/staff-search";
describe("staff URL state", () => {
  it("uses safe defaults and ignores unsupported query fields", () => {
    expect(
      parseStaffSearch({
        section: "unknown",
        view: "unknown",
        status: "invented",
        record: "../private",
        cursor: "x".repeat(1001),
        admin: true,
      }),
    ).toEqual({ section: "overview", view: "enquiries" });
  });
  it("retains supported filters, pagination and a direct record link", () => {
    const value = {
      section: "providers",
      status: "changes_requested",
      record: "12345678-1234-4234-8234-123456789012",
      cursor: "next/page?",
      q: "  workshop  ",
    };
    expect(parseStaffSearch(value)).toEqual({
      ...value,
      q: "workshop",
      view: "enquiries",
    });
  });
  it("keeps actual ride states and human labels without changing wire values", () => {
    expect(
      parseStaffSearch({
        section: "bookings",
        view: "coordination",
        status: "availability-check",
      }).status,
    ).toBe("availability-check");
    expect(staffLabel("changes_requested")).toBe("Changes requested");
  });
});
