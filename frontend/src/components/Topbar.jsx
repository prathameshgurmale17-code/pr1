import { Bell, Plus, Search } from 'lucide-react'

export default function Topbar({ title, query, onQueryChange, onAdd, canAdd }) {
  return <header className="topbar">
    <div className="mobile-brand">People<span>.secure</span></div>
    <div className="breadcrumb">Workspace <span>/</span> <b>{title}</b></div>
    <div className="top-actions">
      <label className="global-search"><Search size={16} /><input value={query} onChange={e => onQueryChange(e.target.value)} placeholder="Search people..." aria-label="Search people" /><kbd>⌘ K</kbd></label>
      <button className="icon-button" aria-label="Notifications"><Bell size={18} /><i /></button>
      {canAdd && <button className="button primary top-add" onClick={onAdd}><Plus size={16} /> Add person</button>}
    </div>
  </header>
}
