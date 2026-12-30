export default function PageHeader({ title, subtitle, eyebrow, action }) {
  return (
    <header className="ff-header">
      <div>
        {eyebrow && <div className="ff-header__eyebrow">{eyebrow}</div>}
        <h1 className="ff-header__title">{title}</h1>
        <p className="ff-header__sub">{subtitle}</p>
      </div>
      {action}
    </header>
  );
}
