export default function StatCard({ label, value, hint, icon: Icon, tone = 'blue' }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><span className="stat-label">{label}</span><strong>{value}</strong><small>{hint}</small></article>
}
