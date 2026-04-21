import crypto from 'node:crypto';

import { createSessionToken, verifySessionToken } from '../../../src/utils/session-token.js';

const signToken = (payload: Record<string, unknown>, secret: string, header: Record<string, unknown> = { alg: 'HS256', typ: 'JWT' }) => {
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedBody = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(`${encodedHeader}.${encodedBody}`).digest('base64url');
  return `${encodedHeader}.${encodedBody}.${signature}`;
};

describe('session token', () => {
  it('creates a token that can be verified for the same user', () => {
    const session = createSessionToken(
      { userId: 'user-123', username: 'naruto' },
      'super-secret-session-key',
      600,
    );

    expect(verifySessionToken(session.token, 'super-secret-session-key')).toMatchObject({
      sub: 'user-123',
      username: 'naruto',
    });
  });

  it('rejects a token signed with a different secret', () => {
    const session = createSessionToken(
      { userId: 'user-123', username: 'naruto' },
      'super-secret-session-key',
      600,
    );

    expect(verifySessionToken(session.token, 'wrong-secret-session-key')).toBeNull();
  });

  it('rejects expired tokens', () => {
    const now = Math.floor(Date.now() / 1000);
    const token = signToken(
      {
        sub: 'user-123',
        username: 'naruto',
        iat: now - 1200,
        exp: now - 600,
      },
      'super-secret-session-key',
    );

    expect(verifySessionToken(token, 'super-secret-session-key')).toBeNull();
  });

  it('rejects malformed tokens', () => {
    expect(verifySessionToken('not-a-valid-token', 'super-secret-session-key')).toBeNull();
  });

  it('rejects a signed token that is missing an issued-at claim', () => {
    const now = Math.floor(Date.now() / 1000);
    const token = signToken(
      {
        sub: 'user-123',
        username: 'naruto',
        exp: now + 600,
      },
      'super-secret-session-key',
    );

    expect(verifySessionToken(token, 'super-secret-session-key')).toBeNull();
  });

  it('rejects signed tokens with unsupported headers', () => {
    const now = Math.floor(Date.now() / 1000);
    const token = signToken(
      {
        sub: 'user-123',
        username: 'naruto',
        iat: now,
        exp: now + 600,
      },
      'super-secret-session-key',
      { alg: 'none', typ: 'JWT' },
    );

    expect(verifySessionToken(token, 'super-secret-session-key')).toBeNull();
  });
});
