import { StaffThumbnail } from "./staff-thumbnail";
import { DeleteBusinessButton } from "./delete-business-button";
import { useStaffNavigation } from "./staff-navigation";
import { businessProfileResponse } from "../lib/business-profile";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@grandline/ui";
import { businessRequest } from "../lib/business-api";
import type { Session } from "./auth-session";
const page = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      version: z.number(),
      slug: z.string(),
      products: z.array(z.object({ product: z.string(), status: z.string() })),
    }),
  ),
  nextCursor: z.string().nullable(),
});
export function StaffBusinesses({
  session,
  product,
  billing = false,
}: {
  session: Session;
  product: "services" | "mobility";
  billing?: boolean;
}) {
  const { search, update } = useStaffNavigation();
  const [draft, setDraft] = useState(search.q ?? "");
  const status = search.participation ?? "";
  useEffect(()=>setDraft(search.q??""),[search.q]);
  const query = useQuery({
    queryKey: [
      "staff-businesses",
      session.scope,
      product,
      search.q,
      status,
      search.cursor,
    ],
    queryFn: () =>
      businessRequest(
        `/staff/businesses?${new URLSearchParams({ product, q: search.q ?? "", status, limit: "24", ...(search.cursor ? { cursor: search.cursor } : {}) })}`,
        page,
        session.getToken,
      ),
    retry: false,
  });
  return (
    <>
      <form
        className="staff-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: draft.trim() || undefined, cursor: undefined });
        }}
      >
        <label>
          Search businesses
          <input
            value={draft}
            maxLength={120}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <label>
          Participation
          <select
            value={status}
            onChange={(e) =>
              update({
                participation:
                  e.target.value === "enabled"
                    ? "enabled"
                    : e.target.value === "suspended"
                      ? "suspended"
                      : undefined,
                cursor: undefined,
              })
            }
          >
            <option value="">All</option>
            <option value="enabled">Enabled</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
        <Button type="submit">Search</Button>
      </form>
      {query.isPending && <p role="status">Loading businesses…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button variant="text" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {query.data && !query.data.items.length && <p>No matching businesses.</p>}
      <div className="staff-card-grid">
        {query.data?.items.map((row) => (
          <article className="staff-record-card" key={row.id}>
            <StaffBusinessCardImage
              id={row.id}
              name={row.name}
              session={session}
            />
            <div className="staff-card-content">
              <h2>{row.name}</h2>
              <p className="staff-card-status">
                {row.products.find((p) => p.product === product)?.status}
              </p>
              <p className="staff-reference">{row.id}</p>
              <div className="staff-card-actions">
                <a
                  className="button"
                  href={`/staff/businesses/${row.id}?tab=${billing ? "billing" : "profile"}`}
                >
                  {billing ? "Manage billing" : "Manage business"}
                </a>
                <a
                  className="button secondary"
                  href={`/businesses/${row.slug}`}
                >
                  View storefront
                </a>
                <DeleteBusinessButton
                  id={row.id}
                  session={session}
                  onDeleted={() => void query.refetch()}
                />
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="staff-card-actions">
        {search.cursor && (
          <Button
            variant="secondary"
            onClick={() => update({ cursor: undefined })}
          >
            First page
          </Button>
        )}
        {query.data?.nextCursor && (
          <Button
            variant="secondary"
            onClick={() => update({ cursor: query.data!.nextCursor! })}
          >
            Next page
          </Button>
        )}
      </div>
    </>
  );
}
function StaffBusinessCardImage({
  id,
  name,
  session,
}: {
  id: string;
  name: string;
  session: Session;
}) {
  const detail = useQuery({
    queryKey: ["business-profile", session.scope, true, id],
    queryFn: () =>
      businessRequest(
        `/staff/businesses/${id}/profile`,
        businessProfileResponse,
        session.getToken,
      ),
    staleTime: 60000,
    retry: false,
  });
  const business = detail.data?.business;
  const media =
    business?.media.find((m) => m.id === business.profile.mediaIds[0]) ??
    business?.media.find((m) => m.status === "uploaded");
  return (
    <StaffThumbnail
      session={session}
      name={name}
      {...(media
        ? { path: `/staff/businesses/${id}/media/${media.id}/read` }
        : {})}
    />
  );
}
const auditPage = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      businessId: z.string(),
      record: z.string().nullable(),
      business: z.string(),
      title: z.string(),
      type: z.string(),
      actor: z.string(),
      action: z.string(),
      status: z.string().nullable(),
      reason: z.string().nullable(),
      snapshot: z.unknown(),
      createdAt: z.string(),
    }),
  ),
  nextCursor: z.string().nullable(),
});
export function StaffAudit({
  session,
  product,
  businessId,
}: {
  session: Session;
  product: "services" | "mobility";
  businessId?: string;
}) {
  const { search, update } = useStaffNavigation();
  const applied: Record<string, string> = Object.fromEntries(
    Object.entries({
      businessId: businessId ?? search.businessId,
      record: search.record,
      actor: search.actor,
      action: search.action,
      type: search.type,
      status: search.auditStatus,
      from: search.from,
      to: search.to,
    }).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
  const [filters, setFilters] = useState(applied);
  const appliedKey = JSON.stringify(applied);
  useEffect(() => {
    setFilters(JSON.parse(appliedKey) as Record<string, string>);
  }, [appliedKey]);
  const cursor = search.cursor ?? "";
  const setCursor = (cursor: string) => update({ cursor: cursor || undefined });
  const query = useQuery({
    queryKey: ["staff-audit", session.scope, product, applied, cursor],
    queryFn: () =>
      businessRequest(
        `/staff/businesses/audit?${new URLSearchParams({ product, ...Object.fromEntries(Object.entries(applied).filter(([, value]) => value)), ...(cursor ? { cursor } : {}) })}`,
        auditPage,
        session.getToken,
      ),
    retry: false,
  });
  return (
    <>
      <form
        className="mb-6 grid gap-3 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          update({
            businessId: businessId ?? (filters["businessId"] || undefined),
            record: filters["record"] || undefined,
            actor: filters["actor"] || undefined,
            action: filters["action"] || undefined,
            type: filters["type"] || undefined,
            auditStatus: filters["status"] || undefined,
            from: filters["from"] || undefined,
            to: filters["to"] || undefined,
            cursor: undefined,
          });
        }}
      >
        {(
          [
            ["businessId", "Business reference"],
            ["record", "Item reference"],
            ["actor", "Actor"],
            ["action", "Action"],
            ["status", "Review status"],
            ["from", "From"],
            ["to", "To"],
          ] as const
        ).map(([key, label]) => (
          <label className="field" key={key}>
            <span>{label}</span>
            <input
              type={key === "from" || key === "to" ? "date" : "text"}
              value={filters[key] ?? ""}
              onChange={(event) =>
                setFilters((old) => ({ ...old, [key]: event.target.value }))
              }
            />
          </label>
        ))}
        <label className="field">
          <span>Record type</span>
          <select
            value={filters["type"] ?? ""}
            onChange={(event) =>
              setFilters((old) => ({ ...old, type: event.target.value }))
            }
          >
            <option value="">All types</option>
            {[
              "business",
              ...(product === "services"
                ? [
                    "product",
                    "service",
                    "shop",
                    "mobile",
                    "online",
                    "individual",
                    "garage",
                    "supplier",
                    "distributor",
                  ]
                : [
                    "hire",
                    "heavy-duty",
                    "commercial",
                    "logistics",
                    "bike-operator",
                    "kabaza",
                    "taxi-operator",
                  ]),
            ].map((type) => (
              <option value={type} key={type}>
                {type.replaceAll("-", " ")}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit">Filter audit trail</Button>
      </form>
      {query.isPending && <p role="status">Loading audit trail…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button variant="text" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {query.data && !query.data.items.length && (
        <p>No matching audit events.</p>
      )}
      <div className="staff-card-grid">
        {query.data?.items.map((row) => (
          <article
            key={row.id}
            className="staff-record-card staff-card-content"
          >
            <h2 className="font-semibold">{row.title}</h2>
            <p className="text-sm">
              {row.action.replaceAll("_", " ")}
              {row.status ? ` · ${row.status.replaceAll("_", " ")}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {row.business} · {new Date(row.createdAt).toLocaleString()} ·{" "}
              {row.actor}
            </p>
            <a
              className="button secondary"
              href={
                row.record
                  ? `/staff/listings/${row.record}`
                  : row.action === "business_deleted"
                    ? `/staff?section=audit&businessId=${row.businessId}`
                    : `/staff/businesses/${row.businessId}`
              }
            >
              {row.action === "business_deleted"
                ? "View retained history"
                : "Open record"}
            </a>
            <AuditDisclosure
              snapshot={row.snapshot}
              deleted={row.action === "business_deleted"}
            />
            {row.reason && <p className="mt-2 text-sm">{row.reason}</p>}
          </article>
        ))}
      </div>
      {query.data?.nextCursor && (
        <Button
          variant="secondary"
          onClick={() => setCursor(query.data!.nextCursor!)}
        >
          Next page
        </Button>
      )}
      {cursor && (
        <Button variant="text" onClick={() => setCursor("")}>
          First page
        </Button>
      )}
    </>
  );
}

function AuditChanges({ snapshot }: { snapshot: unknown }) {
  if (!snapshot || typeof snapshot !== "object") return null;
  const data = snapshot as Record<string, unknown>,
    before = data["before"],
    after = data["after"];
  if (
    !before ||
    !after ||
    typeof before !== "object" ||
    typeof after !== "object"
  )
    return (
      <p>
        Retained record: {String(data["name"] ?? "Listing")}.{" "}
        {Array.isArray(data["auditEvents"])
          ? `${data["auditEvents"].length} prior business audit events retained.`
          : ""}
      </p>
    );
  const flatten = (value: object) => {
      const record = value as Record<string, unknown>,
        profile = record["profile"];
      return {
        ...record,
        ...(profile && typeof profile === "object" ? profile : {}),
      } as Record<string, unknown>;
    },
    old = flatten(before),
    next = flatten(after);
  const fields = [
    "name",
    "description",
    "location",
    "address",
    "country",
    "categories",
    "serviceAreas",
    "hours",
    "delivery",
    "coverage",
    "website",
    "phone",
    "whatsapp",
    "publishPhone",
    "mediaIds",
  ];
  const display = (value: unknown, key: string) =>
    key === "mediaIds"
      ? `${Array.isArray(value) ? value.length : 0} photos`
      : value === undefined
        ? "Not supplied"
        : typeof value === "boolean"
          ? value
            ? "Yes"
            : "No"
          : Array.isArray(value)
            ? value
                .map((row) =>
                  typeof row === "object"
                    ? Object.values(row).join(": ")
                    : String(row),
                )
                .join(", ")
            : String(value) || "Not supplied";
  const changes = fields.filter(
    (key) => JSON.stringify(old[key]) !== JSON.stringify(next[key]),
  );
  return changes.length ? (
    <dl className="mt-3 divide-y divide-border rounded-md border border-border">
      {changes.map((key) => (
        <div className="grid gap-2 px-3 py-2 text-sm sm:grid-cols-3" key={key}>
          <dt className="text-muted-foreground">
            {key
              .replace(/([A-Z])/g, " $1")
              .replace(/^./, (value) => value.toUpperCase())}
          </dt>
          <dd className="break-words">Before: {display(old[key], key)}</dd>
          <dd className="break-words">After: {display(next[key], key)}</dd>
        </div>
      ))}
    </dl>
  ) : null;
}

function AuditDisclosure({
  snapshot,
  deleted,
}: {
  snapshot: unknown;
  deleted: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide recorded changes" : "View recorded changes"}
      </Button>
      {open && (
        <div>
          <AuditChanges snapshot={snapshot} />
          {deleted && (
            <p>Deletion receipt retains prior business and listing history.</p>
          )}
        </div>
      )}
    </>
  );
}
