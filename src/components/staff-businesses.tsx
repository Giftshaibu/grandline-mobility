import { EnquiryInbox } from "./notification-center";
import { businessProfileResponse } from "../lib/business-profile";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@grandline/ui";
import { businessRequest } from "../lib/business-api";
import { BusinessProfileEditor } from "./business-profile-editor";
import { BusinessBillingPanel } from "./business-billing-panel";
import type { Session } from "./auth-session";
const page = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      version: z.number(),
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
  const [q, setQ] = useState(""),
    [draft, setDraft] = useState(""),
    [status, setStatus] = useState(""),
    [cursor, setCursor] = useState(""),
    [selected, setSelected] = useState(()=>typeof window === "undefined"?"":new URLSearchParams(window.location.search).get("record")??""),
    [reason, setReason] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["staff-businesses", session.scope, product, q, status, cursor],
    queryFn: () =>
      businessRequest(
        `/staff/businesses?${new URLSearchParams({ product, q, status, limit: "24", ...(cursor ? { cursor } : {}) })}`,
        page,
        session.getToken,
      ),
    retry: false,
  });
  const detail=useQuery({queryKey:["staff-business-selected",session.scope,selected],queryFn:()=>businessRequest(`/staff/businesses/${selected}/profile`,businessProfileResponse,session.getToken),enabled:!!selected,retry:false,gcTime:0});
  const business = detail.data?.business ?? query.data?.items.find(row=>row.id === selected), participation=business?.products.find(row=>row.product === product);
  async function change() {
    if (!business || !participation || !reason.trim() || busy) return;
    const next = participation.status === "enabled" ? "suspended" : "enabled";
    if (
      !window.confirm(
        `${next === "suspended" ? "Suspend" : "Re-enable"} ${business.name}? ${reason}`,
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await businessRequest(
        `/staff/businesses/${business.id}/products/${product}/status`,
        z.unknown(),
        session.getToken,
        "POST",
        { status: next, reason, expectedVersion: business.version },
      );
      setReason("");
      await query.refetch();
      await detail.refetch();
      setMessage("Business participation updated.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Business could not update.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setQ(draft);
          setCursor("");
          setSelected("");
        }}
      >
        <label className="field">
          <span>Search businesses</span>
          <input
            value={draft}
            maxLength={120}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Participation</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setCursor("");
              setSelected("");
            }}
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
      <div className="space-y-3">
        {query.data?.items.map((row) => (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3"
            key={row.id}
          >
            <div>
              <h2 className="font-semibold">{row.name}</h2>
              <p className="text-sm text-muted-foreground">
                {
                  row.products.find((value) => value.product === product)
                    ?.status
                }
              </p>
            </div>
            <Button variant="secondary" onClick={() => setSelected(row.id)}>
              Manage business
            </Button>
          </div>
        ))}
      </div>
      {cursor && (
        <Button
          variant="text"
          onClick={() => {
            setCursor("");
            setSelected("");
          }}
        >
          First page
        </Button>
      )}
      {query.data?.nextCursor && (
        <Button
          variant="secondary"
          onClick={() => {
            setCursor(query.data!.nextCursor!);
            setSelected("");
          }}
        >
          Next page
        </Button>
      )}
      {business && (
        <section className="section space-y-6">
          <h2 className="font-display text-2xl font-bold">{business.name}</h2>
          <nav className="flex flex-wrap gap-4">
            <a
              href={`/staff?section=listings&businessId=${encodeURIComponent(business.id)}`}
            >
              Business catalogue
            </a>
            <a
              href={`/staff?section=audit&businessId=${encodeURIComponent(business.id)}`}
            >
              Business history
            </a>
          </nav>
          {!billing && (
            <BusinessProfileEditor
              key={business.id}
              businessId={business.id}
              session={session}
              staff
              onSaved={()=>{void query.refetch();void detail.refetch();}}
            />
          )}
          <BusinessBillingPanel
            key={business.id}
            businessId={business.id}
            session={session}
            staff
          />
          <EnquiryInbox session={session} product={product} businessId={business.id} staff/>
          <fieldset className="space-y-3">
            <legend className="font-semibold">Business participation</legend>
            <p className="text-sm">
              Participation is separate from listing review, publication and
              billing.
            </p>
            <label className="field">
              <span>Reason</span>
              <textarea
                required
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <Button
              variant="secondary"
              disabled={!reason.trim() || busy}
              onClick={() => void change()}
            >
              {participation?.status === "enabled"
                ? "Suspend business"
                : "Re-enable business"}
            </Button>
            {message && <p role="status">{message}</p>}
          </fieldset>
        </section>
      )}
    </>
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
}: {
  session: Session;
  product: "services" | "mobility";
}) {
  const [filters, setFilters] = useState<Record<string, string>>(() => ({
      businessId:
        typeof window === "undefined"
          ? ""
          : (new URLSearchParams(window.location.search).get("businessId") ??
            ""),
    })),
    [applied, setApplied] = useState(filters),
    [cursor, setCursor] = useState("");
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
          setApplied(filters);
          setCursor("");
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
                ? ["product", "service", "shop", "provider"]
                : [
                    "hire",
                    "heavy-duty",
                    "commercial",
                    "logistics",
                    "bike-operator",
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
      {query.data?.items.map((row) => (
        <article key={row.id} className="border-b border-border py-4">
          <h2 className="font-semibold">
            <a
              href={`/staff?section=${row.record ? "listings" : "businesses"}&record=${encodeURIComponent(row.record ?? row.businessId)}`}
            >
              {row.title}
            </a>
          </h2>
          <p className="text-sm">
            {row.action.replaceAll("_", " ")}
            {row.status ? ` · ${row.status.replaceAll("_", " ")}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.business} · {new Date(row.createdAt).toLocaleString()} ·{" "}
            {row.actor}
          </p>
          <AuditChanges snapshot={row.snapshot}/>
          {row.reason && <p className="mt-2 text-sm">{row.reason}</p>}
        </article>
      ))}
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

function AuditChanges({snapshot}:{snapshot:unknown}){
 if(!snapshot||typeof snapshot!=="object")return null;const data=snapshot as Record<string,unknown>,before=data["before"],after=data["after"];
 if(!before||!after||typeof before!=="object"||typeof after!=="object")return null;
 const flatten=(value:object)=>{const record=value as Record<string,unknown>,profile=record["profile"];return {...record,...(profile&&typeof profile==='object'?profile:{})} as Record<string,unknown>;},old=flatten(before),next=flatten(after);
 const fields=["name","description","location","address","country","categories","serviceAreas","hours","delivery","coverage","website","phone","whatsapp","publishPhone","mediaIds"];
 const display=(value:unknown,key:string)=>key==='mediaIds'?`${Array.isArray(value)?value.length:0} photos`:value===undefined?'Not supplied':typeof value==='boolean'?(value?'Yes':'No'):Array.isArray(value)?value.map(row=>typeof row==='object'?Object.values(row).join(': '):String(row)).join(', '):String(value)||'Not supplied';
 const changes=fields.filter(key=>JSON.stringify(old[key])!==JSON.stringify(next[key]));return changes.length?<dl className="mt-3 divide-y divide-border rounded-md border border-border">{changes.map(key=><div className="grid gap-2 px-3 py-2 text-sm sm:grid-cols-3" key={key}><dt className="text-muted-foreground">{key.replace(/([A-Z])/g,' $1').replace(/^./,value=>value.toUpperCase())}</dt><dd className="break-words">Before: {display(old[key],key)}</dd><dd className="break-words">After: {display(next[key],key)}</dd></div>)}</dl>:null;
}
