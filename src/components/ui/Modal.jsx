import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export default function Modal({ title, onClose, children, footer, closeOnOverlay = true }) {
  const titleId = useId();
  const body = useRef(null);

  useEffect(() => {
    body.current?.querySelector("input:not(:disabled), select, textarea, button")?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="ff-overlay" onMouseDown={(e) => closeOnOverlay && e.target === e.currentTarget && onClose()}>
      <div className="ff-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="ff-modal__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="ff-modal__close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="ff-modal__body" ref={body}>{children}</div>
        {footer && <div className="ff-modal__footer">{footer}</div>}
      </div>
    </div>
  );
}
