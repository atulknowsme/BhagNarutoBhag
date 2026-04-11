import crypto from 'node:crypto';

import { createSessionToken, verifySessionToken } from '../../../src/utils/session-token.js';

const signToken = (payload: Record<string, unknown>, secret: string) => {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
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
});
