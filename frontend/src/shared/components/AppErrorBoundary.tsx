import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  isChunkError: boolean;
}

const RELOAD_KEY = "gymai_chunk_reloaded_at";
const RELOAD_COOLDOWN_MS = 30_000;

function isChunkLoadFailure(error: Error): boolean {
  const msg = `${error.name ?? ""} ${error.message ?? ""}`;
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk")
  );
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, isChunkError: false };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      isChunkError: isChunkLoadFailure(error),
    };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    if (!isChunkLoadFailure(error) || typeof window === "undefined") {
      return;
    }
    try {
      const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? "0");
      const now = Date.now();
      if (!last || now - last > RELOAD_COOLDOWN_MS) {
        window.sessionStorage.setItem(RELOAD_KEY, String(now));
        window.location.reload();
      }
    } catch {
      // ignore storage errors
    }
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isEn =
      typeof window !== "undefined" &&
      (window.localStorage?.getItem("gymai.lang") === "en" ||
        window.localStorage?.getItem("gymai_lang") === "en");

    return (
      <div
        role="alert"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          background: "var(--bg-canvas)",
          color: "var(--text-primary)",
        }}
      >
        <div
          className="gymai-card"
          style={{
            maxWidth: 440,
            width: "100%",
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
            {this.state.isChunkError
              ? isEn
                ? "New app version available"
                : "Ứng dụng vừa được cập nhật"
              : isEn
                ? "Something went wrong"
                : "Đã xảy ra sự cố hiển thị"}
          </h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "var(--text-secondary)" }}>
            {this.state.isChunkError
              ? isEn
                ? "Please reload the page to load the latest interface bundle."
                : "Vui lòng tải lại trang để đồng bộ phiên bản giao diện mới nhất."
              : isEn
                ? "An unexpected UI error occurred. Reloading usually resolves it."
                : "Giao diện gặp lỗi ngoài dự kiến. Tải lại trang để tiếp tục."}
          </p>
          <div>
            <button
              type="button"
              className="gymai-btn gymai-btn--primary"
              onClick={() => window.location.reload()}
            >
              {isEn ? "Reload page" : "Tải lại trang"}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
