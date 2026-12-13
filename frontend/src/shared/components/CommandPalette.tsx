import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { UserRole } from "../../modules/auth/authApi";
import { applyTheme } from "./ThemeToggle";

export type CommandGroup = "Điều hướng" | "Giao diện" | "Tài khoản";

export interface CommandItem {
  id: string;
  label: string;
  keywords?: string;
  group: CommandGroup;
  shortcut?: string;
  action: () => void;
}

export function normalizeViSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function filterCommandItems<T extends { label: string; keywords?: string; group: string }>(
  items: T[],
  query: string
): T[] {
  const normalizedQuery = normalizeViSearch(query);
  if (!normalizedQuery) {
    return items;
  }
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const haystack = normalizeViSearch(`${item.label} ${item.keywords ?? ""} ${item.group}`);
    return tokens.every((token) => haystack.includes(token));
  });
}

export interface BuildCommandItemsParams {
  role: UserRole;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function buildCommandItems({
  role,
  onNavigate,
  onLogout,
}: BuildCommandItemsParams): CommandItem[] {
  const items: CommandItem[] = [
    {
      id: "nav-home",
      label: "Trang chủ",
      keywords: "home landing /",
      group: "Điều hướng",
      shortcut: "/",
      action: () => onNavigate("/"),
    },
  ];

  if (role === "MEMBER") {
    items.push(
      {
        id: "nav-member-profile",
        label: "Hồ sơ & Trung tâm",
        keywords: "ho so ca nhan profile /member/profile",
        group: "Điều hướng",
        shortcut: "/member/profile",
        action: () => onNavigate("/member/profile"),
      },
      {
        id: "nav-member-posture",
        label: "Đánh giá tư thế",
        keywords: "tu the posture quet anh /member/posture",
        group: "Điều hướng",
        shortcut: "/member/posture",
        action: () => onNavigate("/member/posture"),
      },
      {
        id: "nav-member-video",
        label: "Phân tích video",
        keywords: "video squat bench deadlift phan tich /member/video",
        group: "Điều hướng",
        shortcut: "/member/video",
        action: () => onNavigate("/member/video"),
      }
    );
  }

  if (role === "ADMIN") {
    items.push({
      id: "nav-admin-users",
      label: "Quản lý tài khoản",
      keywords: "admin users tai khoan /admin/users",
      group: "Điều hướng",
      shortcut: "/admin/users",
      action: () => onNavigate("/admin/users"),
    });
  }

  items.push(
    {
      id: "theme-dark",
      label: "Chuyển giao diện Tối",
      keywords: "dark mode toi obsidian theme",
      group: "Giao diện",
      shortcut: "Tối",
      action: () => applyTheme("dark"),
    },
    {
      id: "theme-light",
      label: "Chuyển giao diện Sáng",
      keywords: "light mode sang studio theme",
      group: "Giao diện",
      shortcut: "Sáng",
      action: () => applyTheme("light"),
    },
    {
      id: "account-logout",
      label: "Đăng xuất",
      keywords: "logout thoat tai khoan",
      group: "Tài khoản",
      action: onLogout,
    }
  );

  return items;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: UserRole;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  role,
  onNavigate,
  onLogout,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();
  const titleId = useId();

  const allItems = useMemo(
    () => buildCommandItems({ role, onNavigate, onLogout }),
    [role, onNavigate, onLogout]
  );

  const filteredItems = useMemo(
    () => filterCommandItems(allItems, query),
    [allItems, query]
  );

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
        return;
      }
      if (open && event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) {
    return null;
  }

  const executeItem = (item: CommandItem) => {
    onOpenChange(false);
    item.action();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      const chosen = filteredItems[activeIndex];
      if (chosen) {
        executeItem(chosen);
      }
    }
  };

  return (
    <div
      className="gymai-cmdk-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onOpenChange(false);
        }
      }}
    >
      <div
        className="gymai-cmdk"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <span id={titleId} className="sr-only">
          Tìm nhanh lệnh và điều hướng GymAI
        </span>

        <div className="gymai-cmdk__input-wrap">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="gymai-cmdk__icon"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="gymai-cmdk__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Tìm trang, đổi giao diện hoặc đăng xuất…"
            aria-label="Tìm nhanh lệnh"
            aria-controls={listboxId}
            aria-activedescendant={
              filteredItems[activeIndex] ? `cmdk-opt-${filteredItems[activeIndex].id}` : undefined
            }
          />
          <kbd className="gymai-cmdk__kbd">ESC</kbd>
        </div>

        <div id={listboxId} role="listbox" className="gymai-cmdk__list">
          {filteredItems.length === 0 ? (
            <div className="gymai-cmdk__empty">
              Không tìm thấy kết quả phù hợp cho “{query}”.
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const isSelected = index === activeIndex;
              const prevGroup = index > 0 ? filteredItems[index - 1].group : null;
              const showGroup = item.group !== prevGroup;
              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="gymai-cmdk__group" aria-hidden="true">
                      {item.group}
                    </div>
                  )}
                  <button
                    id={`cmdk-opt-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`gymai-cmdk__item ${isSelected ? "gymai-cmdk__item--active" : ""}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => executeItem(item)}
                  >
                    <span className="gymai-cmdk__item-label">{item.label}</span>
                    {item.shortcut && (
                      <span className="gymai-cmdk__item-meta tabular-nums">{item.shortcut}</span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="gymai-cmdk__footer" aria-hidden="true">
          <span>↑↓ di chuyển</span>
          <span>↵ chọn</span>
          <span>ESC đóng</span>
        </div>
      </div>
    </div>
  );
}
