import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@grandline/ui";
import { AccountTabs } from "@grandline/ui/account";
import { HugeiconsIcon } from "@hugeicons/react";
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon";
import LayoutListIcon from "@hugeicons/core-free-icons/LayoutListIcon";
import Money01Icon from "@hugeicons/core-free-icons/Money01Icon";
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon";
import { OwnerCatalogue } from "./owner-catalogue";
import { BusinessProfileEditor } from "./business-profile-editor";
import { BusinessBillingPanel } from "./business-billing-panel";
import { NotificationInbox, EnquiryInbox } from "./notification-center";
import { AuthSession, type Session } from "./auth-session";
import { businessPage, businessRequest } from "../lib/business-api";
import { liveMobility } from "../lib/config";
export function BusinessDashboard(){return <section className="wrap section"><div className="owner-heading"><h1 className="directory-title">My businesses</h1><a className="button" href="/list">List a business</a></div>{liveMobility?<AuthSession>{session=><OwnerWorkspace key={session.scope} session={session}/>}</AuthSession>:<p>Business management is temporarily unavailable.</p>}</section>;}
function OwnerWorkspace({session}:{session:Session}){
 const [chosen,setChosen]=useState(()=>typeof window === "undefined"?"":new URLSearchParams(window.location.search).get("business")??"");
 const query=useQuery({queryKey:["owner-business-selector",session.scope],queryFn:async()=>{const rows:typeof businessPage._type.items=[];let cursor:string|null=null;const seen=new Set<string>();do{const page:typeof businessPage._type=await businessRequest(`/businesses?limit=50${cursor?`&cursor=${encodeURIComponent(cursor)}`:''}`,businessPage,session.getToken);rows.push(...page.items.filter(row=>!row.products || row.products.some(value=>value.product === "mobility")));cursor=page.nextCursor;if(cursor&&seen.has(cursor))throw new Error("Businesses could not load. Retry.");if(cursor)seen.add(cursor);}while(cursor);return rows;},retry:false,gcTime:0});
 const id=query.data?.some(row=>row.id===chosen)?chosen:query.data?.[0]?.id;
 if(query.isPending)return <p role="status">Loading your businesses…</p>;
 if(query.isError)return <p role="alert">{query.error.message}<Button variant="text" onClick={()=>void query.refetch()}>Retry</Button></p>;
 if(!id)return <p>No businesses yet. <a href="/list">List your business</a>.</p>;
 const label=(icon:typeof Store01Icon,text:string)=><span className="inline-flex items-center gap-2"><HugeiconsIcon icon={icon} size={18} strokeWidth={1.8}/>{text}</span>;
 return <><label className="field mb-6"><span>Business</span><select value={id} onChange={event=>setChosen(event.target.value)}>{query.data.map(row=><option value={row.id} key={row.id}>{row.name}</option>)}</select></label><AccountTabs key={id} path="/my-businesses" tabs={[
 {id:"profile",label:label(Store01Icon,"Business profile"),content:<BusinessProfileEditor businessId={id} session={session}/>},
 {id:"listings",label:label(LayoutListIcon,"Fleet"),content:<OwnerCatalogue key={id} session={session} selectedBusinessId={id}/>},
 {id:"enquiries",label:label(Mail01Icon,"Enquiries"),content:<EnquiryInbox session={session} product="mobility" businessId={id}/>},
 {id:"billing",label:label(Money01Icon,"Billing"),content:<BusinessBillingPanel businessId={id} session={session}/>},
 {id:"notifications",label:label(Mail01Icon,"Notifications"),content:<NotificationInbox session={session}/>}
 ]}/></>;
}
