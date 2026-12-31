import { PhotoUploadProgress } from "@grandline/ui/photo-upload-progress";
import { useAuth } from "@clerk/tanstack-react-start";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@grandline/ui";
import { SavedApplicationPhoto } from "./saved-application-photo";
import { AccountControl } from "./auth";
import type { Session } from "./auth-session";
import { clerkKey } from "../lib/config";
import type { MobilityApplication as Draft } from "../lib/mobility-application";
import { useSavedApplication } from "../lib/use-saved-application";

const product = "mobility";

type Saved = ReturnType<typeof useSavedApplication>;
type DraftState =
  | { kind: "off" }
  | { kind: "loading" }
  | { kind: "signed-out" }
  | ({ kind: "ready"; session: Session; dirty: boolean } & Saved);

const DraftContext = createContext<DraftState>({ kind: "off" });
export const useDraft = () => useContext(DraftContext);

type ControllerProps = {
  enabled: boolean;
  draft: Draft;
  files: File[];
  onRestore: (draft: Draft) => void;
  children: ReactNode;
};

/** Owns save/resume state above the wizard so it survives step changes. */
export function DraftController({ enabled, children, ...props }: ControllerProps) {
  if (!enabled || !clerkKey) return <>{children}</>;
  return <SignedInController {...props}>{children}</SignedInController>;
}

function SignedInController({
  children,
  ...props
}: Omit<ControllerProps, "enabled">) {
  const { isLoaded, isSignedIn, getToken, has, userId, orgId } = useAuth();
  if (!isLoaded || !isSignedIn)
    return (
      <DraftContext.Provider
        value={{ kind: isLoaded ? "signed-out" : "loading" }}
      >
        {children}
      </DraftContext.Provider>
    );
  const scope = `${userId}:${orgId ?? "personal"}`;
  return (
    <SessionController
      key={scope}
      {...props}
      session={{
        scope,
        staff: has?.({ role: "org:admin" }) ?? false,
        getToken,
      }}
    >
      {children}
    </SessionController>
  );
}

const fingerprint = (draft: Draft, files: File[]) =>
  JSON.stringify([draft, files.map((file) => [file.name, file.size])]);

function SessionController({
  draft,
  files,
  onRestore,
  session,
  children,
}: Omit<ControllerProps, "enabled"> & { session: Session }) {
  const saved = useSavedApplication(draft, files, onRestore, session);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const current = fingerprint(draft, files);
  const latest = useRef(current);
  latest.current = current;
  useEffect(() => {
    setSnapshot(saved.application ? latest.current : null);
  }, [saved.application]);
  return (
    <DraftContext.Provider
      value={{
        kind: "ready",
        session,
        dirty: snapshot !== current,
        ...saved,
      }}
    >
      {children}
    </DraftContext.Provider>
  );
}

const closed = ["pending", "approved", "rejected"];

/** Compact caption appended to the shared step caption. */
export function draftNote(state: DraftState): string | undefined {
  if (state.kind === "signed-out") return "sign in to save your draft";
  if (state.kind !== "ready") return undefined;
  if (state.busy) return "saving…";
  if (state.failed) return "draft not saved";
  if (!state.application) return "not saved yet";
  if (state.application.status === "changes_requested")
    return state.dirty ? "unsaved changes" : "changes requested";
  return state.dirty ? "unsaved changes" : "draft saved";
}

/** Replaces the wizard once an application has left the editable states. */
export function DraftOutcome() {
  const state = useDraft();
  if (state.kind !== "ready" || !state.application) return null;
  const { application } = state;
  if (!closed.includes(application.status)) return null;
  const heading =
    application.status === "pending"
      ? "Listing submitted"
      : application.status === "approved"
        ? "Listing approved"
        : "Listing not approved";
  const reason = application.events.find((event) => event.reason)?.reason;
  return (
    <div className="grandline-submission-confirmation" role="status">
      <h2>{heading}</h2>
      {application.status === "pending" && (
        <p>
          {application.publication?.published
            ? "Your listing is live while staff review it."
            : "Staff will review your listing."}
        </p>
      )}
      {application.status === "rejected" && reason && <p>{reason}</p>}
      <div className="application-actions">
        <a className="button" href="/my-businesses">
          Go to My listings
        </a>
        <Button
          type="button"
          variant="secondary"
          disabled={state.busy}
          onClick={() => void state.execute(state.startRevision)}
        >
          Edit listing
        </Button>
      </div>
      <DraftFeedback />
    </div>
  );
}

/** Save draft (every step) and Submit (review only), placed in the step footer. */
export function DraftButtons({ review, action = "all" }: {
  review: boolean;
  action?: "all" | "primary" | "secondary";
}) {
  const state = useDraft();
  if (state.kind === "signed-out")
    return review && action !== "secondary" ? <AccountControl /> : null;
  if (state.kind !== "ready") return null;
  const off = !state.ready || state.busy || !state.editable;
  return (
    <>
      {action !== "primary" && <Button
        data-step-action="save"
        type="button"
        variant={review ? "secondary" : "text"}
        disabled={off}
        onClick={() =>
          void state.execute(async (token) => {
            await state.save(token);
          })
        }
      >
        Save draft
      </Button>}
      {review && action !== "secondary" && (
        <Button
          data-step-action="next"
          type="button"
          disabled={off}
          onClick={() => void state.execute(state.submit)}
        >
          Submit listing
        </Button>
      )}
    </>
  );
}

