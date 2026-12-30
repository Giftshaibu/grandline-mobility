import {expect,it} from "vitest";
import {renderToString} from "react-dom/server";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import {MobilityDetail} from "../src/components/mobility-detail";
import {entrySchema} from "../src/lib/contracts";
import {hire} from "./fixtures";
it("server renders supplied vehicle facts and inherited business contact buttons",()=>{const entry=entrySchema.parse({...hire,provider:{...hire.provider,contact:{phone:"+265990000000",whatsapp:"+265990000000"}}});const html=renderToString(<QueryClientProvider client={new QueryClient()}><MobilityDetail kind="hire" slug={entry.slug} initial={{state:"ready",data:entry}}/></QueryClientProvider>);expect(html).toContain("Specifications");expect(html).toContain("About this listing");expect(html).toContain("wa.me/265990000000");expect(html).toContain("tel:+265990000000");expect(html).toContain("Fixture hire vehicle");expect(html).toContain("text-brand");});
