import { useEffect } from "react";
import { MESSAGES, type MessageCode } from "../constants/messages";
import { useLocale } from "../i18n/LocaleContext";

export type ToastVariant = "success" | "error" | "warning" | "info";

const CODE_VARIANT: Record<MessageCode, ToastVariant> = {
  "MSG-01": "success",
  "MSG-02": "error",
  "MSG-03": "warning",
  "MSG-04": "error",
  "MSG-05": "error",
  "MSG-06": "success",
  "MSG-07": "success",
  "MSG-08": "error",
  "MSG-09": "error",
  "MSG-10": "success",
};

export interface ToastProps {
  code?: MessageCode;
  message?: string;
  variant?: ToastVariant;
  floating?: boolean;
  autoDismissMs?: number;
  onClose?: () => void;
}

export function resolveToastContent(code?: MessageCode, message?: string): string {
  if (message) return message;
  if (code) return MESSAGES[code];
  return "";
}

export function Toast({
  code,
  message,
  variant,
  floating = false,
  autoDismissMs,
  onClose,
}: ToastProps) {
  const { t } = useLocale();
  const text = resolveToastContent(code, message);
  const dismissDelay = autoDismissMs ?? (floating ? 4500 : 0);

  useEffect(() => {
    if (!text || !onClose || !dismissDelay || dismissDelay <= 0) return;
    const timer = window.setTimeout(onClose, dismissDelay);
    return () => window.clearTimeout(timer);
  }, [text, onClose, dismissDelay]);

  if (!text) return null;

  const resolvedVariant: ToastVariant =
    variant ?? (code ? CODE_VARIANT[code] : "info");

  return (
    <div
      role={resolvedVariant === "error" ? "alert" : "status"}
      aria-live="polite"
      className={[
        "gymai-toast",
        `gymai-toast--${resolvedVariant}`,
        floating ? "gymai-toast--floating" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span>{text}</span>
      {onClose && (
        <button
          type="button"
          className="gymai-toast__close"
          onClick={onClose}
          aria-label={t("Đóng thông báo", "Dismiss notification")}
        >
          ×
        </button>
      )}
    </div>
  );
}
