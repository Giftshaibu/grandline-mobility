import type { QueryClient } from "@tanstack/react-query";
import { directory, type Kind } from "./directory";
export function preloadMobilityDetail(client:QueryClient,kind:Kind,slug:string){return client.ensureQueryData({queryKey:["mobility",kind,slug],queryFn:({signal})=>directory.detail(slug,kind,AbortSignal.any([signal,AbortSignal.timeout(8000)])),staleTime:60000,retry:false});}
