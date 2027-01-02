import { useBlocker } from "@tanstack/react-router";
import { paths } from "../lib/categories";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@grandline/ui";
import { businessRequest } from "../lib/business-api";
import {
  businessProfileResponse,
  type BusinessProfile,
} from "../lib/business-profile";
import type { Session } from "./auth-session";
import { BusinessPhotos } from "./business-photos";
export function BusinessProfileEditor({
  businessId,
  session,
  staff = false,
  onSaved,
}: {
  businessId: string;
  session: Session;
  staff?: boolean;
  onSaved?: () => void;
}) {
  const path = `${staff ? "/staff" : ""}/businesses/${businessId}`;
  const query = useQuery({
    queryKey: ["business-profile", session.scope, staff, businessId],
    queryFn: () =>
      businessRequest(
        `${path}/profile`,
        businessProfileResponse,
        session.getToken,
      ),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  if (query.isPending) return <p role="status">Loading business profile…</p>;
  if (!query.data)
    return (
      <p role="alert">
        {query.error?.message}
        <Button variant="text" onClick={() => void query.refetch()}>
          Retry
        </Button>
      </p>
    );
  return (
    <Editor
      key={businessId}
      business={query.data.business}
      path={path}
      session={session}
      staff={staff}
      onSaved={onSaved}
    />
  );
}
function Editor({
  business,
  path,
  session,
  staff,
  onSaved,
}: {
  business: typeof businessProfileResponse._type.business;
  path: string;
  session: Session;
  staff: boolean;
  onSaved?: (() => void) | undefined;
}) {
  const [name, setName] = useState(business.name),
    [profile, setProfile] = useState(business.profile),
    [version, setVersion] = useState(business.version),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify({ name: business.name, profile: business.profile }),
  );
  const dirty = baseline !== JSON.stringify({ name, profile });
  useBlocker({
    shouldBlockFn: () =>
      dirty &&
      !window.confirm(
        "Leave this business profile and discard unsaved changes?",
      ),
    enableBeforeUnload: dirty,
  });
  const update = <K extends keyof BusinessProfile>(
    key: K,
    value: BusinessProfile[K],
  ) => setProfile((old) => ({ ...old, [key]: value }));
  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const result = await businessRequest(
        `${path}/profile`,
        businessProfileResponse,
        session.getToken,
        "PATCH",
        {
          name,
          profile,
          expectedVersion: version,
          ...(staff ? { reason } : {}),
        },
      );
      setBaseline(
        JSON.stringify({
          name: result.business.name,
          profile: result.business.profile,
        }),
      );
      onSaved?.();
      setVersion(result.business.version);
      setProfile(result.business.profile);
      setMessage(
        "Business profile saved. Your catalogue uses these public contact details.",
      );
    } catch (error) {
      setMessage(
        `${error instanceof Error ? error.message : "Profile could not save."} Your unsaved changes are retained. If another editor changed this business, copy your changes before reloading.`,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="business-profile-form space-y-6"
    >
      <h2 className="font-display text-xl font-bold">Business profile</h2>
      <p>
        <a href={`/businesses/${encodeURIComponent(business.slug)}`}>
          View public storefront
        </a>
      </p>
      <p className="text-sm text-muted-foreground">
        Changes update your business profile and its public contact details.
        Item edits are submitted separately for review.
      </p>
      <label className="field">
        <span>Business name</span>
        <input
          required
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="field">
        <span>About the business</span>
        <textarea
          rows={4}
          maxLength={2000}
          value={profile.description}
          onChange={(event) => update("description", event.target.value)}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["location", "City / location"],
            ["address", "Address"],
            ["country", "Country"],
            ["website", "Website"],
            ["phone", "Business phone"],
            ["whatsapp", "WhatsApp number"],
          ] as const
        ).map(([key, label]) => (
          <label className="field" key={key}>
            <span>{label}</span>
            <input
              type={
                key === "website"
                  ? "url"
                  : key === "phone" || key === "whatsapp"
                    ? "tel"
                    : "text"
              }
              value={profile[key]}
              maxLength={key === "website" ? 500 : 120}
              onChange={(event) => update(key, event.target.value)}
            />
          </label>
        ))}
      </div>
      <fieldset>
        <legend className="mb-3 font-semibold">Business categories</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(paths)
            .map(([value, entry]) => ({ value, label: entry.title }))
            .map(({ value, label }) => (
              <label key={value} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={profile.categories.includes(value)}
                  onChange={(event) =>
                    update(
                      "categories",
                      event.target.checked
                        ? [...profile.categories, value]
                        : profile.categories.filter((item) => item !== value),
                    )
                  }
                />
                {label}
              </label>
            ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Service areas (one per line)</span>
        <textarea
          value={profile.serviceAreas.join("\n")}
          onChange={(event) =>
            update(
              "serviceAreas",
              event.target.value
                .split("\n")
                .map((value) => value.trim())
                .filter(Boolean),
            )
          }
        />
      </label>
      <fieldset className="space-y-3">
        <legend className="font-semibold">Opening hours</legend>
        {profile.hours.map((row, index) => (
          <div className="flex flex-wrap gap-2" key={index}>
            <label className="field">
              <span>Day</span>
              <input
                value={row.day}
                maxLength={20}
                onChange={(event) =>
                  update(
                    "hours",
                    profile.hours.map((value, i) =>
                      i === index
                        ? { ...value, day: event.target.value }
                        : value,
                    ),
                  )
                }
              />
            </label>
            <label className="field">
              <span>Hours</span>
              <input
                value={row.hours}
                maxLength={100}
                onChange={(event) =>
                  update(
                    "hours",
                    profile.hours.map((value, i) =>
                      i === index
                        ? { ...value, hours: event.target.value }
                        : value,
                    ),
                  )
                }
              />
            </label>
            <Button
              type="button"
              variant="text"
              onClick={() =>
                update(
                  "hours",
                  profile.hours.filter((_, i) => i !== index),
                )
              }
            >
              Remove hours
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          disabled={profile.hours.length >= 7}
          onClick={() =>
            update("hours", [...profile.hours, { day: "", hours: "" }])
          }
        >
          Add opening hours
        </Button>
      </fieldset>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={profile.delivery}
          onChange={(event) => update("delivery", event.target.checked)}
        />
        Delivery available
      </label>
      {profile.delivery && (
        <label className="field">
          <span>Delivery coverage</span>
          <textarea
            value={profile.coverage}
            maxLength={500}
            onChange={(event) => update("coverage", event.target.value)}
          />
        </label>
      )}
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={profile.publishPhone}
          onChange={(event) => update("publishPhone", event.target.checked)}
        />
        Publish these business phone and WhatsApp numbers on the storefront and
        all its items.
      </label>
      <BusinessPhotos
        path={path}
        session={session}
        media={business.media}
        selected={profile.mediaIds}
        onChange={(ids) => update("mediaIds", ids)}
      />
      {staff && (
        <label className="field">
          <span>Reason for change</span>
          <textarea
            required
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
      )}
      {message && <p role="status">{message}</p>}
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save business profile"}
      </Button>
    </form>
  );
}
