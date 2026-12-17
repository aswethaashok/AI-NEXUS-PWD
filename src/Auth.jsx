import { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updateProfile, signOut } from 'firebase/auth';
import { auth } from './firebase';
import './Auth.css';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  function changeMode(next) { setMode(next); setError(''); setNotice(''); setPassword(''); setShow(false); }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('If an account exists, check your email for a password reset link.');
      } else if (mode === 'signup') {
        if (!name.trim()) throw new Error('Please enter your name.');
        const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
        try {
          await updateProfile(user, { displayName: name.trim() });
          await sendEmailVerification(user);
          changeMode('login');
          setNotice('Account created. Verify your email before signing in.');
        } finally { await signOut(auth); }
      } else {
        const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!user.emailVerified) {
          await signOut(auth);
          setError('Please verify your email before signing in.');
        } else { setNotice('Signed in successfully.'); }
      }
    } catch (err) {
      const messages = { 'auth/invalid-credential': 'Email or password not accepted. Check your details or use Forgot password.', 'auth/wrong-password': 'Email or password not accepted. Use Forgot password if needed.', 'auth/user-not-found': 'Email or password not accepted.', 'auth/user-disabled': 'This account is disabled.', 'auth/email-already-in-use': 'This email is already registered.', 'auth/weak-password': 'Choose a stronger password.', 'auth/network-request-failed': 'Authentication requires an internet connection.', 'auth/too-many-requests': 'Too many attempts. Please try again later.' };
      setError(messages[err.code] || (err.code ? 'Authentication failed. Please try again.' : err.message));
    } finally { setBusy(false); }
  }
  return (
    <main className="nxa-page">
      <section className="nxa-card">
        <div className="nxa-orb" aria-hidden="true">✦</div>
        <div className="nxa-brand">AI NEXUS</div>
        <p className="nxa-tag">Your intelligence. Your privacy.</p>
        <h1>{mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Welcome back'}</h1>
        <form onSubmit={submit}>
          {mode === 'signup' && <label>Full name<input required value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>}
          <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>
          {mode !== 'reset' && <label>Password<span className="nxa-password"><input type={show ? 'text' : 'password'} required minLength={mode === 'signup' ? 6 : undefined} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /><button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></span></label>}
          {mode === 'login' && <button className="nxa-link nxa-forgot" type="button" disabled={busy} onClick={() => changeMode('reset')}>Forgot password?</button>}
          {error && <p className="nxa-error" role="alert">{error}</p>}
          {notice && <p className="nxa-notice" role="status">{notice}</p>}
          <button className="nxa-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}</button>
        </form>
        <p className="nxa-switch">{mode === 'login' ? 'New to NEXUS? ' : 'Already have an account? '}<button className="nxa-link" disabled={busy} onClick={() => changeMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Sign up' : 'Sign in'}</button></p>
        <p className="nxa-footer">Authentication online · AI processing local</p>
      </section>
    </main>
  );
}
