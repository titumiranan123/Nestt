import type { NextRequest } from "next/server";
import { handlers } from "@/auth";

async function handleSessionRequest(request: NextRequest) {
  const response = await handlers[request.method === "POST" ? "POST" : "GET"](request);
  if (request.nextUrl.pathname.replace(/\/$/, "") !== "/api/auth/session") return response;

  // Auth.js re-encodes JWTs on session reads. An overlapping read must never
  // overwrite the newer session cookie written by the backend API proxy.
  const headers = new Headers(response.headers);
  headers.delete("set-cookie");
  return new Response(response.body, { status: response.status, headers });
}

export { handleSessionRequest as GET, handleSessionRequest as POST };
