import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'

export default function Login({ onLogin, onForgot }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('')
    try { await onLogin({ username, password }) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <main className="auth-page"><section className="auth-card"><div className="auth-brand"><span className="brand-mark"><ShieldCheck size={19} /></span><span>People<span className="brand-light">.secure</span></span></div><span className="eyebrow">SECURE WORKSPACE</span><h1>Welcome back</h1><p className="muted">Sign in with your individual account.</p>
    <form onSubmit={submit} className="auth-form"><label>Login ID<input autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} required /></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></label><button className="button primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>{error && <div className="form-error" role="alert">{error}</div>}<button type="button" className="forgot-link" onClick={onForgot}>Forgot password?</button></form>
  </section></main>
}
