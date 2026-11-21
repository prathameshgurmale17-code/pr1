import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

const blank = { name: '', dob: '', gender: 'Female', epic: '' }

export default function PersonDialog({ person, onClose, onSave }) {
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { setForm(person ? { ...person } : blank); setError(''); setBusy(false) }, [person])
  if (person === undefined) return null
  const update = e => setForm({ ...form, [e.target.name]: e.target.value })
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('')
    try { await onSave(person ? { ...form, id: person.id } : { ...form }) }
    catch (err) { setError(err?.message || 'Could not save this record.') }
    finally { setBusy(false) }
  }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div className="dialog-heading"><div><span className="eyebrow">PEOPLE DIRECTORY</span><h2 id="dialog-title">{person ? 'Edit person' : 'Add a person'}</h2><p>Enter the details for this record.</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
      <form onSubmit={submit} className="person-form">
        <label>Full name<input name="name" value={form.name} onChange={update} placeholder="e.g. Aanya Sharma" required maxLength="100" /></label>
        <div className="form-row"><label>Date of birth<input name="dob" type="date" value={form.dob} onChange={update} required /></label><label>Gender<select name="gender" value={form.gender} onChange={update}><option>Female</option><option>Male</option><option>Other</option></select></label></div>
        <label>EPIC / reference number<input name="epic" value={form.epic} onChange={update} placeholder="e.g. ABC1234567" required maxLength="30" /></label>
        <div className="sensitive-note">This identifier is sensitive. Only enter values you are authorized to manage.</div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="dialog-footer"><button type="button" className="button subtle" onClick={onClose}>Cancel</button><button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : person ? 'Save changes' : 'Create record'}</button></div>
      </form>
    </section>
  </div>
}
