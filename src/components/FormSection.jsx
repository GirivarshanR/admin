export default function FormSection({ title, children, action }) {
  return <section className="card">
    <div className="card-heading"><h2>{title}</h2>{action}</div>
    <div className="section-body">{children}</div>
  </section>
}
