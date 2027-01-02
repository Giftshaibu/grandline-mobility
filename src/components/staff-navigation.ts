import { useNavigate, useSearch, useParams } from "@tanstack/react-router";
import { parseStaffSearch, type StaffSearch } from "../lib/staff-search";
export function useStaffNavigation() {
  const raw = useSearch({ strict: false });
  const params = useParams({ strict: false }) as {
    businessId?: string;
    listingId?: string;
    enquiryId?: string;
    rideId?: string;
  };
  const search = parseStaffSearch({
    ...raw,
    ...(params.businessId
      ? { section: "businesses", businessId: params.businessId }
      : params.listingId
        ? { section: "listings", record: params.listingId }
        : params.enquiryId
          ? { section: "requests", view: "enquiries", record: params.enquiryId }
          : params.rideId
            ? {
                section: "bookings",
                view: "coordination",
                record: params.rideId,
              }
            : {}),
  });
  const navigate = useNavigate();
  function update(patch: Partial<StaffSearch>) {
    void navigate({
      to: params.businessId
        ? `/staff/businesses/${params.businessId}`
        : "/staff",
      search: (previous) => parseStaffSearch({ ...previous, ...patch }),
    });
  }
  function section(section: StaffSearch["section"]) {
    void navigate({
      to: "/staff",
      search: parseStaffSearch({
        section,
        record: undefined,
        businessId: undefined,
        cursor: undefined,
        status: undefined,
        q: undefined,
        view: "enquiries",
      }),
    });
  }
  return { search, update, section };
}
