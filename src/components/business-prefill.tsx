import { businessProfileResponse } from "../lib/business-profile";
import { useEffect, type RefObject } from "react";
import { splitLocation } from "@grandline/ui/location";
import { DraftBusinessField, useDraft } from "./live-application-actions";
import { applicationPage, businessRequest } from "../lib/business-api";
import type { MobilityApplication } from "../lib/mobility-application";

/** Reuse business/contact details; a new vehicle always starts with its own specifications. */
export function BusinessPrefill({
  onPrefill,
  loaded,
}: {
  onPrefill: (value: Partial<MobilityApplication>) => void;
  loaded: RefObject<string>;
}) {
  const state = useDraft();
  const selected = state.kind === "ready" ? state.businessId : "";
  useEffect(() => {
    if (
      state.kind !== "ready" ||
      state.application ||
      !selected ||
      loaded.current === selected
    )
      return;
    loaded.current = selected;
    void state.execute(async (token) => {
      const business = state.businesses.find((row) => row.id === selected);
      const page = await businessRequest(
        `/mobility/applications?businessId=${encodeURIComponent(selected)}&limit=1`,
        applicationPage,
        token,
      );
      const detail=await businessRequest(`/businesses/${selected}/profile`,businessProfileResponse,token);
      const central=detail.business.profile;
      const payload = page.items[0]?.payload;
      if (!payload) {
        onPrefill({ name: business?.name ?? "" });
        return;
      }
      const location = splitLocation(central.location || String(payload["location"] ?? ""));
      onPrefill({
        name: business?.name ?? String(payload["name"] ?? ""),
        businessType: String(payload["businessType"] ?? ""),
        contactName: detail.business.name,
        phone: central.phone,
        email: String(payload["email"] ?? ""),
        location: location.place,
        region: location.region,
        areas: Array.isArray(payload["serviceAreas"])
          ? payload["serviceAreas"].join(", ")
          : "",
      });
      state.setPublishPhone(central.publishPhone);
    });
  }, [selected]);
  return <DraftBusinessField />;
}
