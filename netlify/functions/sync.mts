import { getStore } from '@netlify/blobs';
import { getUser, refreshSession, verifyRequestOrigin } from '@netlify/identity';
import type { Config, Context } from '@netlify/functions';

const MAX_STATE_BYTES = 512 * 1024; // 512 KB generous limit for personal routine & calendar state

function getSyncStore(context: Context) {
  const isProd = context.deploy?.context === 'production';
  return getStore(isProd ? 'locked-in-sync-prod' : 'locked-in-sync-preview');
}

export default async (req: Request, context: Context): Promise<Response> => {
  // Attempt silent token refresh if near expiry before reading user
  try {
    await refreshSession();
  } catch {
    // Non-fatal; getUser() below will validate active session
  }

  const user = await getUser();
  if (!user || !user.id) {
    return Response.json(
      { error: 'No autenticado. Inicia sesión para sincronizar tus datos.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const store = getSyncStore(context);
  const blobKey = `user-${user.id}`;

  if (req.method === 'GET') {
    const saved = await store.get(blobKey, { type: 'json' });
    return Response.json(
      {
        state: saved ?? null,
        user: {
          id: user.id,
          email: user.email ?? '',
          name: user.name ?? ''
        }
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (req.method === 'PUT') {
    try {
      verifyRequestOrigin(req);
    } catch {
      return Response.json(
        { error: 'Origen de solicitud no permitido.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const rawText = await req.text();
    if (rawText.length > MAX_STATE_BYTES) {
      return Response.json(
        { error: 'El estado excede el límite permitido.' },
        { status: 413, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    let body: { state?: Record<string, unknown> };
    try {
      body = JSON.parse(rawText);
    } catch {
      return Response.json(
        { error: 'JSON inválido.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const incomingState = body?.state;
    if (!incomingState || typeof incomingState !== 'object' || !incomingState.schedules) {
      return Response.json(
        { error: 'Estructura de estado inválida.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const updatedAt =
      typeof incomingState.updatedAt === 'number' ? incomingState.updatedAt : Date.now();
    const payload = { ...incomingState, updatedAt };

    await store.setJSON(blobKey, payload, {
      metadata: {
        userId: user.id,
        updatedAt: String(updatedAt)
      }
    });

    return Response.json(
      { ok: true, updatedAt },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return Response.json(
    { error: 'Método no permitido.' },
    { status: 405, headers: { Allow: 'GET, PUT', 'Cache-Control': 'no-store' } }
  );
};

export const config: Config = {
  path: '/api/sync',
  method: ['GET', 'PUT']
};
