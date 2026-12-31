import { ZoomableImage } from "@grandline/ui/images";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@grandline/ui";
import { businessRequest } from "../lib/business-api";
import type { Session } from "./auth-session";

export function SavedApplicationPhoto({ product, applicationId, mediaId, filename, session }: {
  product: "services" | "mobility"; applicationId: string; mediaId: string; filename: string; session: Session;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const getToken = session.getToken;
  useEffect(() => {
    let active = true;
    setUrl(null); setBusy(true); setError("");
    async function preview() {
      try {
        const result = await businessRequest(`/${product}/applications/${applicationId}/media/${mediaId}/read`, z.object({ url: z.string().url(), expiresAt: z.string() }), getToken);
        const target = new URL(result.url);
        if (target.protocol !== "https:" || target.username || target.password) throw new Error("The photo preview is unavailable.");
        if (active) setUrl(result.url);
      } catch {
        if (active) setError("Saved photo could not load. Retry or sign in again.");
      } finally { if (active) setBusy(false); }
    }
    void preview();
    return () => { active = false; };
  }, [product, applicationId, mediaId, session.scope, getToken, attempt]);
  return <div className="grandline-saved-photo">
    {url && <ZoomableImage src={url} alt={`Saved photo: ${filename}`} referrerPolicy="no-referrer" onError={() => { setUrl(null); setError("The photo preview expired or could not load. Retry the preview."); }} />}
    {busy && <p role="status">Loading saved photo: {filename}</p>}
    {error && <><p role="alert">{error}</p><Button type="button" variant="text" onClick={() => setAttempt(value => value + 1)}>Retry photo: {filename}</Button></>}
  </div>;
}
