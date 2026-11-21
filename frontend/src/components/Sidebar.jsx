import { Activity, FileUp, KeyRound, LayoutDashboard, LogOut, Shield, Users, UserRound, UserCog } from 'lucide-react'

export default function Sidebar({ active, user, onNavigate, onLogout }) {
  const links = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'People records', icon: UserRound },
    ...(user.role !== 'user' ? [{ label: 'Import CSV', icon: FileUp }] : []),
    ...(user.role === 'super_admin' ? [{ label: 'User access', icon: Users }, { label: 'Employee details', icon: UserCog }, { label: 'Audit history', icon: Activity }] : []),
    { label: 'Change password', icon: KeyRound },
  ]
  return <aside className="sidebar">
    <a className="brand" href="#overview" onClick={() => onNavigate('Overview')}>
      <span className="brand-mark"><Shield size={18} /></span><span>People<span className="brand-light">.secure</span></span>
    </a>
    <div className="workspace-label">WORKSPACE</div>
    <nav aria-label="Main navigation">
      {links.map(({ label, icon: Icon }) => <button key={label} className={`nav-link ${active === label ? 'active' : ''}`} onClick={() => onNavigate(label)}>
        <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Audit history' && <span className="nav-lock">Admin</span>}
      </button>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="secure-note"><span className="status-dot" />Your workspace is secure</div>
      <button className="profile-row" onClick={onLogout}><span className="avatar">{user.username.slice(0, 2).toUpperCase()}</span><span className="profile-copy"><b>{user.username}</b><small>{user.role.replace('_', ' ')}</small></span><LogOut size={16} /></button>
    </div>
  </aside>
}
