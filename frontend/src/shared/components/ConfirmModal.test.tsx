import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmModal } from "./ConfirmModal";
import { resolveInitialTheme, ThemeToggle } from "./ThemeToggle";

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
  it("defaults to light editorial cream mode and renders segmented Tối / Sáng controls", () => {
    expect(resolveInitialTheme()).toBe("light");
    const html = renderToStaticMarkup(<ThemeToggle />);
    expect(html).toContain('role="group"');
    expect(html).toContain("Tối");
    expect(html).toContain("Sáng");
    expect(html).toContain('aria-pressed="true"');
  });
});
