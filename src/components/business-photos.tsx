import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@grandline/ui";
import {
  prepareSellerPhoto,
  uploadSellerPhoto,
} from "@grandline/ui/photo-upload";
import { businessRequest, uploadResponse } from "../lib/business-api";
import type { Session } from "./auth-session";
export function BusinessPhotos({
  path,
  session,
  media,
  selected,
  onChange,
}: {
  path: string;
  session: Session;
  media: { id: string; originalFilename: string; status: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [photos, setPhotos] = useState(media),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function add(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    setError("");
    try {
      let ids = [...selected];
      for (const file of Array.from(files)) {
        if (ids.length >= 8)
          throw new Error("Choose up to eight business photos.");
        const prepared = await prepareSellerPhoto(file);
        const reservation = await businessRequest(
          `${path}/media`,
          uploadResponse,
          session.getToken,
          "POST",
          {
            idempotencyKey: crypto.randomUUID(),
            filename: prepared.name,
            mimeType: prepared.type,
            sizeBytes: prepared.size,
          },
        );
        setPhotos(old=>old.some(photo=>photo.id===reservation.media.id)?old:[...old,reservation.media]);
        await uploadSellerPhoto(reservation.upload.url, prepared);
        await businessRequest(
          `${path}/media/${reservation.media.id}/complete`,
          z.unknown(),
          session.getToken,
          "POST",
          {},
        );
        setPhotos(old=>old.map(photo=>photo.id===reservation.media.id?{...photo,status:"uploaded"}:photo));
        ids = [...ids, reservation.media.id];
        onChange(ids);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Photo could not upload. Retry the upload.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function retire(id:string){setBusy(true);setError("");try{await businessRequest(`${path}/media/${id}`,z.unknown(),session.getToken,"DELETE");setPhotos(old=>old.filter(photo=>photo.id!==id));}catch(error){setError(error instanceof Error?error.message:"Photo could not be removed from the library.");}finally{setBusy(false);}}
  return (
    <fieldset className="space-y-4">
      <legend className="font-semibold">Business photos</legend>
      <p className="text-sm text-muted-foreground">
        These belong to the business, separately from product and vehicle
        photos. The first selected photo is the cover. Save the profile to
        publish your selection.
      </p>
      <label className="field">
        <span>Add business photos</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={busy}
          onChange={(event) => void add(event.target.files)}
        />
      </label>
      {busy && <p role="status">Uploading business photos…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {[...photos]
          .sort((a, b) => {
            const ai = selected.indexOf(a.id),
              bi = selected.indexOf(b.id);
            return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
          })
          .map((photo) => (
            <div key={photo.id} className="min-w-0 space-y-2">
              <Photo
                path={path}
                id={photo.id}
                name={photo.originalFilename}
                session={session}
              />
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected.includes(photo.id)}
                  disabled={
                    photo.status !== "uploaded" || busy ||
                    (!selected.includes(photo.id) && selected.length >= 8)
                  }
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selected, photo.id]
                        : selected.filter((id) => id !== photo.id),
                    )
                  }
                />
                Include photo{selected[0] === photo.id ? " · Cover" : ""}
              </label>
              {!selected.includes(photo.id)&&<Button type="button" variant="text" disabled={busy} onClick={()=>void retire(photo.id)}>Remove from business library</Button>}
              {selected.includes(photo.id) && selected[0] !== photo.id && (
                <Button
                  type="button"
                  variant="text"
                  onClick={() =>
                    onChange([
                      photo.id,
                      ...selected.filter((id) => id !== photo.id),
                    ])
                  }
                >
                  Make cover
                </Button>
              )}
            </div>
          ))}
      </div>
    </fieldset>
  );
}
function Photo({
  path,
  id,
  name,
  session,
}: {
  path: string;
  id: string;
  name: string;
  session: Session;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    void businessRequest(
      `${path}/media/${id}/read`,
      z.object({ url: z.string() }),
      session.getToken,
    )
      .then((value) => {
        if (active) setUrl(value.url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [path, id, session.scope]);
  return url ? (
    <img
      src={url}
      alt={name}
      className="h-36 w-full rounded-md object-contain bg-surface"
    />
  ) : (
    <p className="text-sm">Photo preview unavailable: {name}</p>
  );
}
