import type { Metadata } from "next";
import { StoreLocationsManager } from "@/components/admin/stores/StoreLocationsManager";

export const metadata: Metadata = { title: "Store" };

export default function StorePage() {
  return <StoreLocationsManager />;
}
