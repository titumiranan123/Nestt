import { NextResponse } from 'next/server';
import { forwardApiContext, proxyHeaders, storeApiDevice } from '@/lib/backend-context';

export async function POST(request: Request) {
  const backend = process.env.BACKEND_API_URL?.replace(/\/+$/, '');
  if (!backend) return NextResponse.json({ message: 'AR design service is not configured.' }, { status: 503 });
  try {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    const authorization = request.headers.get('authorization');
    if (authorization) headers.set('Authorization', authorization);
    const upstream = await fetch(`${backend}/ar/designs`, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(5_000),
      headers: await forwardApiContext(request.headers, headers),
      body: JSON.stringify(await request.json()),
    });
    await storeApiDevice(upstream);
    return NextResponse.json(await upstream.json(), { status: upstream.status, headers: proxyHeaders(upstream, { 'Cache-Control': 'no-store' }) });
  } catch { return NextResponse.json({ message: 'Could not reach the AR design service.' }, { status: 502 }); }
}
