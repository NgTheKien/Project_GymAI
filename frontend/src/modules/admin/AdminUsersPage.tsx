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
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import type { AccountStatus, UserRole } from "../auth/authApi";
import { adminApi, type AdminUserItem } from "./adminApi";
import { getEligibleTransferTargets } from "./adminWorkflowHelpers";

type AdminUsersTab = "USERS" | "AUDIT";

const ROLE_LABEL: Record<UserRole, { vi: string; en: string }> = {
  MEMBER: { vi: "Hội viên", en: "Member" },
  TRAINER: { vi: "Huấn luyện viên", en: "Trainer" },
  ADMIN: { vi: "Quản trị viên", en: "Admin" },
};

export function AdminUsersPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<AdminUsersTab>("USERS");
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [usersPage, setUsersPage] = useState(0);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [pendingToggleUser, setPendingToggleUser] = useState<AdminUserItem | null>(null);
  const [blockedLockTrainer, setBlockedLockTrainer] = useState<AdminUserItem | null>(null);
  const [transferTargetId, setTransferTargetId] = useState<string>("");
  const [transferring, setTransferring] = useState(false);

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
          : t("Không thể tải danh sách tài khoản.", "Could not load accounts.")
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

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
  const eligibleTransferTargets = useMemo(
    () =>
      blockedLockTrainer
        ? getEligibleTransferTargets(users, blockedLockTrainer.id)
        : [],
    [users, blockedLockTrainer]
  );

  const openLockOrTransferFlow = (user: AdminUserItem) => {
    if (
      user.status === "ACTIVE" &&
      user.role === "TRAINER" &&
      (user.assignedMemberCount ?? 0) > 0
    ) {
      const targets = getEligibleTransferTargets(users, user.id);
      setTransferTargetId(targets[0] ? String(targets[0].id) : "");
      setBlockedLockTrainer(user);
      return;
    }
    setPendingToggleUser(user);
  };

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
      if (err instanceof ApiError && err.status === 409 && user.role === "TRAINER") {
        const targets = getEligibleTransferTargets(users, user.id);
        setTransferTargetId(targets[0] ? String(targets[0].id) : "");
        setBlockedLockTrainer(user);
        return;
      }
      setToastVariant("error");
      setToastMessage(
        err instanceof ApiError
          ? err.message
          : t("Không thể cập nhật trạng thái tài khoản.", "Could not update account status.")
      );
    } finally {
      setBusyUserId(null);
      setPendingToggleUser(null);
    }
  };

  const handleTransferAndLock = async () => {
    if (!blockedLockTrainer || !transferTargetId) return;
    setTransferring(true);
    setToastCode(undefined);
    setToastMessage(undefined);
    try {
      const res = await adminApi.transferTrainerMembers(blockedLockTrainer.id, {
        targetTrainerId: Number(transferTargetId),
        lockSourceTrainer: true,
      });
      await loadUsers();
      setBlockedLockTrainer(null);
      setToastVariant("success");
      setToastMessage(
        t(
          `Đã chuyển ${res.data?.transferredMemberCount ?? 0} hội viên sang ${res.data?.targetTrainerName ?? "PT mới"} và khóa tài khoản PT.`,
          `Transferred ${res.data?.transferredMemberCount ?? 0} members to ${res.data?.targetTrainerName ?? "target PT"} and locked trainer.`
        )
      );
    } catch (err) {
      setToastVariant("error");
      setToastMessage(
        err instanceof ApiError
          ? err.message
          : t("Không thể chuyển hội viên sang PT khác.", "Could not transfer members to another PT.")
      );
    } finally {
      setTransferring(false);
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
          : t("Không thể lưu phân công huấn luyện viên.", "Could not save trainer assignment.")
      );
    } finally {
      setAssigning(false);
    }
  };

  return (
    <AppShell
      role="ADMIN"
      title={t("Quản lý tài khoản & Phân công PT", "Account Management & PT Assignment")}
      subtitle={t(
        "Kiểm soát trạng thái hoạt động của tài khoản và gán huấn luyện viên phụ trách cho từng hội viên.",
        "Control account activation status and assign Personal Trainers to members."
      )}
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
          {t("Phân công huấn luyện viên", "Assign Personal Trainer")}
        </h2>
        <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--text-muted)" }}>
          {t(
            "Chọn hội viên và huấn luyện viên phụ trách. Để trống huấn luyện viên nếu muốn gỡ phân công.",
            "Select a member and assigned coach. Leave trainer blank to unassign."
          )}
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
              {t("Hội viên", "Member")}
            </label>
            <select
              id="assign-member"
              className="gymai-select"
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              required
            >
              <option value="">{t("Chọn hội viên...", "Select member...")}</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div className="gymai-field">
            <label className="gymai-label" htmlFor="assign-trainer">
              {t("Huấn luyện viên phụ trách", "Assigned Trainer")}
            </label>
            <select
              id="assign-trainer"
              className="gymai-select"
              value={selectedTrainerId}
              onChange={(e) => setSelectedTrainerId(e.target.value)}
            >
              <option value="">{t("Chưa gán (Tự động duyệt)", "Unassigned (Auto-approve)")}</option>
              {trainers.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.fullName} ({tr.assignedMemberCount ?? 0} {t("HV", "members")} · {tr.pendingVideoReviewCount ?? 0} {t("chờ duyệt", "pending")})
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
              {t("Lưu phân công", "Save Assignment")}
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
            {t("Danh sách tài khoản", "Accounts")} ({filteredUsers.length})
          </h2>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <input
              type="search"
              className="gymai-input"
              style={{ width: 240 }}
              placeholder={t("Tìm theo tên hoặc email...", "Search by name or email...")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setUsersPage(0);
              }}
              aria-label={t("Tìm kiếm tài khoản", "Search accounts")}
            />
            <select
              className="gymai-select"
              style={{ width: 170 }}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as UserRole | "");
                setUsersPage(0);
              }}
              aria-label={t("Lọc theo vai trò", "Filter by role")}
            >
              <option value="">{t("Tất cả vai trò", "All roles")}</option>
              <option value="MEMBER">{t("Hội viên", "Member")}</option>
              <option value="TRAINER">{t("Huấn luyện viên", "Trainer")}</option>
              <option value="ADMIN">{t("Quản trị viên", "Admin")}</option>
            </select>
          </div>
        </div>

        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{t("Họ và tên", "Full Name")}</th>
                <th>Email</th>
                <th>{t("Vai trò", "Role")}</th>
                <th>{t("PT phụ trách / Tải công việc", "Assigned PT / Workload")}</th>
                <th>{t("Trạng thái", "Status")}</th>
                <th style={{ textAlign: "right" }}>{t("Thao tác", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                    {t("Đang tải danh sách tài khoản...", "Loading accounts...")}
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 28 }}>
                    {t("Không tìm thấy tài khoản phù hợp.", "No matching accounts found.")}
                  </td>
                </tr>
              ) : (
                filteredUsers
                  .slice(usersPage * 8, usersPage * 8 + 8)
                  .map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                    <td>{isEn ? ROLE_LABEL[u.role].en : ROLE_LABEL[u.role].vi}</td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {u.role === "MEMBER" ? (
                        u.trainerName ?? t("Chưa phân công", "Unassigned")
                      ) : u.role === "TRAINER" ? (
                        <span className="tabular-nums">
                          {u.assignedMemberCount ?? 0} {t("hội viên", "members")} ·{" "}
                          {u.pendingVideoReviewCount ?? 0} {t("video chờ duyệt", "pending reviews")}
                        </span>
                      ) : (
                        "—"
                      )}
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
                        onClick={() => openLockOrTransferFlow(u)}
                      >
                        {u.status === "ACTIVE" ? t("Khóa", "Lock") : t("Mở khóa", "Unlock")}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <MorphingPageDots
            total={Math.max(1, Math.ceil(filteredUsers.length / 8))}
            activeIndex={Math.min(usersPage, Math.max(0, Math.ceil(filteredUsers.length / 8) - 1))}
            onChange={setUsersPage}
            ariaLabel={t("Phân trang tài khoản", "Accounts pagination")}
          />
        </div>
      </section>

      <ConfirmModal
        open={pendingToggleUser !== null}
        title={
          pendingToggleUser?.status === "ACTIVE"
            ? t("Xác nhận khóa tài khoản", "Confirm Account Lock")
            : t("Xác nhận mở khóa tài khoản", "Confirm Account Unlock")
        }
        description={
          pendingToggleUser?.status === "ACTIVE"
            ? t(
                `Bạn có chắc muốn khóa tài khoản "${pendingToggleUser.fullName}" (${pendingToggleUser.email})? Người dùng sẽ không thể đăng nhập cho đến khi được mở khóa.`,
                `Lock account "${pendingToggleUser.fullName}" (${pendingToggleUser.email})? The user will not be able to sign in until unlocked.`
              )
            : t(
                `Bạn có chắc muốn mở khóa tài khoản "${pendingToggleUser?.fullName ?? ""}" (${pendingToggleUser?.email ?? ""}) để tiếp tục sử dụng hệ thống?`,
                `Unlock account "${pendingToggleUser?.fullName ?? ""}" (${pendingToggleUser?.email ?? ""})?`
              )
        }
        confirmLabel={pendingToggleUser?.status === "ACTIVE" ? t("Khóa tài khoản", "Lock Account") : t("Mở khóa", "Unlock")}
        cancelLabel={t("Hủy", "Cancel")}
        variant={pendingToggleUser?.status === "ACTIVE" ? "danger" : "primary"}
        loading={pendingToggleUser !== null && busyUserId === pendingToggleUser.id}
        onCancel={() => setPendingToggleUser(null)}
        onConfirm={() => {
          if (pendingToggleUser) {
            void handleToggleStatus(pendingToggleUser);
          }
        }}
      />

      {blockedLockTrainer && (
        <div
          className="gymai-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !transferring) {
              setBlockedLockTrainer(null);
            }
          }}
        >
          <div
            className="gymai-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t("Chặn khóa PT đang phụ trách hội viên", "Cannot lock PT with assigned members")}
          >
            <h2 className="gymai-modal__title">
              {t("Không thể khóa PT ngay", "Cannot Lock Trainer Yet")}
            </h2>
            <p className="gymai-modal__desc">
              {t(
                `PT "${blockedLockTrainer.fullName}" đang phụ trách ${blockedLockTrainer.assignedMemberCount ?? 0} hội viên (${blockedLockTrainer.pendingVideoReviewCount ?? 0} video chờ duyệt). Hãy chuyển toàn bộ hội viên sang một PT đang hoạt động trước khi khóa.`,
                `Trainer "${blockedLockTrainer.fullName}" currently manages ${blockedLockTrainer.assignedMemberCount ?? 0} members (${blockedLockTrainer.pendingVideoReviewCount ?? 0} pending video reviews). Transfer all members to an active trainer before locking.`
              )}
            </p>

            {eligibleTransferTargets.length === 0 ? (
              <div className="gymai-auth-notice" style={{ marginBottom: 16 }}>
                {t(
                  "Hiện không còn PT nào khác ở trạng thái hoạt động để tiếp nhận hội viên.",
                  "No other active trainer is available to receive members."
                )}
              </div>
            ) : (
              <div className="gymai-field" style={{ marginBottom: 18 }}>
                <label className="gymai-label" htmlFor="bulk-transfer-target">
                  {t("Chọn PT tiếp nhận", "Select Target Trainer")}
                </label>
                <select
                  id="bulk-transfer-target"
                  className="gymai-select"
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  disabled={transferring}
                >
                  {eligibleTransferTargets.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.fullName} ({pt.assignedMemberCount ?? 0} {t("HV", "members")} · {pt.pendingVideoReviewCount ?? 0} {t("chờ duyệt", "pending")})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="gymai-modal__actions">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={transferring}
                onClick={() => setBlockedLockTrainer(null)}
              >
                {t("Hủy", "Cancel")}
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                loading={transferring}
                disabled={eligibleTransferTargets.length === 0 || !transferTargetId}
                onClick={() => void handleTransferAndLock()}
              >
                {t("Chuyển nhanh toàn bộ hội viên sang PT khác", "Transfer all members to another PT & Lock")}
              </Button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
      </div>
    </AppShell>
  );
}
