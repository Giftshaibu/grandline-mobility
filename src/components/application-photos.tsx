import { PhotoUploadNote } from "@grandline/ui/photo-upload-progress";
import { imagePolicy, validateSellerPhotos } from "@grandline/ui/photo-upload";
import { ZoomableImage } from "@grandline/ui/images";
import { useEffect, useState } from "react";
export const photoMaximumBytes = imagePolicy.originalBytes;
export const validateApplicationPhotos = validateSellerPhotos;
export function useApplicationPhotos() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ name: string; url: string }[]>([]);
  useEffect(() => {
    const next = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setPreviews(next);
    const revoke = () =>
      next.forEach((photo) => URL.revokeObjectURL(photo.url));
    window.addEventListener("pagehide", revoke);
    return () => {
      window.removeEventListener("pagehide", revoke);
      revoke();
    };
  }, [files]);
  return { files, setFiles, previews };
}
export function ApplicationPhotos({
  files,
  previews,
  onChange,
}: {
  files: File[];
  previews: { name: string; url: string }[];
  onChange: (files: File[]) => void;
}) {
  const [error, setError] = useState("");
  return (
    <div>
      <h3>Photos are optional</h3>
      <p className="muted">
        Up to eight JPEG, PNG or WebP images, originals up to 30 MiB. Files stay in
        this browser tab until you save your draft and photos.
      </p>
      <PhotoUploadNote />
      <label className="photo-input">
        Choose photos
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-invalid={!!error}
          aria-describedby="photo-feedback"
          onChange={(event) => {
            const next = [
              ...files,
              ...Array.from(event.currentTarget.files ?? []),
            ];
            const invalid = validateApplicationPhotos(next);
            setError(invalid ?? "");
            if (!invalid) onChange(next);
            event.currentTarget.value = "";
          }}
        />
      </label>
      <p id="photo-feedback" role={error ? "alert" : "status"}>
        {error || `${files.length} of 8 photos selected`}
      </p>
      <PhotoGallery
        previews={previews}
        remove={(index) => {
          onChange(files.filter((_, item) => index !== item));
          setError("");
        }}
      />
    </div>
  );
}
export function PhotoGallery({
  previews,
  remove,
}: {
  previews: { name: string; url: string }[];
  remove?: ((index: number) => void) | undefined;
}) {
  return previews.length ? (
    <ul className="application-photos">
      {previews.map((photo, index) => (
        <li key={photo.url}>
          <ZoomableImage
            src={photo.url}
            alt={`Selected photo ${index + 1}: ${photo.name}`}
          />
          <span>{photo.name}</span>
          {remove && (
            <button
              type="button"
              className="text-action"
              onClick={() => remove(index)}
              aria-label={`Remove photo ${index + 1}`}
            >
              Remove
            </button>
          )}
        </li>
      ))}
    </ul>
  ) : (
    <p className="muted">No photos selected.</p>
  );
}

