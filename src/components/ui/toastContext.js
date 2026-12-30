import { createContext, useContext } from "react";

export const ToastContext = createContext(() => {});

/** @returns {(message: string, type?: "success"|"error") => void} */
export const useToast = () => useContext(ToastContext);
