import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUpRight, CalendarDays, Download, Plus, UsersRound } from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import PeopleTable from '../components/PeopleTable.jsx'

export default function Dashboard({ people, query, canManage, onAdd, onEdit, onDelete }) {
  const [sort, setSort] = useState('name')
  const filtered = useMemo(() => {
    const matches = people.filter(person => `${person.name} ${person.epic}`.toLowerCase().includes(query.toLowerCase()))
    const compare = {
      name: (a, b) => a.name.localeCompare(b.name),
      dob_asc: (a, b) => a.dob.localeCompare(b.dob),
      dob_desc: (a, b) => b.dob.localeCompare(a.dob),
      gender: (a, b) => a.gender.localeCompare(b.gender) || a.name.localeCompare(b.name),
      epic: (a, b) => a.epic.localeCompare(b.epic),
    }[sort]
    return matches.sort(compare)
  }, [people, query, sort])
  const women = people.filter(p => p.gender === 'Female').length
  const exportCsv = () => {
    const escape = value => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = ['name,dob,gender,epic', ...filtered.map(p => [p.name, p.dob, p.gender, p.epic].map(escape).join(','))].join('\r\n')
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = 'people-records.csv'; link.click(); URL.revokeObjectURL(link.href)
  }
  return <>
    <section className="welcome-row"><div><div className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</div><h1>People overview</h1><p>Manage and review your people records in one place.</p></div>{canManage && <button className="button primary" onClick={onAdd}><Plus size={16} /> Add person</button>}</section>
    <section className="stats-grid"><StatCard label="Total records" value={people.length.toLocaleString('en-IN')} hint="Across your directory" icon={UsersRound} /><StatCard label="Female records" value={women.toLocaleString('en-IN')} hint={`${people.length ? Math.round(women / people.length * 100) : 0}% of total records`} icon={UsersRound} tone="violet" /><StatCard label="Recently updated" value="Today" hint="Latest activity in workspace" icon={CalendarDays} tone="green" /></section>
    <section className="directory-card"><div className="directory-heading"><div><div className="title-line"><h2>People directory</h2><span className="count-pill">{filtered.length} records</span></div><p>Search, review, and manage directory records.</p></div><div className="directory-tools"><label className="select-wrap"><span>Sort by</span><select value={sort} onChange={e => setSort(e.target.value)}><option value="name">Name A–Z</option><option value="dob_asc">DOB: oldest first</option><option value="dob_desc">DOB: youngest first</option><option value="gender">Gender</option><option value="epic">EPIC / reference</option></select><ArrowDown size={13} /></label><button className="button subtle export-button" onClick={exportCsv}><Download size={15} /> Export</button>{canManage && <button className="button primary compact-add" onClick={onAdd}><Plus size={15} /> Add person</button>}</div></div>
      <PeopleTable people={filtered} onEdit={onEdit} onDelete={onDelete} />
      <div className="table-footer"><span>Showing <b>{filtered.length ? 1 : 0}–{filtered.length}</b> of <b>{people.length}</b> records</span><span className="privacy-copy"><span className="status-dot" /> Records are private to your workspace</span></div>
    </section>
    <div className="dashboard-footnote"><ArrowUpRight size={14} /> Changes to records should be reviewed against your organization’s data handling policy.</div>
  </>
}
