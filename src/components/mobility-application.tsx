import { useDraft } from "./live-application-actions";
import { BusinessPrefill } from "./business-prefill";
import { listingLocation } from "@grandline/ui/location";
import { liveMobility } from "../lib/config";
import {
  DraftController,
  DraftPhoneConsent,
  DraftSavedPhotos,
} from "./live-application-actions";
import { useState, useRef } from "react";
import { ApplicationWizard } from "./application-wizard";
import {
  ApplicationPhotos,
  PhotoGallery,
  useApplicationPhotos,
} from "./application-photos";
import {
  ReviewSection,
  ReviewFacts,
  ListingFeeGuide,
} from "./application-fields";
import { MobilityApplicationFields } from "./mobility-application-fields";
import {
  mobilitySteps,
  mobilityStepIndices,
  mobilityErrors,
  mobilityFeeRows,
  emptyMobilityApplication,
  changeListingType,
  listingTypeLabel,
  offeringCategoryLabel,
  type MobilityApplication,
} from "../lib/mobility-application";
import { optionalPrice } from "../lib/application-validation";
export function MobilityApplicationFlow() {
  const loadedBusiness = useRef("");
  const [draft, setDraft] = useState(emptyMobilityApplication);
  const photos = useApplicationPhotos();
  const stepIndices = mobilityStepIndices(draft.type);
  const visibleStep = (original: number) => stepIndices.indexOf(original);
  const [epoch, setEpoch] = useState(0);
  const update = (field: keyof MobilityApplication, value: string) => {
    if (field === "type" && value !== draft.type) {
      const next = changeListingType(draft, value);
      const baseline = changeListingType(emptyMobilityApplication(), draft.type);
      const hasOfferingDetails = (Object.keys(draft) as (keyof MobilityApplication)[]).some(
        (key) => key !== "type" && draft[key] !== next[key] && draft[key] !== baseline[key],
      );
      if (draft.type && (hasOfferingDetails || photos.files.length > 0) && !window.confirm(
        "Changing the listing type clears offering details and selected photos. Business and contact details stay. Continue?",
      )) return;
      setDraft(next);
      photos.setFiles([]);
    } else setDraft((previous) => ({ ...previous, [field]: value }));
  };
  return (
    <DraftController
      key={epoch}
      enabled={liveMobility}
      draft={draft}
      files={photos.files}
      onRestore={(value) => {
        setDraft(value);
        photos.setFiles([]);
      }}
    >
    <ApplicationWizard
      title="Get listed"
      steps={stepIndices.map(index => mobilitySteps[index]!)}
      validateStep={(step) => mobilityErrors(draft, stepIndices[step]!)}
      onReset={() => {
        setEpoch((value) => value + 1);
        loadedBusiness.current = ""; setDraft(emptyMobilityApplication());
        photos.setFiles([]);
      }}
      live={liveMobility}
      fees={<ListingFeeGuide rows={mobilityFeeRows(draft)} />}
      renderStep={(visibleIndex) => {
        const step = stepIndices[visibleIndex]!;
        return step === 3 ? (
          <>
            <DraftSavedPhotos />
            <ApplicationPhotos
              files={photos.files}
              previews={photos.previews}
              onChange={photos.setFiles}
            />
          </>
        ) : (
          <>
          {step === 1 && <BusinessPrefill loaded={loadedBusiness} onPrefill={value => setDraft(previous => ({ ...previous, ...value }))} />}
          <OfferingFields step={step} draft={draft} update={update}/>

          </>
        )
      ;}}
      renderReview={(edit) => {
        const offering: [string, string][] = [
          ["Title", draft.title],
          ["Category", offeringCategoryLabel(draft)],
        ];
        if (draft.type !== "logistics") {
          offering.push(
            ["Make", draft.make],
            ["Model", draft.model],
            ["Year", draft.year],
          );
          if (
            ["hire", "commercial", "bike-operator", "kabaza", "taxi-operator"].includes(
              draft.type,
            )
          )
            offering.push(["Passenger capacity", draft.passengers]);
          if (draft.type === "heavy-duty" || draft.type === "commercial")
            offering.push(["Load capacity (kg)", draft.cargoKg]);
          if (draft.type === "heavy-duty")
            offering.push([
              "Operator",
              draft.operator === "included"
                ? "Included"
                : draft.operator === "not-included"
                  ? "Not included"
                  : "To be confirmed",
            ]);
        }
        offering.push([
          draft.type === "logistics"
            ? "Cargo/service details"
            : "Offering terms",
          draft.terms,
        ]);
        if (!["bike-operator","kabaza"].includes(draft.type))
          offering.push([
            "Advertised rate",
            draft.rate
              ? `${optionalPrice(draft.rate)} / ${draft.unit}`
              : "Not supplied",
          ]);
        return (
          <>
            <ReviewSection title="Listing type" step={0} edit={edit}>
              <p>{listingTypeLabel(draft.type)}</p>
            </ReviewSection>
            <ReviewSection
              title="Business/operator details"
              step={1}
              edit={edit}
            >
              <ReviewFacts
                items={[
                  [
                    "Provider type",
                    draft.businessType === "company"
                      ? "Company or business"
                      : "Individual operator",
                  ],
                  ["Name", draft.name],
                  ["Description", draft.description],
                  ["Base location", listingLocation(draft.location, draft.region)],
                  ["Service areas", draft.areas],
                ]}
              />
            </ReviewSection>
            {draft.type !== "bike-operator" && <ReviewSection title="Offering details" step={visibleStep(2)} edit={edit}>
              <ReviewFacts items={offering} />
              {["bike-operator","kabaza"].includes(draft.type) && (
                <p>
                  No approval, dispatch eligibility, fare or rider assignment is
                  implied.
                </p>
              )}
            </ReviewSection>}
            <ReviewSection title="Photos" step={visibleStep(3)} edit={edit}>
              <PhotoGallery previews={photos.previews} />
            </ReviewSection>
            <ReviewSection title="Contact details" step={visibleStep(4)} edit={edit}>
              <ReviewFacts
                items={[
                  ["Contact name", draft.contactName],
                  ["Phone", draft.phone],
                  ["Email", draft.email || "Not supplied"],
                ]}
              />
            </ReviewSection>
          </>
        );
      }}
    />
    </DraftController>
  );
}

function OfferingFields({step,draft,update}:{step:number;draft:MobilityApplication;update:(field:keyof MobilityApplication,value:string)=>void}){
 const state=useDraft(),existing=state.kind === "ready" && !!state.businessId;
 if(step===4&&existing)return <><p>WhatsApp and Call buttons use your business profile. <a href="/my-businesses?tab=profile">Manage business contacts</a>.</p>{!draft.phone&&<p role="alert">Add a business phone in your profile before submitting this vehicle.</p>}<label className="field"><span>Private notification email{draft.type === "bike-operator" ? " (optional)" : ""}</span><input type="email" required={draft.type !== "bike-operator"} value={draft.email} onChange={event=>update("email",event.target.value)}/></label></>;
 return <><MobilityApplicationFields step={step} draft={draft} update={update}/>{step===4&&<DraftPhoneConsent/>}</>;
}
