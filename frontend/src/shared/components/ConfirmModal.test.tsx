import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmModal } from "./ConfirmModal";
import { applyTheme, resolveInitialTheme, ThemeToggle } from "./ThemeToggle";

describe("ConfirmModal", () => {
  it("renders nothing when closed", () => {
    const html = renderToStaticMarkup(
      <ConfirmModal
        open={false}
        title="Xác nhận khóa tài khoản"
        description="Bạn có chắc chắn?"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(html).toBe("");
  });

  it("renders accessible dialog with Vietnamese copy and danger variant when open", () => {
    const html = renderToStaticMarkup(
      <ConfirmModal
        open={true}
        title="Xác nhận khóa tài khoản"
        description="Người dùng sẽ không thể đăng nhập."
        confirmLabel="Khóa tài khoản"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Xác nhận khóa tài khoản");
    expect(html).toContain("Người dùng sẽ không thể đăng nhập.");
    expect(html).toContain("Khóa tài khoản");
    expect(html).toContain("gymai-btn--danger");
  });
});

describe("ThemeToggle", () => {
  it("defaults to light mode (Carbon & Volt Warm Bone), toggles light/dark via applyTheme, and renders an accessible icon button", () => {
    expect(resolveInitialTheme()).toBe("light");
    const html = renderToStaticMarkup(<ThemeToggle />);
    expect(html).toContain("gymai-theme-icon-btn");
    expect(html).toContain("Chuyển sang giao diện tối");
    expect(html).toContain("<svg");

    if (typeof document !== "undefined") {
      applyTheme("dark");
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(resolveInitialTheme()).toBe("dark");
      applyTheme("light");
      expect(document.documentElement.dataset.theme).toBe("light");
      expect(resolveInitialTheme()).toBe("light");
    }
  });
});
