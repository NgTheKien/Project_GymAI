import { AdminAuditFilterCard } from "./AdminAuditFilterCard";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { ConfirmModal } from "../../shared/components/ConfirmModal";
import { StatusChip } from "../../shared/components/StatusChip";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import type { AccountStatus, UserRole } from "../auth/authApi";
import { adminApi, type AdminUserItem } from "./adminApi";

type AdminUsersTab = "USERS" | "AUDIT";

const ROLE_LABEL: Record<UserRole, string> = {
  MEMBER: "Hội viên",
  TRAINER: "Huấn luyện viên",
  ADMIN: "Quản trị viên",
};

export function AdminUsersPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<AdminUsersTab>("USERS");
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [pendingToggleUser, setPendingToggleUser] = useState<AdminUserItem | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>("");
  const [assigning, setAssigning] = useState(false);

  const [toastCode, setToastCode] = useState<MessageCode | undefined>();
  const [toastMessage, setToastMessage] = useState<string | undefined>();
  const [toastVariant, setToastVariant] = useState<"success" | "error">("success");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listUsers();
      setUsers(res.data ?? []);
    } catch (err) {
      setToastVariant("error");
      setToastCode(undefined);
      setToastMessage(
        err instanceof ApiError
          ? err.message
          : "Không thể tải danh sách tài khoản."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  const members = useMemo(
    () => users.filter((u) => u.role === "MEMBER"),
    [users]
  );
  const trainers = useMemo(
    () => users.filter((u) => u.role === "TRAINER" && u.status === "ACTIVE"),
    [users]
  );

  const handleToggleStatus = async (user: AdminUserItem) => {
    const nextStatus: AccountStatus =
      user.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    setBusyUserId(user.id);
    setToastCode(undefined);
    setToastMessage(undefined);
    try {
      const res = await adminApi.updateUserStatus(user.id, nextStatus);
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, status: res.data?.status ?? nextStatus } : item
        )
      );
      setToastVariant("success");
      setToastCode("MSG-01");
    } catch (err) {
      setToastVariant("error");
      setToastMessage(
        err instanceof ApiError
          ? err.message
          : "Không thể cập nhật trạng thái tài khoản."
      );
    } finally {
      setBusyUserId(null);
      setPendingToggleUser(null);
    }
  };

  const handleAssignSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) return;

    setAssigning(true);
    setToastCode(undefined);
    setToastMessage(undefined);
    try {
      const trainerId = selectedTrainerId ? Number(selectedTrainerId) : null;
      await adminApi.assignTrainer({
        memberId: Number(selectedMemberId),
        trainerId,
      });
      await loadUsers();
      setToastVariant("success");
      setToastCode("MSG-01");
    } catch (err) {
      setToastVariant("error");
      setToastMessage(
        err instanceof ApiError
          ? err.message
          : "Không thể lưu phân công huấn luyện viên."
      );
    } finally {
      setAssigning(false);
    }
  };

  return (
    <AppShell
      role="ADMIN"
      title="Quản lý tài khoản & Phân công PT"
      subtitle="Kiểm soát trạng thái hoạt động của tài khoản và gán huấn luyện viên phụ trách cho từng hội viên."
    >
      {(toastCode || toastMessage) && (
        <div style={{ marginBottom: 20 }}>
          <Toast
            code={toastCode}
            message={toastMessage}
            variant={toastVariant}
            onClose={() => {
              setToastCode(undefined);
              setToastMessage(undefined);
            }}
          />
        </div>
      )}

      <div className="gf-workspace">
        <SegmentedTabs
          active={pageTab}
          onChange={setPageTab}
          tabs={[
            {
              key: "USERS",
              label: isEn ? "Accounts & PT Assignments" : "Tài khoản & Phân công PT",
              badge: users.length || undefined,
            },
            {
              key: "AUDIT",
              label: isEn ? "System Audit" : "Nhật ký kiểm toán",
            },
          ]}
        />

        {pageTab === "AUDIT" ? (
          <AdminAuditFilterCard />
        ) : (
        <>
      {/* PT Assignment Form */}
      <section className="gymai-card" style={{ marginBottom: 24 }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 600 }}>
          Phân công huấn luyện viên
        </h2>
        <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--text-muted)" }}>
          Chọn hội viên và huấn luyện viên phụ trách. Để trống huấn luyện viên nếu muốn gỡ phân công.
        </p>

        <form
          onSubmit={handleAssignSubmit}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
            alignItems: "end",
          }}
        >
          <div className="gymai-field">
            <label className="gymai-label" htmlFor="assign-member">
              Hội viên
            </label>
            <select
              id="assign-member"
              className="gymai-select"
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              required
            >
              <option value="">Chọn hội viên...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div className="gymai-field">
            <label className="gymai-label" htmlFor="assign-trainer">
              Huấn luyện viên phụ trách
            </label>
            <select
              id="assign-trainer"
              className="gymai-select"
              value={selectedTrainerId}
              onChange={(e) => setSelectedTrainerId(e.target.value)}
            >
              <option value="">Chưa gán (Tự động duyệt)</option>
              {trainers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} ({t.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Button
              type="submit"
              variant="primary"
              loading={assigning}
              disabled={!selectedMemberId}
            >
              Lưu phân công
            </Button>
          </div>
        </form>
      </section>

      {/* Users Table */}
      <section className="gymai-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
            Danh sách tài khoản ({filteredUsers.length})
          </h2>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <input
              type="search"
              className="gymai-input"
              style={{ width: 240 }}
              placeholder="Tìm theo tên hoặc email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm kiếm tài khoản"
            />
            <select
              className="gymai-select"
              style={{ width: 170 }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
              aria-label="Lọc theo vai trò"
            >
              <option value="">Tất cả vai trò</option>
              <option value="MEMBER">Hội viên</option>
              <option value="TRAINER">Huấn luyện viên</option>
              <option value="ADMIN">Quản trị viên</option>
            </select>
          </div>
        </div>

        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>Họ và tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>PT phụ trách</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                    Đang tải danh sách tài khoản...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                    Không tìm thấy tài khoản phù hợp.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                    <td>{ROLE_LABEL[u.role]}</td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {u.role === "MEMBER"
                        ? u.trainerName ?? "Chưa phân công"
                        : "—"}
                    </td>
                    <td>
                      <StatusChip status={u.status} />
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Button
                        variant={u.status === "ACTIVE" ? "danger" : "secondary"}
                        size="sm"
                        loading={busyUserId === u.id}
                        disabled={u.role === "ADMIN"}
                        onClick={() => setPendingToggleUser(u)}
                      >
                        {u.status === "ACTIVE" ? "Khóa" : "Mở khóa"}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={pendingToggleUser !== null}
        title={
          pendingToggleUser?.status === "ACTIVE"
            ? "Xác nhận khóa tài khoản"
            : "Xác nhận mở khóa tài khoản"
        }
        description={
          pendingToggleUser?.status === "ACTIVE"
            ? `Bạn có chắc muốn khóa tài khoản "${pendingToggleUser.fullName}" (${pendingToggleUser.email})? Người dùng sẽ không thể đăng nhập cho đến khi được mở khóa.`
            : `Bạn có chắc muốn mở khóa tài khoản "${pendingToggleUser?.fullName ?? ""}" (${pendingToggleUser?.email ?? ""}) để tiếp tục sử dụng hệ thống?`
        }
        confirmLabel={pendingToggleUser?.status === "ACTIVE" ? "Khóa tài khoản" : "Mở khóa"}
        cancelLabel="Hủy"
        variant={pendingToggleUser?.status === "ACTIVE" ? "danger" : "primary"}
        loading={pendingToggleUser !== null && busyUserId === pendingToggleUser.id}
        onCancel={() => setPendingToggleUser(null)}
        onConfirm={() => {
          if (pendingToggleUser) {
            void handleToggleStatus(pendingToggleUser);
          }
        }}
      />
        </>
      )}
      </div>
    </AppShell>
  );
}
