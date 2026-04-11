import crypto from 'node:crypto';

const encoder = new TextEncoder();

type SessionPayload = {
  sub: string;
  username: string;
  iat: number;
  exp: number;
};

const encodeBase64Url = (input: string | Uint8Array) => Buffer.from(input).toString('base64url');
const decodeBase64Url = (input: string) => Buffer.from(input, 'base64url').toString('utf8');

const createSignature = (message: string, secret: string) =>
  crypto.createHmac('sha256', secret).update(message).digest('base64url');

export const createSessionToken = (input: { userId: string; username: string }, secret: string, ttlSeconds: number) => {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: input.userId,
    username: input.username,
    iat: now,
    exp: now + ttlSeconds,
  };

  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const encodedHeader = encodeBase64Url(JSON.stringify(header));
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = createSignature(signingInput, secret);

  return {
    token: `${signingInput}.${signature}`,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    claims: payload,
  };
};

export const verifySessionToken = (token: string, secret: string) => {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const expectedSignature = createSignature(signingInput, secret);

  const providedBuffer = encoder.encode(signature);
  const expectedBuffer = encoder.encode(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(providedBuffer, expectedBuffer)) {
    return null;
  }

  try {
    const header = JSON.parse(decodeBase64Url(encodedHeader));
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const payload = JSON.parse(decodeBase64Url(encodedPayload)) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || !payload.username || !payload.iat || !payload.exp || payload.exp <= payload.iat || payload.exp <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};
