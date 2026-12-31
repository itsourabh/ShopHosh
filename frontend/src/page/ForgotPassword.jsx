import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import '../style/login.css';

const ForgotPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requestCode = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/password/forgot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not send a reset code.');
      setCodeSent(true);
      setMessage(data.message || 'A password reset code has been sent.');
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/password/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), password })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not reset your password.');
      navigate('/login', { replace: true, state: { email, from: location.state?.from } });
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="forgot-password-title">
        <div className="login-card__intro">
          <span className="login-card__mark" aria-hidden="true">s</span>
          <span className="login-card__eyebrow">Account recovery</span>
          <h1 id="forgot-password-title">Reset your password</h1>
          <p>{codeSent ? 'Enter the code from your email and choose a new password.' : 'Enter your email to receive a password reset code.'}</p>
        </div>

        {!codeSent ? (
          <form className="login-form" onSubmit={requestCode}>
            <label htmlFor="forgot-email">Email address</label>
            <input id="forgot-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            {error && <p className="login-form__error" role="alert">{error}</p>}
            <button className="login-form__submit" type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send reset code'}</button>
          </form>
        ) : (
          <form className="login-form" onSubmit={handleReset}>
            <label htmlFor="reset-code">Reset code</label>
            <input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="6-digit code" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} required />
            <label className="create-account__label" htmlFor="reset-password">New password</label>
            <input id="reset-password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <label className="create-account__label" htmlFor="reset-confirm-password">Confirm password</label>
            <input id="reset-confirm-password" type="password" autoComplete="new-password" minLength={8} placeholder="Enter your password again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            {error && <p className="login-form__error" role="alert">{error}</p>}
            {message && <p className="otp-success" role="status">{message}</p>}
            <button className="login-form__submit" type="submit" disabled={submitting}>{submitting ? 'Updating…' : 'Reset password'}</button>
          </form>
        )}

        <p className="login-card__signup"><Link to="/login" state={{ email }}>Back to login</Link></p>
      </section>
    </main>
  );
};

export default ForgotPassword;
