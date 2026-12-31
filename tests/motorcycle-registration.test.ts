import { expect,it } from "vitest";
import { emptyMobilityApplication,changeListingType } from "../src/lib/mobility-application";
import { mobilityDraft,restoreMobilityDraft } from "../src/lib/mobility-draft";
it("uses supplied operator details without inventing vehicle specifications",()=>{
 const draft={...changeListingType(emptyMobilityApplication(),"bike-operator"),name:"My motorcycle business",description:"Motorcycle pickups in Lilongwe"};
 const value=mobilityDraft(draft,true);
 expect(value).toMatchObject({title:draft.name,terms:draft.description,make:"",model:"",category:"motorcycle",passengers:1,operator:"included",email:""});
 expect(restoreMobilityDraft(value).draft.email).toBe("");
});
