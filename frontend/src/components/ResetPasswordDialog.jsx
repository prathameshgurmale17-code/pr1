import { useState } from 'react'
import { X } from 'lucide-react'

export default function ResetPasswordDialog({ user, onClose, onSave }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('')
    try { await onSave(user.id, password); onClose() } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  if (!user) return null
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title"><div className="dialog-heading"><div><span className="eyebrow">USER ACCESS</span><h2 id="reset-title">Reset password</h2><p>Set a temporary password for {user.username}. They must change it at next sign-in.</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div><form className="person-form" onSubmit={submit}><label>Temporary password<input type="password" minLength="5" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required /></label><div className="sensitive-note">The temporary password is sent only to the API to be hashed. Share it with the user through a trusted channel; it is never saved in the frontend.</div>{error && <div className="form-error">{error}</div>}<div className="dialog-footer"><button type="button" className="button subtle" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Resetting…' : 'Set temporary password'}</button></div></form></section></div>
}
