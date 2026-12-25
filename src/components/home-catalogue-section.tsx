import { useId, type ReactNode } from "react";
import { SectionHeading } from "@grandline/ui";
import type { Result } from "../lib/directory";
export function HomeCatalogueSection({
  title,
  href,
  listHref,
  result,
  pending,
  failed,
  fetching,
  retry,
  empty,
  children,
}: {
  title: string;
  href: string;
  listHref: string;
  result: Result<unknown> | undefined;
  pending: boolean;
  failed: boolean;
  fetching: boolean;
  retry: () => void;
  empty: boolean;
  children: ReactNode;
}) {
  const heading = useId();
  if (!pending && !failed && result?.state === "ready" && empty) return null;
  const unavailable = result?.state === "unavailable";
  const error =
    failed || result?.state === "error" || result?.state === "not-found";
  return (
    <section className="wrap section" aria-labelledby={heading}>
      <SectionHeading id={heading} title={title} action={
        <a href={href} aria-label={"View all " + title.toLowerCase()}>View all</a>
      } />
      {pending ? (
        <p role="status">Loading listings…</p>
      ) : error || unavailable ? (
        <CatalogueNotice unavailable={unavailable} error={error} fetching={fetching} retry={retry} />
      ) : empty ? (
        <div className="availability">
          <p>No listings yet.</p>
          <a href={listHref}>Be the first to list →</a>
        </div>
      ) : (
        <div className="grandline-catalogue-grid">{children}</div>
      )}
    </section>
  );
}

export function CatalogueNotice({ unavailable, error, fetching, retry }: {
  unavailable: boolean;
  error: boolean;
  fetching: boolean;
  retry: () => void;
}) {
  return (
    <div className="availability" role={error ? "alert" : "status"}>
      <p>
        {unavailable
          ? "Listings are temporarily unavailable."
          : "These listings couldn’t load."}
      </p>
      <button
        type="button"
        className="button secondary"
        disabled={fetching}
        onClick={retry}
      >
        {fetching ? "Retrying…" : "Try again"}
      </button>
    </div>
  );
}
