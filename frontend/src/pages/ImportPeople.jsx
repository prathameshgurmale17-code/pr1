import { useState } from 'react'
import { Download, UploadCloud } from 'lucide-react'
import { peopleService } from '../services/peopleService.js'

export default function ImportPeople({ onImported }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError(''); setResult(null)
    try { const data = await peopleService.importCsv(file); setResult(data); await onImported() } catch (err) { setError(err.message); if (err.details?.row_errors) setResult({ row_errors: err.details.row_errors }) } finally { setBusy(false) }
  }
  return <section className="directory-card form-page"><div className="directory-heading"><div><span className="eyebrow">BULK DATA ENTRY</span><h2>Import people from CSV</h2><p>UTF-8 CSV; columns name, dob, gender, epic; date format DD-MM-YYYY or YYYY-MM-DD.</p></div><button className="button subtle" onClick={() => peopleService.downloadTemplate()}><Download size={15} /> Download template</button></div>
    <form className="upload-form" onSubmit={submit}><label className="drop-zone"><UploadCloud size={26} /><b>{file?.name || 'Choose a CSV file'}</b><small>Maximum file size 1 MB · Maximum 1,000 rows</small><input type="file" accept=".csv,text/csv" onChange={e => setFile(e.target.files?.[0] || null)} required /></label><button className="button primary" disabled={!file || busy}>{busy ? 'Validating and importing…' : 'Upload and import'}</button></form>
    {error && <div className="form-error upload-error">{error}</div>}{result?.message && <div className="flash success upload-error">{result.message} Imported {result.imported} records.</div>}
    {result?.row_errors?.length > 0 && <div className="table-scroll upload-error"><table className="people-table"><thead><tr><th>CSV row</th><th>Issue</th></tr></thead><tbody>{result.row_errors.map((item, index) => <tr key={`${item.row}-${index}`}><td>{item.row}</td><td>{item.error}</td></tr>)}</tbody></table></div>}
  </section>
}
