import { useState } from "react";
import { Check, X } from "lucide-react";

/** A button for something that cannot be undone: asks once more, in place. */
export default function ConfirmButton({ icon: Icon, label, question, onConfirm }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!asking) {
    return (
      <button type="button" className="ff-action-btn ff-action-btn--delete" onClick={() => setAsking(true)}>
        <Icon size={12} /> {label}
      </button>
    );
  }

  const confirm = async () => {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    setAsking(false);
  };

  return (
    <span className="ff-confirm" role="group" aria-label={question}>
      <span>{question}</span>
      <button type="button" className="ff-action-btn ff-action-btn--delete" onClick={confirm} disabled={busy}><Check size={12} /> Yes</button>
      <button type="button" className="ff-action-btn" onClick={() => setAsking(false)} disabled={busy}><X size={12} /> No</button>
    </span>
  );
}
