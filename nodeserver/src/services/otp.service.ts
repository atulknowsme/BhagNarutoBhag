export const otpService = {
  async sendOtp(target: string) {
    return { target, sent: true };
  },
  async verifyOtp(target: string, otp: string) {
    return { target, verified: otp.length > 0 };
  },
};
