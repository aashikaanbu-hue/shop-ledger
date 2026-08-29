"use client";

import { useState } from 'react';
import { loginUser, registerUser, requestPasswordReset, resetPassword } from './api-client';

const INITIAL_FORM = { name: '', email: '', password: '', confirmPassword: '' };

function AuthLogo() {
  return (
    <div className="auth-logo" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <rect x="8" y="5" width="48" height="54" rx="13" fill="#173f35" />
        <path d="M19 18h25M19 26h14" stroke="#fff4d6" strokeWidth="4" strokeLinecap="round" />
        <circle cx="23" cy="42" r="9" fill="#f5b942" />
        <text x="23" y="46" textAnchor="middle" fontSize="13" fontWeight="800" fill="#173f35">₹</text>
        <path d="M36 47l5-6 5 3 5-10" fill="none" stroke="#78d6a4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function AuthScreen({ recoveryMode = false, resetToken = '', onAuthenticated, onRecoveryComplete }) {
  const [mode, setMode] = useState(recoveryMode ? 'recovery' : 'login');
  const [form, setForm] = useState(INITIAL_FORM);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError('');
    setMessage('');
  };

  function switchMode(next) {
    setMode(next);
    setError('');
    setMessage('');
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'register') {
        if (!form.name.trim()) throw new Error('Enter your shop owner name.');
        if (form.password.length < 8) throw new Error('Password must contain at least 8 characters.');
        if (form.password !== form.confirmPassword) throw new Error('Passwords do not match.');

        const user = await registerUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        setMessage('Account created. Opening your ledger…');
        onAuthenticated?.(user);
      } else if (mode === 'forgot') {
        const result = await requestPasswordReset(form.email.trim());
        setMessage(result.message || 'Password reset link sent. Please check your email.');
      } else if (mode === 'recovery') {
        if (form.password.length < 8) throw new Error('Password must contain at least 8 characters.');
        if (form.password !== form.confirmPassword) throw new Error('Passwords do not match.');
        await resetPassword(resetToken, form.password);
        setMessage('Password updated successfully.');
        window.history.replaceState({}, document.title, window.location.pathname);
        onRecoveryComplete?.();
      } else {
        const user = await loginUser({
          email: form.email.trim(),
          password: form.password,
        });
        onAuthenticated?.(user);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const recovery = mode === 'recovery';
  const register = mode === 'register';
  const forgot = mode === 'forgot';

  return (
    <main className="auth-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,650&family=IBM+Plex+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        .auth-page { min-height: 100vh; display: grid; place-items: center; padding: 24px; color: #2c261c; font-family: 'IBM Plex Sans', sans-serif; background: radial-gradient(circle at 15% 10%, #d4ead8 0, transparent 30%), radial-gradient(circle at 88% 82%, #f3d8bd 0, transparent 28%), #e9e2cf; }
        .auth-shell { width: min(950px, 100%); min-height: 590px; display: grid; grid-template-columns: .95fr 1.05fr; overflow: hidden; border: 1px solid #cdbd9e; border-radius: 28px; background: #fbf6e9; box-shadow: 0 30px 80px rgba(38,32,21,.22); }
        .auth-story { position: relative; display: flex; flex-direction: column; justify-content: space-between; padding: 48px; overflow: hidden; color: #fff8e7; background: linear-gradient(145deg,#102f29,#2f6b45 72%,#4c8c65); }
        .auth-story:after { content: '₹'; position: absolute; right: -18px; bottom: -86px; font: 650 290px 'Fraunces'; color: rgba(255,255,255,.06); }
        .auth-brand { position: relative; z-index: 1; display: flex; align-items: center; gap: 13px; }
        .auth-logo { width: 60px; height: 60px; filter: drop-shadow(0 8px 16px rgba(0,0,0,.22)); }
        .auth-logo svg { width: 100%; height: 100%; }
        .auth-brand strong { display: block; font: 650 1.55rem 'Fraunces', serif; }
        .auth-brand span { color: #cce2d2; font-size: .78rem; }
        .auth-copy { position: relative; z-index: 1; }
        .auth-copy h1 { max-width: 360px; margin: 0 0 15px; font: 600 clamp(2rem,4vw,3rem)/1.05 'Fraunces',serif; letter-spacing: -.03em; }
        .auth-copy p { max-width: 350px; margin: 0; color: #d9eadd; line-height: 1.6; }
        .auth-points { position: relative; z-index: 1; display: flex; gap: 8px; flex-wrap: wrap; }
        .auth-points span { padding: 7px 10px; border: 1px solid rgba(255,255,255,.2); border-radius: 999px; background: rgba(255,255,255,.08); font-size: .72rem; }
        .auth-form-side { display: grid; align-items: center; padding: 48px 55px; }
        .auth-form { width: 100%; max-width: 380px; margin: auto; }
        .auth-form h2 { margin: 0 0 7px; color: #241f16; font: 600 1.75rem 'Fraunces',serif; }
        .auth-subtitle { margin: 0 0 25px; color: #6b5f45; font-size: .86rem; line-height: 1.5; }
        .auth-field { display: grid; gap: 7px; margin-bottom: 15px; }
        .auth-field label { color: #514830; font-size: .76rem; font-weight: 600; }
        .auth-field input { width: 100%; height: 46px; padding: 0 13px; border: 1px solid #d8c9ad; border-radius: 11px; outline: none; background: #fffdf6; color: #241f16; font: inherit; }
        .auth-field input:focus { border-color: #2f6b45; box-shadow: 0 0 0 3px rgba(47,107,69,.12); }
        .auth-submit { width: 100%; height: 47px; margin-top: 5px; border: 0; border-radius: 11px; cursor: pointer; color: #fff9e9; background: linear-gradient(135deg,#173f35,#367b53); font: 600 .9rem 'IBM Plex Sans'; box-shadow: 0 10px 22px rgba(23,63,53,.2); }
        .auth-submit:disabled { cursor: wait; opacity: .68; }
        .auth-links { display: flex; justify-content: space-between; gap: 12px; margin-top: 17px; }
        .auth-link { padding: 0; border: 0; cursor: pointer; background: transparent; color: #2f6b45; font: 600 .76rem 'IBM Plex Sans'; text-decoration: underline; text-underline-offset: 3px; }
        .auth-error,.auth-message { margin: 0 0 14px; padding: 10px 12px; border-radius: 9px; font-size: .78rem; line-height: 1.45; }
        .auth-error { color: #7a2727; background: #f4dcd6; border: 1px solid #e6bcae; }
        .auth-message { color: #235438; background: #e2efd7; border: 1px solid #bcd9a4; }
        @media(max-width:760px){ .auth-page{padding:0}.auth-shell{min-height:100vh;grid-template-columns:1fr;border-radius:0}.auth-story{min-height:240px;padding:28px}.auth-copy h1{font-size:2rem}.auth-copy p,.auth-points{display:none}.auth-form-side{padding:34px 25px}.auth-logo{width:50px;height:50px} }
      `}</style>

      <section className="auth-shell">
        <div className="auth-story">
          <div className="auth-brand"><AuthLogo /><div><strong>Shop Ledger</strong><span>Simple accounts. Clear decisions.</span></div></div>
          <div className="auth-copy"><h1>Your shop&apos;s numbers, always in your hands.</h1><p>Record every sale and expense, understand cash flow, and keep each shop account private.</p></div>
          <div className="auth-points"><span>Private account</span><span>Daily reports</span><span>English + தமிழ்</span></div>
        </div>

        <div className="auth-form-side">
          <form className="auth-form" onSubmit={handleSubmit}>
            <h2>{register ? 'Create your account' : forgot ? 'Reset your password' : recovery ? 'Choose a new password' : 'Welcome back'}</h2>
            <p className="auth-subtitle">{register ? 'Start a separate, secure ledger for your shop.' : forgot ? 'We will email you a secure password reset link.' : recovery ? 'Enter a new password for your Shop Ledger account.' : 'Sign in to open your private shop ledger.'}</p>

            {message && <p className="auth-message">{message}</p>}
            {error && <p className="auth-error">{error}</p>}

            {register && <div className="auth-field"><label htmlFor="auth-name">Shop owner name</label><input id="auth-name" autoComplete="name" value={form.name} onChange={update('name')} required /></div>}
            {!recovery && <div className="auth-field"><label htmlFor="auth-email">Email address</label><input id="auth-email" type="email" autoComplete="email" value={form.email} onChange={update('email')} required /></div>}
            {!forgot && <div className="auth-field"><label htmlFor="auth-password">{recovery ? 'New password' : 'Password'}</label><input id="auth-password" type="password" minLength={8} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={update('password')} required /></div>}
            {(register || recovery) && <div className="auth-field"><label htmlFor="auth-confirm">Confirm password</label><input id="auth-confirm" type="password" minLength={8} autoComplete="new-password" value={form.confirmPassword} onChange={update('confirmPassword')} required /></div>}

            <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : forgot ? 'Send reset link' : recovery ? 'Update password' : 'Sign in'}</button>

            {!recovery && <div className="auth-links">
              {mode === 'login' ? <><button type="button" className="auth-link" onClick={() => switchMode('register')}>Create account</button><button type="button" className="auth-link" onClick={() => switchMode('forgot')}>Forgot password?</button></> : <button type="button" className="auth-link" onClick={() => switchMode('login')}>← Back to sign in</button>}
            </div>}
          </form>
        </div>
      </section>
    </main>
  );
}
