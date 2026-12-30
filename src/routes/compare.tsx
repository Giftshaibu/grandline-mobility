import { createFileRoute } from "@tanstack/react-router";
import { ListingCollection } from "../components/listing-collection";
export const Route=createFileRoute("/compare")({head:()=>({meta:[{title:"Compare | Grandline"},{name:"robots",content:"noindex,follow"}]}),component:()=> <ListingCollection compare/>});
