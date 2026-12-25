import { it, expect, vi } from "vitest";
import { act, screen, fireEvent } from "@testing-library/react";
vi.mock("../src/lib/config",()=>({liveServices:true,liveMobility:true,apiBaseUrl:"https://api.example.test",ecosystem:[]}));
vi.mock("../src/components/auth-session",()=>({AuthSession:({children}:{children:(value:unknown)=>unknown})=>children({staff:true,getToken:async()=>"token"})}));
vi.mock("../src/lib/business-api",async(original)=>({...await original<typeof import("../src/lib/business-api")>(),businessRequest:vi.fn()}));
import { businessRequest } from "../src/lib/business-api";
import { StaffApplications } from "../src/components/staff-applications";
import { renderStaff } from "./staff-test-router";
const id="12345678-1234-4234-8234-123456789012";
for(const published of [true,false])it(`shows Delete only on the record when published=${published}`,async()=>{
  vi.mocked(businessRequest).mockImplementation(async(path)=>path.includes("business-billing")?{billing:null,reviewRequired:false,overdue:false,categoryGuidance:[],payments:[],events:[],instructions:{paymentAccounts:[],contactPath:"/contact",message:"Fixture"}}:path.endsWith("/"+id)?{application:{id,businessId:id,version:1,status:"approved",payload:{name:"Fixture"},media:[],events:[],publication:{published,slug:"fixture",revision:1}}}:{items:[{id,businessId:id,version:1,status:"approved",payload:{name:"Fixture"},media:[],events:[],publication:{published,slug:"fixture",revision:1}}],nextCursor:null});
  await renderStaff(<StaffApplications/>);
  const link = await screen.findByRole("link", {name: /Fixture Approved/});
  expect(screen.queryByRole("button",{name:"Delete listing",exact:true})).not.toBeInTheDocument();
  await act(async () => {
    fireEvent.click(link);
  });
  expect(await screen.findByText(published ? "Approved · Published" : "Approved · Not published")).toBeVisible();
  expect(await screen.findAllByRole("button",{name:"Delete listing",exact:true})).toHaveLength(1);
});
