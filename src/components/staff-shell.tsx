import Building01Icon from "@hugeicons/core-free-icons/Building01Icon";
import Money01Icon from "@hugeicons/core-free-icons/Money01Icon";
import Time04Icon from "@hugeicons/core-free-icons/Time04Icon";
import type { ReactNode } from "react";
import { StaffWorkspace } from "@grandline/ui";
import DashboardSpeed01Icon from "@hugeicons/core-free-icons/DashboardSpeed01Icon";
import LayoutListIcon from "@hugeicons/core-free-icons/LayoutListIcon";
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon";
import Settings01Icon from "@hugeicons/core-free-icons/Settings01Icon";
import { useStaffNavigation } from "./staff-navigation";

const sections = [
  { id: "overview", label: "Overview", icon: DashboardSpeed01Icon },
  { id: "bookings", label: "Bookings", icon: Mail01Icon },
  { id: "businesses", label: "Businesses", icon: Building01Icon },
  { id: "listings", label: "Listings", icon: LayoutListIcon },
  { id: "billing", label: "Billing", icon: Money01Icon },
  { id: "audit", label: "Audit trail", icon: Time04Icon },
  { id: "settings", label: "Site images & settings", icon: Settings01Icon },
] as const;

export function StaffShell({ children }: { children: ReactNode }) {
  const { search, section } = useStaffNavigation();
  // The legacy enquiry URL renders the same section.
  const activeId = search.section === "requests" ? "bookings" : search.section === "providers" ? "listings" : search.section;
  return (
    <StaffWorkspace fullHeight sections={sections} activeId={activeId} onSelect={section}>
      <section key={search.section} className="staff-workspace" aria-label="Mobility staff workspace">
        <h1 className="mb-7 font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
          {sections.find((entry) => entry.id === activeId)?.label}
        </h1>
        {children}
      </section>
    </StaffWorkspace>
  );
}
