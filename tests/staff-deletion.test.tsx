import { it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
vi.mock("../src/lib/config",()=>({liveServices:true,liveMobility:true,apiBaseUrl:"https://api.example.test",ecosystem:[]}));
vi.mock("../src/components/auth-session",()=>({AuthSession:({children}:{children:(value:unknown)=>unknown})=>children({staff:true,getToken:async()=>"token"})}));
vi.mock("../src/lib/business-api",async(original)=>({...await original<typeof import("../src/lib/business-api")>(),businessRequest:vi.fn()}));
import { businessRequest } from "../src/lib/business-api";
import { StaffApplications } from "../src/components/staff-applications";
import { renderStaff } from "./staff-test-router";
const id="12345678-1234-4234-8234-123456789012";
for(const published of [true,false])it(`shows Delete on the existing card and detail when published=${published}`,async()=>{
  vi.mocked(businessRequest).mockImplementation(async(path)=>path.includes("business-billing")?{billing:null,reviewRequired:false,overdue:false,categoryGuidance:[],payments:[],events:[],instructions:{paymentAccounts:[],contactPath:"/contact",message:"Fixture"}}:path.endsWith("/"+id)?{application:{id,businessId:id,version:1,status:"approved",payload:{name:"Fixture"},media:[],events:[],publication:{published,slug:"fixture",revision:1}}}:{items:[{id,businessId:id,version:1,status:"approved",payload:{name:"Fixture"},media:[],events:[],publication:{published,slug:"fixture",revision:1}}],nextCursor:null});
  renderStaff(<StaffApplications/>);
  expect(await screen.findByRole("button",{name:"Delete listing",exact:true})).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:"Review provider"}));
  expect(await screen.findAllByRole("button",{name:"Delete listing",exact:true})).toHaveLength(1);
});
