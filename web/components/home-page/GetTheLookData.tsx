import "server-only";
import { renderClientHeaders } from "@/lib/backend-context";
import { GetTheLookSection, type LookSectionData } from "./GetTheLookSection";
export async function GetTheLookData() {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, "");
  if (!backend) return null;
  try {
    const response = await fetch(`${backend}/public/look-section`, { cache: "no-store", headers: await renderClientHeaders(), signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const data: LookSectionData | null = await response.json();
    return data?.looks?.length ? <GetTheLookSection data={data} /> : null;
  } catch { return null; }
}
