import { useState } from 'react'
import { X } from 'lucide-react'

export default function UserDialog({ onClose, onSave }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('user')
  const [error, setError] = useState('')

  const submit = async event => {
    event.preventDefault()
    const cleanName = username.trim()
    if (!/^[A-Za-z0-9_-]{1,50}$/.test(cleanName)) {
      setError('Login ID can contain letters, numbers, underscores, and hyphens (up to 50 characters).')
      return
    }
    if (password.length < 5) {
      setError('Temporary password must be at least 5 characters.')
      return
    }
    setError('')
    try { await onSave({ username: cleanName, password, role }) } catch (err) { setError(err.message) }
  }

  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="user-dialog-title">
      <div className="dialog-heading"><div><span className="eyebrow">USER ACCESS</span><h2 id="user-dialog-title">Create account</h2><p>Add a login ID and select its access level.</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
      <form onSubmit={submit} className="person-form">
        <label>Login ID<input autoComplete="off" value={username} onChange={event => setUsername(event.target.value)} placeholder="e.g. alex.manager" maxLength="50" required /></label>
        <label>Temporary password<input type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} minLength="5" placeholder="At least 5 characters" required /></label>
        <label>Role<select value={role} onChange={event => setRole(event.target.value)}><option value="user">Normal User — view and search records</option><option value="manager">Data Manager — add and edit records</option><option value="super_admin">Super Admin — full administration access</option></select></label>
        <div className="sensitive-note">The password is sent to the backend for hashing and is never stored in the frontend. The new user must change it at first sign-in.</div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="dialog-footer"><button type="button" className="button subtle" onClick={onClose}>Cancel</button><button className="button primary" type="submit">Create account</button></div>
      </form>
    </section>
  </div>
}
