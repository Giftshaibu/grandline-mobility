import type { TokenSource } from "@grandline/ui/auth-request";
import type { PhotoProgress } from "@grandline/ui/photo-upload";
import { flushSync } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  applicationResponse,
  businessPage,
  businessResponse,
  businessRequest,
  type SavedApplication,
} from "./business-api";
import { mobilityDraft, restoreMobilityDraft } from "./mobility-draft";
import {
  mobilityErrors,
  emptyMobilityApplication,
  type MobilityApplication,
} from "./mobility-application";
import {
  saveApplicationPhotos,
  type PhotoSlot,
} from "./save-application-photos";
import { validateApplicationPhotos } from "../components/application-photos";
import type { Session } from "../components/auth-session";
export function useSavedApplication(
  draft: MobilityApplication,
  files: File[],
  onRestore: (draft: MobilityApplication) => void,
  session: Session,
) {
  const discard = useRef(onRestore);
  discard.current = onRestore;
  const active = useRef(true);
  const restoredPrivateDraft = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      queueMicrotask(() => {
        if (!active.current && restoredPrivateDraft.current)
          flushSync(() => discard.current(emptyMobilityApplication()));
      });
    };
  }, []);
  const [selectedMedia, setSelectedMedia] = useState<string[] | null>(null);
  const [application, setApplication] = useState<SavedApplication | null>(null);
  const [businesses, setBusinesses] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [businessId, setBusinessId] = useState("");
  const [selected, setSelected] = useState("");
  const requestedResume = useRef(false);
  const [publishPhone, setPublishPhone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photoProgress, setPhotoProgress] = useState<PhotoProgress>();
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const requestKey = useRef<string | null>(null);
  const slots = useRef(new Map<File, PhotoSlot>());
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    setReady(true);
    const id = new URLSearchParams(window.location.search).get("application");
    if (id && /^[0-9a-f-]{36}$/i.test(id)) setSelected(id);
  }, []);
  useEffect(() => {
    if (
      !selected ||
      requestedResume.current ||
      new URLSearchParams(window.location.search).get("application") !==
        selected
    )
      return;
    requestedResume.current = true;
    void execute(resume);
  }, [selected]);
  useEffect(() => {
    if (failed) feedback.current?.focus();
  }, [failed, message]);
  const editable =
    !application || ["draft", "changes_requested"].includes(application.status);
  async function execute(work: (token: TokenSource) => Promise<void>) {
    if (!active.current) return;
    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      const token = session.getToken;
      if (!(await token()))
        throw new Error("Your session expired. Sign in again.");
      await work(token);
    } catch (error) {
      if (!active.current) return;
      setFailed(true);
      setMessage(
        error instanceof Error ? error.message : "The request failed.",
      );
    } finally {
      if (active.current) setBusy(false);
    }
  }
  async function load(token: TokenSource) {
    await businessRequest("/users/me", z.unknown(), token, "PUT");
    const rows: {id:string;name:string}[] = [], seen = new Set<string>();
    let cursor: string | null = null;
    do {
      const result: {items:typeof rows;nextCursor:string|null} = await businessRequest(`/businesses?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, businessPage, token);
      rows.push(...result.items); cursor = result.nextCursor;
      if (cursor && seen.has(cursor)) throw new Error("Businesses could not load. Please retry.");
      if (cursor) seen.add(cursor);
    } while(cursor);
    if (!active.current) return;
    setBusinesses(rows);
    const requested = new URLSearchParams(window.location.search).get("business");
    if (requested && rows.some(row => row.id === requested)) setBusinessId(requested);
  }
  async function resume(token: TokenSource) {
    if (!selected) throw new Error("Choose a saved application.");
    const row = (
      await businessRequest(
        `/mobility/applications/${selected}`,
        applicationResponse,
        token,
      )
    ).application;
    if (!active.current) return;
    const restored = restoreMobilityDraft(row.payload);
    restoredPrivateDraft.current = true;
    setApplication(row);
    setSelectedMedia(row.submittedMediaIds?.length ? row.submittedMediaIds : row.publication?.mediaIds ?? row.media.filter(photo=>photo.status === "uploaded").map(photo=>photo.id));
    setBusinessId(row.businessId);
    setPublishPhone(restored.publishPhone);
    onRestore(restored.draft);
    slots.current.clear();
    setMessage(
      "Draft loaded.",
    );
  }
  async function retryPhoto(token: TokenSource, file: File) {
    if (!application)
      throw new Error("Save your listing before retrying photos.");
    await saveApplicationPhotos(
      application.id,
      files,
      slots.current,
      token,
      undefined,
      setPhotoProgress,
      [file],
    );
    const remaining = files.filter(
      (item) => !slots.current.get(item)?.uploaded,
    );
    if (remaining.length)
      setPhotoProgress({
        phase: "failed",
        percentage: 0,
        current: files.length - remaining.length,
        total: files.length,
        filename: remaining.map((item) => item.name).join(", "),
      });
  }
  async function save(token: TokenSource) {
    const invalid = validateApplicationPhotos(files);
    if (invalid) throw new Error(invalid);
    const existingUploaded=new Set(application?.media.filter(photo=>photo.status === "uploaded").map(photo=>photo.id)??[]);
    let current = application;
    let business = businessId;
    if (!current) {
      await businessRequest("/users/me", z.unknown(), token, "PUT");
      if (!business) {
        business = (
          await businessRequest(
            "/businesses",
            businessResponse,
            token,
            "POST",
            {
              name: draft.name.trim() || "Untitled business",
              products: ["mobility"],
            },
          )
        ).business.id;
        setBusinessId(business);
      }
      if (businessId) {
        const detail = await businessRequest(
          `/businesses/${business}`,
          z.object({
            business: z.object({
              version: z.number(),
              products: z.array(z.object({ product: z.string() })),
            }),
          }),
          token,
        );
        if (
          !detail.business.products.some((item) => item.product === "mobility")
        ) {
          await businessRequest(
            `/businesses/${business}/products`,
            businessResponse,
            token,
            "POST",
            { product: "mobility", expectedVersion: detail.business.version },
          );
        }
      }
      requestKey.current ??= crypto.randomUUID();
      current = (
        await businessRequest(
          "/mobility/applications",
          applicationResponse,
          token,
          "POST",
          {
            businessId: business,
            requestKey: requestKey.current,
            draft: mobilityDraft(draft, publishPhone),
          },
        )
      ).application;
      setApplication(current);
      setSelected(current.id);
    } else {
      current = (
        await businessRequest(
          `/mobility/applications/${current.id}`,
          applicationResponse,
          token,
          "PATCH",
          {
            expectedVersion: current.version,
            draft: mobilityDraft(draft, publishPhone),
          },
        )
      ).application;
      setApplication(current);
    }
    try {
      await saveApplicationPhotos(
        current.id,
        files,
        slots.current,
        token,
        undefined,
        setPhotoProgress,
      );
    } catch (error) {
      try {
        setApplication(
          (
            await businessRequest(
              `/mobility/applications/${current.id}`,
              applicationResponse,
              token,
            )
          ).application,
        );
      } catch {
        /* Preserve the original failure and current local draft. */
      }
      throw error;
    }
    current = (
      await businessRequest(
        `/mobility/applications/${current.id}`,
        applicationResponse,
        token,
      )
    ).application;
    const chosen=selectedMedia ?? (current.submittedMediaIds?.length?current.submittedMediaIds:current.media.filter(photo=>photo.status === "uploaded"&&existingUploaded.has(photo.id)).map(photo=>photo.id));
    const ids=[...chosen,...current.media.filter(photo=>photo.status === "uploaded"&&!existingUploaded.has(photo.id)).map(photo=>photo.id)].filter((id,index,all)=>all.indexOf(id)===index);
    if(JSON.stringify(ids)!==JSON.stringify(current.submittedMediaIds??[]))current=(await businessRequest(`/mobility/applications/${current.id}`,applicationResponse,token,"PATCH",{expectedVersion:current.version,draft:mobilityDraft(draft,publishPhone),mediaIds:ids})).application;
    setSelectedMedia(ids);
    setApplication(current);
    setMessage(
      "Draft and selected photos saved privately. Nothing has been published.",
    );
    return current;
  }
  async function submit(token: TokenSource) {
    for (let step = 0; step < 5; step++) {
      const errors = mobilityErrors(draft, step);
      if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    }
    const saved = await save(token);
    if (saved.media.some((item) => item.status === "pending"))
      throw new Error("Complete or remove pending photos before submitting.");
    const submitted = (
      await businessRequest(
        `/mobility/applications/${saved.id}/submit`,
        applicationResponse,
        token,
        "POST",
        {
          expectedVersion: saved.version,
          mediaIds: saved.submittedMediaIds ?? [],
        },
      )
    ).application;
    setApplication(submitted);
    setMessage(
      "Application submitted. Eligible listings are published while staff review them. Payment is tracked separately and does not hide your listing. Check My businesses for your publication and payment status.",
    );
  }

  async function removeSavedPhoto(token: TokenSource, id: string) {
    if (!application) return;
    await businessRequest(
      `/mobility/applications/${application.id}/media/${id}`,
      z.unknown(),
      token,
      "DELETE",
    );
    setApplication(
      (
        await businessRequest(
          `/mobility/applications/${application.id}`,
          applicationResponse,
          token,
        )
      ).application,
    );
    for (const [file, slot] of slots.current)
      if (slot.id === id) slots.current.delete(file);
    setMessage(
      "Saved photo removed. Remove its local preview too before saving again.",
    );
  }
  async function startRevision(token: TokenSource) {
    if (!application) return;
    setApplication(
      (
        await businessRequest(
          `/mobility/applications/${application.id}/revise`,
          applicationResponse,
          token,
          "POST",
          { expectedVersion: application.version },
        )
      ).application,
    );
    setMessage(
      "New draft revision started. Existing published details remain unchanged.",
    );
  }
  return {
    application,
    selectedMedia: selectedMedia ?? application?.publication?.mediaIds ?? application?.submittedMediaIds ?? application?.media.filter(photo=>photo.status === "uploaded").map(photo=>photo.id) ?? [],
    setSelectedMedia,
    businesses,
    businessId,
    setBusinessId,
    selected,
    setSelected,
    publishPhone,
    setPublishPhone,
    busy,
    photoProgress,
    retryPhoto,
    failedPhotos: files.filter((file) => !slots.current.get(file)?.uploaded),
    ready,
    message,
    failed,
    feedback,
    editable,
    execute,
    load,
    resume,
    save,
    submit,
    removeSavedPhoto,
    startRevision,
  };
}
