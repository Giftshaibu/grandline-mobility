import { createFileRoute } from "@tanstack/react-router";
import { BusinessBrowser } from "../components/business-browser";
export const Route=createFileRoute("/businesses/")({head:()=>({meta:[{title:"Businesses | Grandline"}]}),component:BusinessBrowser});
