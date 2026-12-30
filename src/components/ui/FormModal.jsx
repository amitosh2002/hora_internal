import { useId, useState } from "react";
import Modal from "./Modal";
import { errorMessage } from "../../services/client";

/**
 * A form in a dialog. It stays open with the server's message when saving
 * fails, so nothing typed is lost, and cannot be closed while saving: that
 * would look like cancelling a change that still goes through.
 */
export default function FormModal({ title, submitLabel, onSubmit, onClose, children }) {
  const formId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (err) {
      setError(errorMessage(err, "That could not be saved."));
      setBusy(false);
    }
  };

  const close = () => { if (!busy) onClose(); };

  return (
    <Modal
      title={title}
      onClose={close}
      closeOnOverlay={false}
      footer={
        <>
          <button type="button" className="ff-btn ff-btn--ghost" onClick={close} disabled={busy}>Cancel</button>
          <button type="submit" form={formId} className="ff-btn ff-btn--primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        </>
      }
    >
      <form id={formId} className="ff-form" onSubmit={submit}>
        {children}
        {error && <p className="ff-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}
