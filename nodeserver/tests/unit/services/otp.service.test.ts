import { jest } from '@jest/globals';

import { buildOtpService } from '../../../src/services/otp.service.js';

type OtpRecord = {
  id: string;
  channel: 'email';
  target: string;
  code: string;
  expires_at: string;
  consumed_at: string | null;
  created_at: string;
};

const buildService = () => {
  const repository = {
    createOtp: jest.fn<() => Promise<OtpRecord>>(),
    getLatestActiveOtp: jest.fn<() => Promise<OtpRecord | null>>(),
    countRecentRequests: jest.fn<() => Promise<number>>(),
    hasRecentRequest: jest.fn<() => Promise<boolean>>(),
    markConsumed: jest.fn<() => Promise<void>>(),
  };
  const mailer = {
    isConfigured: jest.fn<() => boolean>(),
    sendOtpEmail: jest.fn<() => Promise<void>>(),
  };
  const environment = {
    NODE_ENV: 'development',
  };

  repository.hasRecentRequest.mockResolvedValue(false);
  repository.countRecentRequests.mockResolvedValue(0);
  repository.createOtp.mockResolvedValue({
    id: 'otp-1',
    channel: 'email',
    target: 'test@example.com',
    code: '123456',
    expires_at: '2026-04-21T10:00:00.000Z',
    consumed_at: null,
    created_at: '2026-04-21T09:50:00.000Z',
  });
  mailer.isConfigured.mockReturnValue(false);
  mailer.sendOtpEmail.mockResolvedValue();

  return {
    service: buildOtpService({ repository, mailer, environment }),
    repository,
    mailer,
    environment,
  };
};

describe('otp service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('normalizes email and stores a generated OTP', async () => {
    const { service, repository } = buildService();
    jest.spyOn(Math, 'random').mockReturnValue(0.234567);

    const result = await service.sendOtp({ channel: 'email', target: ' Test@Example.COM ' });

    expect(repository.createOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        channel: 'email',
        target: 'test@example.com',
        code: '311110',
      }),
    );
    expect(result).toMatchObject({
      sent: true,
      target: 'test@example.com',
      delivery: 'development-fallback',
      otp: '311110',
    });
  });

  it('blocks OTP requests during resend cooldown', async () => {
    const { service, repository } = buildService();
    repository.hasRecentRequest.mockResolvedValue(true);

    await expect(service.sendOtp({ channel: 'email', target: 'test@example.com' })).rejects.toMatchObject({
      statusCode: 429,
    });
  });

  it('blocks OTP requests beyond the rolling request limit', async () => {
    const { service, repository } = buildService();
    repository.countRecentRequests.mockResolvedValue(5);

    await expect(service.sendOtp({ channel: 'email', target: 'test@example.com' })).rejects.toMatchObject({
      statusCode: 429,
    });
  });

  it('sends email when SMTP is configured', async () => {
    const { service, mailer } = buildService();
    mailer.isConfigured.mockReturnValue(true);

    const result = await service.sendOtp({ channel: 'email', target: 'test@example.com' });

    expect(mailer.sendOtpEmail).toHaveBeenCalledWith({
      to: 'test@example.com',
      otp: expect.stringMatching(/^\d{6}$/),
      expiresInMinutes: 10,
    });
    expect(result.delivery).toBe('email');
  });

  it('rejects production OTP requests when SMTP is not configured', async () => {
    const { service, environment } = buildService();
    environment.NODE_ENV = 'production';

    await expect(service.sendOtp({ channel: 'email', target: 'test@example.com' })).rejects.toThrow('SMTP is not configured');
  });

  it('verifies a valid OTP and marks it consumed', async () => {
    const { service, repository } = buildService();
    repository.getLatestActiveOtp.mockResolvedValue({
      id: 'otp-1',
      channel: 'email',
      target: 'test@example.com',
      code: '123456',
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      consumed_at: null,
      created_at: new Date().toISOString(),
    });

    await expect(service.verifyOtp({ channel: 'email', target: 'TEST@example.com', otp: '123456' })).resolves.toEqual({
      verified: true,
    });
    expect(repository.markConsumed).toHaveBeenCalledWith('otp-1');
  });

  it('rejects invalid, missing, and expired OTP records', async () => {
    const { service, repository } = buildService();

    repository.getLatestActiveOtp.mockResolvedValueOnce(null);
    await expect(service.verifyOtp({ channel: 'email', target: 'test@example.com', otp: '123456' })).resolves.toEqual({
      verified: false,
      reason: 'OTP not found',
    });

    repository.getLatestActiveOtp.mockResolvedValueOnce({
      id: 'otp-1',
      channel: 'email',
      target: 'test@example.com',
      code: '123456',
      expires_at: new Date(Date.now() - 60_000).toISOString(),
      consumed_at: null,
      created_at: new Date().toISOString(),
    });
    await expect(service.verifyOtp({ channel: 'email', target: 'test@example.com', otp: '123456' })).resolves.toEqual({
      verified: false,
      reason: 'OTP expired',
    });

    repository.getLatestActiveOtp.mockResolvedValueOnce({
      id: 'otp-2',
      channel: 'email',
      target: 'test@example.com',
      code: '654321',
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      consumed_at: null,
      created_at: new Date().toISOString(),
    });
    await expect(service.verifyOtp({ channel: 'email', target: 'test@example.com', otp: '123456' })).resolves.toEqual({
      verified: false,
      reason: 'OTP invalid',
    });
  });
});
