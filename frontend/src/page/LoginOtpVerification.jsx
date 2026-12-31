import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import '../style/login.css';

const LoginOtpVerification = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState(location.state?.notice || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);

  const verifyOtp = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not verify that code.');
      setVerified(true);
      setMessage(data.message || 'Email verified successfully. You can now log in.');
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  const resendOtp = async () => {
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/otp/resend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not send another code.');
      setMessage(data.message || 'A new verification code has been sent.');
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="otp-title">
        <div className="login-card__intro">
          <span className="login-card__mark" aria-hidden="true">s</span>
          <span className="login-card__eyebrow">One last step</span>
          <h1 id="otp-title">Verify your email</h1>
          <p>Enter the six-digit code sent to your email address.</p>
        </div>
        {!verified ? <form className="login-form" onSubmit={verifyOtp}>
          <label htmlFor="otp-email">Email address</label>
          <input id="otp-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label className="create-account__label" htmlFor="otp-code">Verification code</label>
          <input id="otp-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="6-digit code" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} required />
          {error && <p className="login-form__error" role="alert">{error}</p>}
          {message && <p className="otp-success" role="status">{message}</p>}
          <button className="login-form__submit" type="submit" disabled={submitting}>{submitting ? 'Verifying…' : 'Verify email'}</button>
        </form> : (
          <button className="login-form__submit" type="button" onClick={() => navigate('/login', { replace: true, state: { from: location.state?.from, email } })}>
            Go to login
          </button>
        )}
        {!verified && <p className="login-card__signup">Didn’t receive a code? <button className="otp-resend" type="button" disabled={submitting || !email} onClick={resendOtp}>Resend code</button></p>}
        {!verified && <p className="login-card__signup"><Link to="/register">Back to create account</Link></p>}
      </section>
    </main>
  );
};

export default LoginOtpVerification;
