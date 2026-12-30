import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useToast } from "./toastContext";

export default function CopyButton({ value, label = "Copy" }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast("Copying was blocked by the browser. Select the text and copy it.", "error");
    }
  };

  return (
    <button type="button" className={`ff-action-btn ${copied ? "ff-action-btn--copied" : ""}`} onClick={copy}>
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : label}
    </button>
  );
}
