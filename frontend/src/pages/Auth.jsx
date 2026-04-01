import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';
import { authApi } from '../services/authApi';

const initialForm = {
  username: '',
  email: '',
  otp: '',
};

export default function Auth() {
  const navigate = useNavigate();
  const { signIn } = useAuthSession();
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState('identity');
  const [requestMeta, setRequestMeta] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const normalizedUsername = useMemo(() => form.username.trim(), [form.username]);
  const normalizedEmail = useMemo(() => form.email.trim().toLowerCase(), [form.email]);

  const updateField = (field) => (event) => {
    setError('');
    setFeedback('');
    setForm((current) => ({
      ...current,
      [field]: event.target.value,
    }));
  };

  const handleIdentitySubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setFeedback('');

    try {
      const usernameStatus = await authApi.checkUsername(normalizedUsername);
      if (!usernameStatus.available) {
        throw new Error('This shinobi name is already taken. Choose another username.');
      }

      const otpResponse = await authApi.requestOtp(normalizedEmail);
      setRequestMeta(otpResponse);
      setStep('otp');
      setFeedback(
        otpResponse.delivery === 'development-fallback'
          ? `Development OTP: ${otpResponse.otp}`
          : `OTP sent to ${normalizedEmail}`,
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setFeedback('');

    try {
      const verification = await authApi.verifyOtp({
        username: normalizedUsername,
        target: normalizedEmail,
        otp: form.otp.trim(),
      });

      const profile = await authApi.getProfile(verification.user.id);
      signIn(profile);
      setFeedback('Identity sealed. Redirecting to mission control...');
      navigate('/BhagNarutoBhag/home', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRestart = () => {
    setStep('identity');
    setRequestMeta(null);
    setFeedback('');
    setError('');
    setForm(initialForm);
  };

  return (
    <section className="auth-screen">
      <div className="auth-screen__backdrop auth-screen__backdrop--left" />
      <div className="auth-screen__backdrop auth-screen__backdrop--right" />
      <div className="auth-shell">
        <div className="auth-shell__story">
          <p className="auth-kicker">BhagNarutoBhag V2</p>
          <h1>Enter the Hidden Arena</h1>
          <p className="auth-copy">
            Reserve your shinobi name, verify your email, and unlock the battle lobby before the match queue opens.
          </p>
          <div className="auth-stats">
            <div>
              <span>Mode</span>
              <strong>2v2 arena</strong>
            </div>
            <div>
              <span>Auth</span>
              <strong>Email OTP</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{step === 'identity' ? 'Registration' : 'Verification'}</strong>
            </div>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-panel__header">
            <p className="auth-step">Step {step === 'identity' ? '01' : '02'}</p>
            <h2>{step === 'identity' ? 'Claim your identity' : 'Verify your OTP'}</h2>
            <p>
              {step === 'identity'
                ? 'Choose a unique username and the email where your OTP should arrive.'
                : 'Enter the six-digit code to finish onboarding and load your profile.'}
            </p>
          </div>

          {step === 'identity' ? (
            <form className="auth-form" onSubmit={handleIdentitySubmit}>
              <label>
                <span>Username</span>
                <input
                  value={form.username}
                  onChange={updateField('username')}
                  placeholder="naruto_uzumaki"
                  minLength={3}
                  maxLength={20}
                  required
                />
              </label>

              <label>
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={updateField('email')}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <button className="auth-button" type="submit" disabled={loading}>
                {loading ? 'Checking...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleOtpSubmit}>
              <div className="auth-review">
                <div>
                  <span>Username</span>
                  <strong>{normalizedUsername}</strong>
                </div>
                <div>
                  <span>Email</span>
                  <strong>{normalizedEmail}</strong>
                </div>
                <div>
                  <span>Delivery</span>
                  <strong>{requestMeta?.delivery ?? 'email'}</strong>
                </div>
              </div>

              <label>
                <span>OTP Code</span>
                <input
                  value={form.otp}
                  onChange={updateField('otp')}
                  inputMode="numeric"
                  placeholder="123456"
                  minLength={6}
                  maxLength={6}
                  required
                />
              </label>

              <button className="auth-button" type="submit" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify and Continue'}
              </button>

              <button className="auth-link" type="button" onClick={handleRestart}>
                Start over
              </button>
            </form>
          )}

          {feedback ? <p className="auth-feedback auth-feedback--ok">{feedback}</p> : null}
          {error ? <p className="auth-feedback auth-feedback--error">{error}</p> : null}
        </div>
      </div>
    </section>
  );
}
