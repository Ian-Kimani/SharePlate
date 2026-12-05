import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate('/browse');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <p className="eyebrow">Welcome back</p>
        <h1>Good food is waiting to be shared.</h1>
        <p>Sign in to manage your surplus listings or find food available in your community.</p>
      </div>
      <form className="form-panel" onSubmit={submit}>
        <h2>Sign in</h2>
        <label>
          Email
          <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="form-footnote">New to SharePlate? <Link to="/register">Create an account</Link></p>
      </form>
    </section>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'DONOR' | 'RECIPIENT'>('RECIPIENT');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(name, email, password, role);
      navigate(role === 'DONOR' ? '/donor' : '/browse');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create your account. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <p className="eyebrow">Join the community</p>
        <h1>Make surplus food count.</h1>
        <p>Create an account to share food or discover available surplus from nearby donors.</p>
      </div>
      <form className="form-panel" onSubmit={submit}>
        <h2>Create account</h2>
        <label>
          Your name
          <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label>
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} maxLength={72} autoComplete="new-password" />
          <span className="field-hint">Use at least 10 characters.</span>
        </label>
        <label>
          I want to
          <select value={role} onChange={(event) => setRole(event.target.value as 'DONOR' | 'RECIPIENT')}>
            <option value="RECIPIENT">Find and reserve food</option>
            <option value="DONOR">Share surplus food</option>
          </select>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="form-footnote">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </section>
  );
}
