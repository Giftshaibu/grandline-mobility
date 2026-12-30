import { PhotoUploadProgress } from "@grandline/ui/photo-upload-progress";
import { imagePolicy, type PhotoProgress } from "@grandline/ui/photo-upload";
import { useRef, useState } from "react";
import { z } from "zod";
import { MobilityApplicationFields } from "./mobility-application-fields";
import { mobilityDraft, restoreMobilityDraft } from "../lib/mobility-draft";
import {
  applicationResponse,
  businessRequest,
  type SavedApplication,
} from "../lib/business-api";
import {
  saveApplicationPhotos,
  type PhotoSlot,
} from "../lib/save-application-photos";
import type { Session } from "./auth-session";
import { changeListingType } from "../lib/mobility-application";

export function StaffApplicationEditor({
  application,
  session,
  onSaved,
}: {
  application: SavedApplication;
  session: Session;
  onSaved: (application: SavedApplication) => void;
}) {
  const [initial] = useState(() => restoreMobilityDraft(application.payload));
  const [draft, setDraft] = useState(initial.draft);
  const publishPhone = initial.publishPhone;
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoProgress, setPhotoProgress] = useState<PhotoProgress>();
  const [error, setError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const slots = useRef(new Map<File, PhotoSlot>());
  const [photos, setPhotos] = useState(
    application.publication?.mediaIds ??
      (application.submittedMediaIds?.length
        ? application.submittedMediaIds
        : application.media
            .filter((photo) => photo.status === "uploaded")
            .map((photo) => photo.id)),
  );
  async function save() {
    if (!reason.trim() || busy) return;
    setBusy(true);
    setError("");
    const base = `/staff/mobility/applications/${application.id}`;
    try {
      const token = session.getToken;
      if (!(await token())) throw new Error("Sign in again.");
      if (photos.length + files.length > 8)
        throw new Error("Choose up to eight photos.");
      if (
        files.some(
          (file) =>
            !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            file.size > imagePolicy.originalBytes,
        )
      )
        throw new Error("Choose JPEG, PNG or WebP photos up to 30 MiB.");
      const payload = mobilityDraft(draft, publishPhone);
      await saveApplicationPhotos(
        application.id,
        files,
        slots.current,
        token,
        base,
        setPhotoProgress,
      );
      const mediaIds = [
        ...photos,
        ...files.flatMap((file) => {
          const slot = slots.current.get(file);
          return slot?.uploaded ? [slot.id] : [];
        }),
      ];
      await businessRequest(`${base}/edit`, z.unknown(), token, "POST", {
        expectedVersion: application.version,
        reason,
        draft: payload,
        mediaIds,
        removedMediaIds: application.media
          .filter(
            (photo) =>
              photo.status === "uploaded" && !photos.includes(photo.id),
          )
          .map((photo) => photo.id)
          .slice(0, 8),
      });
      const updated = await businessRequest(base, applicationResponse, token);
      onSaved(updated.application);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The listing could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PhotoUploadProgress progress={photoProgress} />
      <fieldset disabled={busy}>
        <legend>Edit listing</legend>
        <p>
          {application.publication?.published
            ? "Saving updates the public listing."
            : "Saving keeps the listing private."}
        </p>
        {(application.publication ? [1, 2] : [0, 1, 2]).map((step) => (
          <MobilityApplicationFields
            key={step}
            step={step}
            draft={draft}
            update={(key, value) =>
              setDraft((current) =>
                key === "type" && current.type !== value
                  ? changeListingType(current, value)
                  : { ...current, [key]: value },
              )
            }
          />
        ))}
        <p className="text-sm text-muted-foreground">Public contact details are managed in the business profile and shared by every vehicle. Private notification email is retained.</p>
        <div>
          <h4>Listing photos</h4>
          {application.media
            .filter((photo) => photo.status === "uploaded")
            .map((photo) => { const coverLabel=photos[0] === photo.id ? "Cover photo" : "Make cover";return (
              <div key={photo.id}><label>
                <input
                  type="checkbox"
                  checked={photos.includes(photo.id)}
                  onChange={(event) => {
                    setPhotos((current) =>
                      event.target.checked
                        ? [...current, photo.id]
                        : current.filter((id) => id !== photo.id),
                    );
                  }}
                />
                {photo.originalFilename}
              </label>{photos.includes(photo.id)&&<div className="owner-row-actions"><button type="button" className="button secondary" disabled={photos[0]===photo.id} onClick={()=>setPhotos(ids=>[photo.id,...ids.filter(id=>id!==photo.id)])}>{coverLabel}</button><button type="button" className="button secondary" disabled={photos.indexOf(photo.id)===0} onClick={()=>setPhotos(ids=>{const next=[...ids],index=next.indexOf(photo.id);[next[index-1],next[index]]=[next[index]!,next[index-1]!];return next;})}>Move earlier</button></div>}</div>
            );})}
          <label>
            Add photos{" "}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                setFiles(Array.from(event.target.files ?? []))
              }
            />
          </label>
        </div>
        <label>
          Reason for editing{" "}
          <textarea
            required
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="button"
          disabled={!reason.trim()}
          onClick={() => void save()}
        >
          Save listing changes
        </button>
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </>
  );
}
