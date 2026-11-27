import { redirect } from "next/navigation";

export default function InventoryAdjustmentsRoute() {
  redirect("/admin/inventory#movement-log");
}
