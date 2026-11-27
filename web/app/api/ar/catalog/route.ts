import { NextResponse } from 'next/server';
import { forwardClientIp, proxyHeaders } from '@/lib/backend-context';

export async function GET(request: Request) {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, '');
  if (!backend) return NextResponse.json({ message: 'AR catalogue service is not configured.' }, { status: 503 });
  try {
    const upstream = await fetch(`${backend}/ar/catalog`, { cache: 'no-store', headers: forwardClientIp(request.headers), signal: AbortSignal.timeout(4_000) });
    return NextResponse.json(await upstream.json(), { status: upstream.status, headers: proxyHeaders(upstream, { 'Cache-Control': 'no-store' }) });
  } catch { return NextResponse.json({ message: 'Could not reach the AR catalogue service.' }, { status: 502 }); }
}
