import { CatalogueCard } from "@grandline/ui";
import { useEffect, useState } from "react";
import { z } from "zod";
import { businessRequest, type SavedApplication } from "../lib/business-api";
import type { Session } from "./auth-session";
export function OwnerCatalogueCard({
  application,
  session,
  product,
  href,
  status,
}: {
  application: SavedApplication;
  session: Session;
  product: "services" | "mobility";
  href: string;
  status: string;
}) {
  const [image, setImage] = useState<string>();
  const photo = application.media.find((row) => row.status === "uploaded");
  useEffect(() => {
    let active = true;
    setImage(undefined);
    if (photo)
      void businessRequest(
        `/${product}/applications/${application.id}/media/${photo.id}/read`,
        z.object({ url: z.string().url() }),
        session.getToken,
      )
        .then((result) => {
          const url = new URL(result.url);
          if (
            active &&
            (url.protocol === "https:" ||
              (import.meta.env.DEV && url.origin === "http://127.0.0.1:4177"))
          )
            setImage(result.url);
        })
        .catch(() => {
          /* The shared missing-image state remains; editor retains photo recovery. */
        });
    return () => {
      active = false;
    };
  }, [application.id, photo?.id, session.scope]);
  const item = application.payload["item"] as
    | {
        price?: number | null;
        unit?: string;
        brand?: string;
        viscosity?: string;
      }
    | undefined;
  const rate = application.payload["rate"];
  const price = item?.price ?? (typeof rate === "number" ? rate : null);
  return (
    <CatalogueCard
      href={href}
      title={String(
        application.payload[product === "mobility" ? "title" : "name"] ||
          "Untitled listing",
      )}
      image={image}
      status={status}
      meta={String(application.payload["location"] || "")}
      price={
        price !== null
          ? `MWK ${price.toLocaleString("en-MW")} / ${item?.unit ?? String(application.payload["unit"])}`
          : undefined
      }
      facts={[item?.brand, item?.viscosity]}
    />
  );
}
