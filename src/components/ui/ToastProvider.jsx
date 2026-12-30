import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { ToastContext } from "./toastContext";

const VISIBLE_MS = { success: 3000, error: 6000 };

export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, type = "success") => setToast({ message, type }), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS[toast.type]);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className={`ff-toast ff-toast--${toast.type}`} role={toast.type === "error" ? "alert" : "status"}>
          {toast.type === "success" ? <Check size={13} /> : <AlertTriangle size={13} />}
          {toast.message}
        </div>
      )}
    </ToastContext.Provider>
  );
}
