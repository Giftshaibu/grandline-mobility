import { BusinessProfileEditor } from "./business-profile-editor";
import { OwnerCatalogueCard } from "./owner-catalogue-card";
import { useEffect, useRef, useState } from "react";
import { Button, CatalogueGrid, SectionHeading } from "@grandline/ui";
import {
  applicationPage,
  businessPage,
  businessRequest,
  type SavedApplication,
} from "../lib/business-api";
import type { Session } from "./auth-session";
import { OwnerListingActions } from "./owner-listing-actions";
import { BusinessBillingPanel } from "./business-billing-panel";

const product = "mobility" as "services" | "mobility";
const statusLabel: Record<string, string> = {
  draft: "Draft",
  pending: "In review",
  approved: "Approved",
  rejected: "Not approved",
  changes_requested: "Changes requested",
};
const isProfile = (row: SavedApplication) =>
  product === "services" &&
  row.payload["type"] !== "product" &&
  row.payload["type"] !== "service";
const editPath = (row: SavedApplication) =>
  `${product === "mobility" ? "/list" : isProfile(row) ? "/list-your-business" : "/products/new"}?application=${encodeURIComponent(row.id)}`;

export function OwnerCatalogue({ session, selectedBusinessId }: { session: Session; selectedBusinessId?: string }) {
  const [businesses, setBusinesses] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [businessId, setBusinessId] = useState(selectedBusinessId ?? "");
  const [applications, setApplications] = useState<SavedApplication[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [billing, setBilling] = useState(false), [profile, setProfile] = useState(false);
  const generation = useRef(0);
  async function loadBusinesses() {
    setBusy(true);
    setMessage("");
    try {
      const token = await session.getToken();
      if (!token) throw new Error("Sign in again.");
      const rows: typeof businesses = [],
        seen = new Set<string>();
      let next: string | null = null;
      do {
        const page: { items: typeof businesses; nextCursor: string | null } =
          await businessRequest(
            `/businesses?limit=50${next ? `&cursor=${encodeURIComponent(next)}` : ""}`,
            businessPage,
            token,
          );
        rows.push(...page.items);
        next = page.nextCursor;
        if (next && seen.has(next))
          throw new Error("Businesses could not load. Please retry.");
        if (next) seen.add(next);
      } while (next);
      setBusinesses(rows);
      setBusinessId((current) =>
        selectedBusinessId ?? (rows.some((row) => row.id === current) ? current : (rows[0]?.id ?? "")),
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Businesses could not load.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function load(next?: string) {
    if (!businessId) return;
    const current = generation.current;
    setBusy(true);
    setMessage("");
    try {
      const token = await session.getToken();
      if (!token) throw new Error("Sign in again.");
      const params = new URLSearchParams({ businessId, limit: "24" });
      if (next) params.set("cursor", next);
      const page = await businessRequest(
        `/${product}/applications?${params}`,
        applicationPage,
        token,
      );
      if (current !== generation.current) return;
      setApplications((old) => (next ? [...old, ...page.items] : page.items));
      setCursor(page.nextCursor);
    } catch (error) {
      if (current === generation.current)
        setMessage(
          error instanceof Error ? error.message : "Listings could not load.",
        );
    } finally {
      if (current === generation.current) setBusy(false);
    }
  }
  useEffect(() => {
    void loadBusinesses();
    return () => {
      generation.current++;
    };
  }, []);
  useEffect(() => {
    generation.current++;
    setApplications([]);
    setCursor(null);
    setBilling(false);
    setProfile(false);
    if (businessId) void load();
  }, [businessId]);
  const business = businesses.find((row) => row.id === businessId);
  const actions = (row: SavedApplication) => (
    <OwnerListingActions
      application={row}
      session={session}
      product={product}
      editPath={editPath(row)}
      onChanged={(updated) =>
        setApplications((old) =>
          old.map((item) => (item.id === updated.id ? updated : item)),
        )
      }
    />
  );
  return (
    <>
      {!selectedBusinessId && <label className="field">
        <span>Business</span>
        <select
          value={businessId}
          onChange={(event) => setBusinessId(event.target.value)}
          disabled={busy}
        >
          <option value="">Choose business</option>
          {businesses.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>
      </label>}
      {business && (
        <>
          <div className="owner-heading">
            <h2>{business.name}</h2>
            <div className="owner-row-actions">
              {product === "services" ? (
                <>
                  <a
                    className="button"
                    href={`/products/new?business=${businessId}&type=product`}
                  >
                    Add product
                  </a>
                  <a
                    className="button secondary"
                    href={`/products/new?business=${businessId}&type=service`}
                  >
                    Add service
                  </a>
                </>
              ) : (
                <a className="button" href={`/list?business=${businessId}`}>
                  Add vehicle or transport service
                </a>
              )}
              <Button
                variant="text"
                aria-expanded={billing}
                onClick={() => setBilling((value) => !value)}
              >
                Business billing
              </Button>
            </div>
          </div>
          <div className="owner-row-actions"><Button variant="secondary" aria-expanded={profile} onClick={()=>setProfile(value=>!value)}>Edit business profile and photos</Button><a className="button secondary" href="/saved">Saved</a><a className="button secondary" href="/compare">Compare</a></div>
          {profile && <section className="section"><BusinessProfileEditor key={businessId} businessId={businessId} session={session}/></section>}
          {billing && (
            <BusinessBillingPanel
              key={businessId}
              businessId={businessId}
              session={session}
            />
          )}
        </>
      )}
      {busy && <p role="status">Loading your catalogue…</p>}
      {message && (
        <p role="alert">
          {message}{" "}
          <Button
            variant="text"
            disabled={busy}
            onClick={() => void (businessId ? load() : loadBusinesses())}
          >
            Retry
          </Button>
        </p>
      )}
      {!busy && !message && !businesses.length && (
        <p>
          No businesses yet.{" "}
          <a href={product === "services" ? "/list-your-business" : "/list"}>
            List your business
          </a>
          .
        </p>
      )}
      {applications.filter(isProfile).map((row) => (
        <section key={row.id} className="section">
          <SectionHeading title="Business profile" />
          <p>{String(row.payload["name"] || business?.name || "Business")}</p>
          <p>
            {statusLabel[row.status]}
            {row.publication?.published ? " · Live" : ""}
          </p>
          {actions(row)}
        </section>
      ))}
      {business && (
        <>
          <SectionHeading
            title={
              product === "services"
                ? "Products & services"
                : "Vehicles & transport services"
            }
          />
          {!busy &&
            !message &&
            !applications.filter((row) => !isProfile(row)).length && (
              <p>No listings yet.</p>
            )}
          <CatalogueGrid>
            {applications
              .filter((row) => !isProfile(row))
              .map((row) => {
                const href = row.publication?.published
                  ? `/${product === "services" ? "products" : String(row.payload["type"])}/${encodeURIComponent(row.publication.slug)}`
                  : editPath(row);
                const reason = ["rejected", "changes_requested"].includes(
                  row.status,
                )
                  ? row.events.find((event) => event.reason)?.reason
                  : undefined;
                return (
                  <div key={row.id}>
                    <OwnerCatalogueCard
                      application={row}
                      session={session}
                      product={product}
                      href={href}
                      status={`${statusLabel[row.status]}${row.publication?.published ? " · Live" : ""}`}
                    />
                    {reason && <p className="field-hint">{reason}</p>}
                    <div className="owner-row-actions">{actions(row)}</div>
                  </div>
                );
              })}
          </CatalogueGrid>
        </>
      )}
      {cursor && (
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => void load(cursor)}
        >
          Load more
        </Button>
      )}
      {session.staff && (
        <p>
          <a href="/staff">Staff workspace</a>
        </p>
      )}
    </>
  );
}
