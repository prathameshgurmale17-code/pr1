import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'

export default function ForgotPassword({ onRequest, onBack }) {
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const submit = async event => {
    event.preventDefault(); setError(''); setMessage('')
    try { const result = await onRequest(username); setMessage(result.message) } catch (err) { setError(err.message) }
  }
  return <main className="auth-page"><section className="auth-card"><button className="back-link" onClick={onBack}><ArrowLeft size={15} /> Back to sign in</button><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Forgot password?</h1><p className="muted">Enter your login ID to record a reset request. A Super Admin can issue a temporary password.</p>
    <form className="auth-form" onSubmit={submit}><label>Login ID<input value={username} onChange={event => setUsername(event.target.value)} required /></label><button className="button primary">Submit request</button>{message && <div className="flash success">{message}</div>}{error && <div className="form-error">{error}</div>}</form>
  </section></main>
}
