import { useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import DashboardSpeed01Icon from "@hugeicons/core-free-icons/DashboardSpeed01Icon";
import LayoutListIcon from "@hugeicons/core-free-icons/LayoutListIcon";
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon";
import Settings01Icon from "@hugeicons/core-free-icons/Settings01Icon";
import Menu01Icon from "@hugeicons/core-free-icons/Menu01Icon";
import { useStaffNavigation } from "./staff-navigation";

// Native modal follows the standalone marketplace's existing Sheet pattern.
export function StaffSheet({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="button secondary"
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        className="staff-sheet"
        aria-label={label}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <header>
          <h2>{label}</h2>
          <button
            type="button"
            className="button secondary"
            onClick={() => dialog.current?.close()}
          >
            Close {label.toLowerCase()}
          </button>
        </header>
        <div
          onClick={(event) => {
            if (
              (event.target as HTMLElement).closest("[data-staff-navigation]")
            )
              dialog.current?.close();
          }}
        >
          {children}
        </div>
      </dialog>
    </>
  );
}
export function StaffShell({
  product,
  children,
}: {
  product: "Services" | "Mobility";
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const { search, section } = useStaffNavigation();
  const entries = [
    { id: "overview" as const, label: "Overview", icon: DashboardSpeed01Icon },
    {
      id:
        product === "Services" ? ("requests" as const) : ("bookings" as const),
      label: product === "Services" ? "Requests" : "Bookings",
      icon: Mail01Icon,
    },
    { id: "providers" as const, label: "Providers", icon: LayoutListIcon },
    { id: "settings" as const, label: "Settings", icon: Settings01Icon },
  ];
  const rows = (compact = false) => (
    <nav aria-label="Staff workspace">
      {entries.map((entry) => (
        <button
          type="button"
          data-staff-navigation
          key={entry.id}
          title={entry.label}
          aria-label={entry.label}
          aria-current={search.section === entry.id ? "page" : undefined}
          onClick={() => section(entry.id)}
        >
          <HugeiconsIcon icon={entry.icon} size={20} />
          {!compact && <span>{entry.label}</span>}
        </button>
      ))}
    </nav>
  );
  return (
    <section
      className={`staff-workspace ${collapsed ? "staff-collapsed" : ""}`}
      aria-label={`${product} staff workspace`}
    >
      <div className="staff-container">
        <div className="staff-mobile-menu">
          <StaffSheet label="Staff menu">{rows()}</StaffSheet>
        </div>
        <div className="staff-layout">
          <aside className="staff-rail">
            <button
              className="staff-collapse"
              type="button"
              aria-expanded={!collapsed}
              aria-label={
                collapsed ? "Expand staff menu" : "Collapse staff menu"
              }
              onClick={() => setCollapsed(!collapsed)}
            >
              <HugeiconsIcon icon={Menu01Icon} size={20} />
              {!collapsed && "Staff workspace"}
            </button>
            {rows(collapsed)}
          </aside>
          <div className="staff-content" key={search.section}>
            <header className="staff-page-heading">
              <div>
                <h1>
                  {entries.find((entry) => entry.id === search.section)
                    ?.label ?? "Overview"}
                </h1>
                <p>
                  {product === "Services"
                    ? "Manage service enquiries and provider listings."
                    : "Manage transport enquiries, coordination and providers."}
                </p>
              </div>
            </header>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
