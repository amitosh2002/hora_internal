import { cloneElement, useId } from "react";

/** Label, control and hint, tied together for screen readers. Expects one form control. */
export default function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div className="ff-field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && <span id={`${id}-hint`} className="ff-field__hint">{hint}</span>}
    </div>
  );
}
