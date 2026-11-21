import { useState } from 'react'
import { Plus, ShieldCheck, UserRound, UsersRound } from 'lucide-react'
import { roleLabels } from '../constants/roles.js'

export default function UserAccess({ users, currentUserId, onAdd, onToggle, onReset }) {
  const [filter, setFilter] = useState('all')
  const visibleUsers = users.filter(user => filter === 'all' || (filter === 'active' ? user.active : !user.active))
  return <>
    <section className="welcome-row"><div><div className="eyebrow">ADMINISTRATION</div><h1>User access</h1><p>Manage account roles and access to the people directory.</p></div><button className="button primary" onClick={onAdd}><Plus size={16} /> Create user</button></section>
    <section className="stats-grid user-stats"><article className="stat-card"><div className="stat-icon blue"><UsersRound size={18} /></div><span className="stat-label">Total accounts</span><strong>{users.length}</strong><small>Accounts in this workspace</small></article><article className="stat-card"><div className="stat-icon green"><ShieldCheck size={18} /></div><span className="stat-label">Active accounts</span><strong>{users.filter(user => user.active).length}</strong><small>Currently enabled</small></article><article className="stat-card"><div className="stat-icon violet"><UserRound size={18} /></div><span className="stat-label">Password changes required</span><strong>{users.filter(user => user.must_change_password).length}</strong><small>Temporary credentials in use</small></article></section>
    <section className="directory-card"><div className="directory-heading"><div><div className="title-line"><h2>Accounts</h2><span className="count-pill">{visibleUsers.length} users</span></div><p>Each account should belong to one person.</p></div><div className="directory-tools"><label className="select-wrap"><span>Show</span><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All accounts</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label><button className="button primary" onClick={onAdd}><Plus size={15} /> Create user</button></div></div>
      <div className="table-scroll"><table className="people-table user-table"><thead><tr><th>Account</th><th>Role</th><th>Status</th><th>Created</th><th /></tr></thead><tbody>
        {visibleUsers.map(user => <tr key={user.id}><td><div className="person-cell"><span className="person-avatar color-2">{user.username.slice(0, 2).toUpperCase()}</span><span><b>{user.username}</b><small>{user.must_change_password ? 'Password change required' : 'Account'}</small></span></div></td><td>{roleLabels[user.role]}</td><td><span className={`account-status ${user.active ? 'enabled' : 'disabled'}`}><i />{user.active ? 'Active' : 'Inactive'}</span></td><td>{user.created_at}</td><td><button className="text-button" onClick={() => onToggle(user.id)}>{user.active ? 'Deactivate' : 'Activate'}</button>{user.id !== currentUserId && <button className="text-button" onClick={() => onReset(user)}>Reset password</button>}</td></tr>)}
        {visibleUsers.length === 0 && <tr><td colSpan="5" className="empty-state">No accounts in this view.</td></tr>}
      </tbody></table></div>
      <div className="table-footer"><span>Showing <b>{visibleUsers.length}</b> of <b>{users.length}</b> accounts</span><span className="privacy-copy"><span className="status-dot" /> Passwords are never displayed</span></div>
    </section>
  </>
}
