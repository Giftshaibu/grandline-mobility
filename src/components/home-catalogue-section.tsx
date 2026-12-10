import { useId, type ReactNode } from "react";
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
  const unavailable = result?.state === "unavailable";
  const error =
    failed || result?.state === "error" || result?.state === "not-found";
  return (
    <section className="wrap section" aria-labelledby={heading}>
      <div className="section-heading">
        <h2 id={heading}>{title}</h2>
        <a href={href} aria-label={"View all " + title.toLowerCase()}>
          View all →
        </a>
      </div>
      {pending ? (
        <p role="status">Loading listings…</p>
      ) : error || unavailable ? (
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
      ) : empty ? (
        <div className="availability">
          <p>No listings yet.</p>
          <a href={listHref}>Be the first to list →</a>
        </div>
      ) : (
        <div className="cards">{children}</div>
      )}
    </section>
  );
}
