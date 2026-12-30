import { createFileRoute } from "@tanstack/react-router";
import { ListingCollection } from "../components/listing-collection";
export const Route=createFileRoute("/saved")({head:()=>({meta:[{title:"Saved | Grandline"},{name:"robots",content:"noindex,follow"}]}),component:()=> <ListingCollection />});
