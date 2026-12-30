import { useNavigate, useSearch } from "@tanstack/react-router";
import { parseStaffSearch, type StaffSearch } from "../lib/staff-search";
export function useStaffNavigation() {
  const search = parseStaffSearch(useSearch({ strict: false }));
  const navigate = useNavigate();
  function update(patch: Partial<StaffSearch>) {
    void navigate({
      to: "/staff",
      search: (previous) => parseStaffSearch({ ...previous, ...patch }),
    });
  }
  function section(section: StaffSearch["section"]) {
    update({
      section,
      record: undefined,
      businessId: undefined,
      cursor: undefined,
      status: undefined,
      q: undefined,
      view: "enquiries",
    });
  }
  return { search, update, section };
}
