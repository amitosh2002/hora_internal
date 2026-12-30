import Toggle from "./Toggle";

export default function ToggleField({ label, hint, on, onChange }) {
  return (
    <div className="ff-field">
      <div className="ff-field--row">
        <span className="ff-field__label">{label}</span>
        <Toggle on={on} onChange={onChange} label={label} />
      </div>
      {hint && <span className="ff-field__hint">{hint}</span>}
    </div>
  );
}
