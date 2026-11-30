import type { TokenSource } from "@grandline/ui/auth-request";
import { z } from "zod";
import { ApiError, businessRequest, uploadResponse } from "./business-api";
import {
  uploadPhotoBatch,
  uploadSellerPhoto,
  type PhotoProgress,
} from "@grandline/ui/photo-upload";
export type PhotoSlot = { id: string; uploaded: boolean };
export async function saveApplicationPhotos(
  id: string,
  files: File[],
  slots: Map<File, PhotoSlot>,
  token: TokenSource,
  base = `/mobility/applications/${id}`,
  report?: (progress: PhotoProgress) => void,
  only?: File[],
) {
  for (const [file, slot] of slots) {
    if (!files.includes(file)) {
      await businessRequest(
        `${base}/media/${slot.id}`,
        z.unknown(),
        token,
        "DELETE",
      );
      slots.delete(file);
    }
  }
  const pending = files
    .map((file, sortOrder) => ({ file, sortOrder }))
    .filter(
      ({ file }) =>
        !slots.get(file)?.uploaded && (!only || only.includes(file)),
    );
  let outcome: PhotoProgress | undefined;
  const failed = await uploadPhotoBatch(
    pending,
    async ({ file: prepared, sortOrder, idempotencyKey, signal }, progress) => {
      const file = files[sortOrder]!;
      let slot = slots.get(file);
      let url: string;
      if (slot) {
        try {
          await businessRequest(
            `${base}/media/${slot.id}/complete`,
            z.unknown(),
            token,
            "POST",
            {},
          );
          slot.uploaded = true;
          return;
        } catch (error) {
          if (!(error instanceof ApiError) || error.code !== "PHOTO_NOT_READY")
            throw error;
        }
        url = (
          await businessRequest(
            `${base}/media/${slot.id}/upload`,
            z.object({ upload: z.object({ url: z.string().url() }) }),
            token,
            "POST",
            {},
          )
        ).upload.url;
      } else {
        const reserved = await businessRequest(
          `${base}/media`,
          uploadResponse,
          token,
          "POST",
          {
            filename: prepared.name,
            mimeType: prepared.type,
            sizeBytes: prepared.size,
            idempotencyKey,
          },
        );
        slot = {
          id: reserved.media.id,
          uploaded: reserved.media.status === "uploaded",
        };
        slots.set(file, slot);
        url = reserved.upload.url;
      }
      if (!slot.uploaded) {
        try {
          await uploadSellerPhoto(url, prepared, progress, signal);
        } catch (error) {
          if (
            !(error instanceof Error) ||
            !("status" in error) ||
            error.status !== 409
          )
            throw error;
        }
      }
      await businessRequest(
        `${base}/media/${slot.id}/complete`,
        z.unknown(),
        token,
        "POST",
        {},
      );
      slot.uploaded = true;
    },
    (progress) => {
      outcome = progress;
      report?.(progress);
    },
    { retrySafe: true },
  );
  if (failed.length)
    throw new Error(
      `${failed.length} photo(s) were not attached. Save again to retry only those photos. ${outcome?.failures?.map((item) => `${item.filename}: ${item.message}`).join("; ") ?? ""}`,
    );
}
