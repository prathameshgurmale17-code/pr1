import { useState } from 'react'

export default function PasswordChange({ onSubmit, required = false }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const submit = async event => {
    event.preventDefault(); setError(''); setSuccess('')
    try { const result = await onSubmit({ current_password: current, new_password: next, confirm_password: confirm }); setSuccess(result.message); setCurrent(''); setNext(''); setConfirm('') } catch (err) { setError(err.message) }
  }
  return <section className="directory-card form-page"><div className="directory-heading"><div><span className="eyebrow">ACCOUNT SECURITY</span><h2>{required ? 'Change your temporary password' : 'Change password'}</h2><p>Choose a password of at least 5 characters.</p></div></div><form className="account-form" onSubmit={submit}><label>Current password<input type="password" value={current} onChange={e => setCurrent(e.target.value)} required /></label><label>New password<input type="password" minLength="5" value={next} onChange={e => setNext(e.target.value)} required /></label><label>Confirm new password<input type="password" minLength="5" value={confirm} onChange={e => setConfirm(e.target.value)} required /></label><button className="button primary">Update password</button>{error && <div className="form-error">{error}</div>}{success && <div className="flash success">{success}</div>}</form></section>
}
