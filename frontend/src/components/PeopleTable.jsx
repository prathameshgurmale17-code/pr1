import { ArrowDownUp, MoreHorizontal } from 'lucide-react'

function displayDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function PeopleTable({ people, onEdit, onDelete }) {
  return <div className="table-scroll"><table className="people-table">
    <thead><tr><th><button className="sort-button">Person <ArrowDownUp size={13} /></button></th><th>Date of birth</th><th>Gender</th><th>EPIC / reference</th><th aria-label="Actions" /></tr></thead>
    <tbody>{people.map(person => <tr key={person.id}>
      <td><div className="person-cell"><span className={`person-avatar color-${person.id % 5}`}>{person.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</span><span><b>{person.name}</b><small>Record #{String(person.id).padStart(4, '0')}</small></span></div></td>
      <td>{displayDate(person.dob)}</td><td><span className="gender-pill">{person.gender}</span></td><td className="epic-cell">{person.epic}</td>
      <td><div className="row-actions">{onEdit && <button className="text-button" onClick={() => onEdit(person)}>Edit</button>}{onDelete && <button className="more-button" onClick={() => onDelete(person.id)} aria-label={`Delete ${person.name}`}><MoreHorizontal size={18} /></button>}</div></td>
    </tr>)}{people.length === 0 && <tr><td className="empty-state" colSpan="5">No records match your search.</td></tr>}</tbody>
  </table></div>
}
