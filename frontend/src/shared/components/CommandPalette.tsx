import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { UserRole } from "../../modules/auth/authApi";
import { useLocale, type Locale } from "../i18n/LocaleContext";
import { applyTheme } from "./ThemeToggle";

export type CommandGroup = string;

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
  locale?: Locale;
}

export function buildCommandItems({
  role,
  onNavigate,
  onLogout,
  locale = "vi",
}: BuildCommandItemsParams): CommandItem[] {
  const isEn = locale === "en";
  const gNav = isEn ? "Navigation" : "Điều hướng";
  const gEx = isEn ? "Exercises (Atlas)" : "Bài tập (Atlas)";
  const gTheme = isEn ? "Appearance" : "Giao diện";
  const gAccount = isEn ? "Account" : "Tài khoản";

  const items: CommandItem[] = [
    {
      id: "nav-home",
      label: isEn ? "Home" : "Trang chủ",
      keywords: "home landing /",
      group: gNav,
      shortcut: "/",
      action: () => onNavigate("/"),
    },
    {
      id: "nav-atlas",
      label: isEn ? "Exercise Atlas" : "Kho bài tập Atlas",
      keywords: "atlas bai tap exercises equipment /atlas",
      group: gNav,
      shortcut: "/atlas",
      action: () => onNavigate("/atlas"),
    },
  ];

  if (role === "MEMBER") {
    items.push(
      {
        id: "nav-member-logs",
        label: isEn ? "Workout Logs" : "Nhật ký tập luyện",
        keywords: "nhat ky tap workout logs 1rm /app/logs",
        group: gNav,
        shortcut: "/app/logs",
        action: () => onNavigate("/app/logs"),
      },
      {
        id: "nav-member-progress",
        label: isEn ? "1RM Progress & Readiness" : "Tiến độ 1RM & Phục hồi",
        keywords: "tien do progress 1rm readiness /app/progress",
        group: gNav,
        shortcut: "/app/progress",
        action: () => onNavigate("/app/progress"),
      },
      {
        id: "nav-member-alerts",
        label: isEn ? "Training Alerts" : "Cảnh báo tập luyện",
        keywords: "canh bao alerts /app/alerts",
        group: gNav,
        shortcut: "/app/alerts",
        action: () => onNavigate("/app/alerts"),
      },
      {
        id: "nav-member-community",
        label: isEn ? "Community" : "Cộng đồng",
        keywords: "cong dong community /app/community",
        group: gNav,
        shortcut: "/app/community",
        action: () => onNavigate("/app/community"),
      },
      {
        id: "nav-member-profile",
        label: isEn ? "My Profile" : "Hồ sơ & Trung tâm",
        keywords: "ho so ca nhan profile /member/profile",
        group: gNav,
        shortcut: "/member/profile",
        action: () => onNavigate("/member/profile"),
      },
      {
        id: "nav-member-body",
        label: isEn ? "Body Metrics & Recovery" : "Chỉ số cơ thể & Phục hồi",
        keywords: "bmi body readiness /member/body",
        group: gNav,
        shortcut: "/member/body",
        action: () => onNavigate("/member/body"),
      },
      {
        id: "nav-member-posture",
        label: isEn ? "Posture Check" : "Đánh giá tư thế",
        keywords: "tu the posture quet anh /member/posture",
        group: gNav,
        shortcut: "/member/posture",
        action: () => onNavigate("/member/posture"),
      },
      {
        id: "nav-member-video",
        label: isEn ? "Video Analysis" : "Phân tích video",
        keywords: "video squat bench deadlift phan tich /member/video",
        group: gNav,
        shortcut: "/member/video",
        action: () => onNavigate("/member/video"),
      }
    );
  }

  if (role === "TRAINER") {
    items.push(
      {
        id: "nav-pt-dashboard",
        label: isEn ? "Trainer Overview" : "Tổng quan HLV",
        keywords: "pt trainer dashboard /pt/dashboard",
        group: gNav,
        shortcut: "/pt/dashboard",
        action: () => onNavigate("/pt/dashboard"),
      },
      {
        id: "nav-pt-members",
        label: isEn ? "Assigned Members" : "Hội viên phụ trách",
        keywords: "members hoi vien pt /pt/members",
        group: gNav,
        shortcut: "/pt/members",
        action: () => onNavigate("/pt/members"),
      },
      {
        id: "nav-pt-reviews",
        label: isEn ? "Technique Reviews" : "Duyệt kỹ thuật",
        keywords: "reviews duyet ky thuat /pt/reviews",
        group: gNav,
        shortcut: "/pt/reviews",
        action: () => onNavigate("/pt/reviews"),
      },
      {
        id: "nav-pt-labels",
        label: isEn ? "Blind Labeling" : "Gắn nhãn ẩn danh",
        keywords: "labels gan nhan /pt/labels",
        group: gNav,
        shortcut: "/pt/labels",
        action: () => onNavigate("/pt/labels"),
      }
    );
  }

  if (role === "ADMIN") {
    items.push(
      {
        id: "nav-admin-dashboard",
        label: isEn ? "System Overview" : "Tổng quan hệ thống",
        keywords: "admin overview dashboard /admin/dashboard",
        group: gNav,
        shortcut: "/admin/dashboard",
        action: () => onNavigate("/admin/dashboard"),
      },
      {
        id: "nav-admin-users",
        label: isEn ? "User Management" : "Quản lý tài khoản",
        keywords: "admin users tai khoan /admin/users",
        group: gNav,
        shortcut: "/admin/users",
        action: () => onNavigate("/admin/users"),
      },
      {
        id: "nav-admin-assignments",
        label: isEn ? "PT Assignments" : "Phân công PT",
        keywords: "assign phan cong pt /admin/assignments",
        group: gNav,
        shortcut: "/admin/assignments",
        action: () => onNavigate("/admin/assignments"),
      },
      {
        id: "nav-admin-kb",
        label: isEn ? "KB Rules CMS" : "Kho kiến thức KB",
        keywords: "kb rules thresholds /admin/kb",
        group: gNav,
        shortcut: "/admin/kb",
        action: () => onNavigate("/admin/kb"),
      }
    );
  }

  items.push(
    {
      id: "ex-squat",
      label: "Squat — Back Squat",
      keywords: "squat dui mong legs",
      group: gEx,
      shortcut: "Big-3",
      action: () => onNavigate("/atlas?tab=EXERCISES"),
    },
    {
      id: "ex-bench",
      label: "Bench Press",
      keywords: "bench press day nguc chest",
      group: gEx,
      shortcut: "Big-3",
      action: () => onNavigate("/atlas?tab=EXERCISES"),
    },
    {
      id: "ex-deadlift",
      label: "Deadlift",
      keywords: "deadlift keo ta lung sau back",
      group: gEx,
      shortcut: "Big-3",
      action: () => onNavigate("/atlas?tab=EXERCISES"),
    },
    {
      id: "theme-dark",
      label: isEn ? "Switch to Dark Mode" : "Chuyển giao diện Tối",
      keywords: "dark mode toi obsidian theme",
      group: gTheme,
      shortcut: isEn ? "Dark" : "Tối",
      action: () => applyTheme("dark"),
    },
    {
      id: "theme-light",
      label: isEn ? "Switch to Light Mode" : "Chuyển giao diện Sáng",
      keywords: "light mode sang studio theme",
      group: gTheme,
      shortcut: isEn ? "Light" : "Sáng",
      action: () => applyTheme("light"),
    },
    {
      id: "account-logout",
      label: isEn ? "Log out" : "Đăng xuất",
      keywords: "logout thoat tai khoan",
      group: gAccount,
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
  const { locale, t } = useLocale();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();
  const titleId = useId();

  const allItems = useMemo(
    () => buildCommandItems({ role, onNavigate, onLogout, locale }),
    [role, onNavigate, onLogout, locale]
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
          {t("Tìm nhanh lệnh và điều hướng GymAI", "Quick search GymAI commands and navigation")}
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
            placeholder={t("Tìm trang, đổi giao diện hoặc đăng xuất…", "Search pages, switch theme, or log out…")}
            aria-label={t("Tìm nhanh lệnh", "Quick command search")}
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
              {t(`Không tìm thấy kết quả phù hợp cho “${query}”.`, `No matching results for “${query}”.`)}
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
          <span>{t("↑↓ di chuyển", "↑↓ navigate")}</span>
          <span>{t("↵ chọn", "↵ select")}</span>
          <span>{t("ESC đóng", "ESC close")}</span>
        </div>
      </div>
    </div>
  );
}
