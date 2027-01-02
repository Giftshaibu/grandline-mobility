import { useEffect, useRef, useState } from "react";
import { Button } from "@grandline/ui";
import { z } from "zod";
import { businessRequest } from "../lib/business-api";
import type { Session } from "./auth-session";
const previewSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.number(),
  products: z.array(z.string()),
  listingCount: z.number(),
  photoCount: z.number(),
  blockers: z.array(z.string()),
  canDelete: z.boolean(),
});
export function DeleteBusinessButton({
  id,
  session,
  onDeleted,
}: {
  id: string;
  session: Session;
  onDeleted: () => void;
}) {
  const [open, setOpen] = useState(false),
    [data, setData] = useState<z.infer<typeof previewSchema> | null>(null),
    [reason, setReason] = useState(""),
    [reference, setReference] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  async function show() {
    setOpen(true);
    setData(null);
    setError("");
    setReason("");
    setReference("");
    try {
      setData(
        await businessRequest(
          `/staff/businesses/${id}/deletion`,
          previewSchema,
          session.getToken,
        ),
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Deletion details could not load.",
      );
    }
  }
  async function remove() {
    if (!data || !data.canDelete || reference !== id || !reason.trim()) return;
    setBusy(true);
    setError("");
    try {
      await businessRequest(
        `/staff/businesses/${id}`,
        z.object({ deleted: z.boolean(), id: z.string() }),
        session.getToken,
        "DELETE",
        { expectedVersion: data.version, reference, reason },
      );
      setOpen(false);
      onDeleted();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Business could not be deleted.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button type="button" variant="secondary" onClick={() => void show()}>
        Delete
      </Button>
      {open && (
        <dialog
          ref={dialog}
          className="business-delete-dialog"
          onCancel={(e) => {
            if (busy) e.preventDefault();
            else setOpen(false);
          }}
          aria-labelledby={`delete-${id}`}
        >
          <h2 id={`delete-${id}`}>Delete business</h2>
          {!data && !error && <p role="status">Loading deletion details…</p>}
          {data && (
            <>
              <p>
                <strong>{data.name}</strong>
              </p>
              <p>
                {data.listingCount} listings across {data.products.join(", ")}.
                Photo files and staff history will be retained.
              </p>
              {data.blockers.length > 0 ? (
                <div role="alert">
                  {data.blockers.map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                  <p>Use Suspend business when deletion is blocked.</p>
                </div>
              ) : (
                <>
                  <p>
                    This permanently removes the business and its listings. This
                    cannot be undone through the dashboard.
                  </p>
                  <label>
                    Business reference: <code>{id}</code>
                    <input
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      autoComplete="off"
                    />
                  </label>
                  <label>
                    Reason
                    <textarea
                      value={reason}
                      maxLength={500}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="staff-card-actions">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            {data?.canDelete && (
              <Button
                type="button"
                disabled={busy || reference !== id || !reason.trim()}
                onClick={() => void remove()}
              >
                {busy ? "Deleting…" : "Permanently delete business"}
              </Button>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
