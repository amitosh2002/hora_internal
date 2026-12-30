export default function Toggle({ on, onChange, label, disabled = false }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      className={`ff-toggle ${on ? "ff-toggle--on" : ""}`} onClick={() => onChange(!on)}>
      <span className="ff-toggle__thumb" />
    </button>
  );
}