/** Upload progress, retries and the single result message. */
export function DraftFeedback() {
  const state = useDraft();
  if (state.kind !== "ready") return null;
  const {
    photoProgress,
    failedPhotos,
    busy,
    execute,
    retryPhoto,
    message,
    failed,
    feedback,
    selected,
    application,
    resume,
  } = state;
  const request = application?.status === "changes_requested"
    ? application.events.find((event) => event.reason)?.reason
    : undefined;
  return (
    <div className="draft-feedback">
      {request && <p className="field-hint">Changes requested: {request}</p>}
      <PhotoUploadProgress progress={photoProgress} />
      {photoProgress &&
        ["failed", "cancelled"].includes(photoProgress.phase) &&
        failedPhotos.map((file, index) => (
          <Button
            key={index}
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => void execute((token) => retryPhoto(token, file))}
          >
            Retry {file.name}
          </Button>
        ))}
      {message && (
        <p ref={feedback} tabIndex={-1} role={failed ? "alert" : "status"}>
          {message}
          {failed && selected && !application && (
            <>
              {" "}
              <Button
                type="button"
                variant="text"
                disabled={busy}
                onClick={() => void execute(resume)}
              >
                Retry
              </Button>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** Existing-business association, shown in the business details step. */
export function DraftBusinessField() {
  const state = useDraft();
  const [requested, setRequested] = useState(false);
  const ready = state.kind === "ready" && state.ready;
  useEffect(() => {
    if (state.kind !== "ready" || !state.ready || requested || state.application)
      return;
    setRequested(true);
    void state.execute(state.load);
  }, [ready]);
  if (state.kind !== "ready" || state.application) return null;
  if (!state.businesses.length)
    return requested && state.failed && !state.busy ? (
      <p className="field-hint">
        Your businesses couldn't load.{" "}
        <Button
          type="button"
          variant="text"
          onClick={() => void state.execute(state.load)}
        >
          Retry
        </Button>
      </p>
    ) : null;
  return (
    <label className="field">
      <span>Business</span>
      <select
        value={state.businessId}
        disabled={state.busy}
        onChange={(event) => state.setBusinessId(event.target.value)}
      >
        <option value="">New business</option>
        {state.businesses.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Public phone consent, shown with the contact details. */
export function DraftPhoneConsent() {
  const state = useDraft();
  if (state.kind !== "ready") return null;
  return (
    <label className="draft-phone-consent">
      <input
        type="checkbox"
        checked={state.publishPhone}
        disabled={!state.editable}
        onChange={(event) => state.setPublishPhone(event.target.checked)}
      />
      Show my phone number on the public profile
    </label>
  );
}

/** Photos already stored with the saved application, shown in the Photos step. */
export function DraftSavedPhotos() {
  const state = useDraft();
  if (state.kind !== "ready" || !state.application?.media.length) return null;
  const { application, session, editable, busy, execute, removeSavedPhoto } =
    state;
  return (
    <ul className="draft-saved-photos" aria-label="Saved photos">
      {application.media.map((item) => (
        <li key={item.id}>
          {item.status === "uploaded" ? (
            <SavedApplicationPhoto
              product={product}
              applicationId={application.id}
              mediaId={item.id}
              filename={item.originalFilename}
              session={session}
            />
          ) : (
            <span>{item.originalFilename}</span>
          )}
          {item.status === "uploaded" ? <><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={state.selectedMedia.includes(item.id)} disabled={!editable||busy} onChange={event=>state.setSelectedMedia(event.target.checked?[...state.selectedMedia,item.id]:state.selectedMedia.filter(id=>id!==item.id))}/>Include photo{state.selectedMedia[0]===item.id?" · Cover":""}</label>{state.selectedMedia.includes(item.id)&&state.selectedMedia[0]!==item.id&&<Button type="button" variant="text" disabled={!editable||busy} onClick={()=>state.setSelectedMedia([item.id,...state.selectedMedia.filter(id=>id!==item.id)])}>Make cover</Button>}{state.selectedMedia.includes(item.id)&&<><Button type="button" variant="text" disabled={!editable||busy} aria-label={`Remove photo from listing: ${item.originalFilename}`} onClick={()=>state.setSelectedMedia(state.selectedMedia.filter(id=>id!==item.id))}>Remove from listing</Button><Button type="button" variant="text" disabled={!editable||busy||state.selectedMedia.indexOf(item.id)===0} onClick={()=>{const ids=[...state.selectedMedia],index=ids.indexOf(item.id);[ids[index-1],ids[index]]=[ids[index]!,ids[index-1]!];state.setSelectedMedia(ids);}}>Move earlier</Button><Button type="button" variant="text" disabled={!editable||busy||state.selectedMedia.indexOf(item.id)===state.selectedMedia.length-1} onClick={()=>{const ids=[...state.selectedMedia],index=ids.indexOf(item.id);[ids[index],ids[index+1]]=[ids[index+1]!,ids[index]!];state.setSelectedMedia(ids);}}>Move later</Button></>}</> : <Button type="button" variant="text" disabled={!editable||busy} onClick={()=>void execute(token=>removeSavedPhoto(token,item.id))}>Remove incomplete upload</Button>}
        </li>
      ))}
    </ul>
  );
}
