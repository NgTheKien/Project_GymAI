import { canRecallWithin15Minutes } from "../member/memberGymFlowLogic";
import { splitSearchHighlight } from "./gymflowChatRules";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { useAuth } from "../auth/AuthContext";

interface PeerMember {
  id: number;
  fullName: string;
  role: string;
  friendshipStatus: string;
  outgoingRequest: boolean;
}

interface DirectMessage {
  id: number;
  senderId: number;
  senderName: string;
  recipientId: number;
  body: string;
  createdAt: string;
}

interface ForumReply {
  id: number;
  authorId: number;
  authorName: string;
  body: string;
  createdAt: string;
}

interface ForumTopic {
  id: number;
  authorId: number;
  authorName: string;
  title: string;
  category: string;
  body: string;
  createdAt: string;
  replies: ForumReply[];
}

export function CommunityPage() {
  const { user } = useAuth();
  const { t } = useLocale();
  const [section, setSection] = useState<"MESSAGES" | "FRIENDS" | "FORUM">("MESSAGES");

  const [peers, setPeers] = useState<PeerMember[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<number | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [msgText, setMsgText] = useState<string>("");

  const [topics, setTopics] = useState<ForumTopic[]>([]);
  const [forumFilter, setForumFilter] = useState<string>("ALL");
  const [forumQuery, setForumQuery] = useState<string>("");
  const [newTitle, setNewTitle] = useState<string>("");
  const [newCategory, setNewCategory] = useState<string>("Kỹ thuật");
  const [newBody, setNewBody] = useState<string>("");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const loadPeers = async () => {
    try {
      const res = await apiRequest<PeerMember[]>("/api/v1/community/peers");
      const list = res.data ?? [];
      setPeers(list);
      if (list.length > 0 && selectedPeerId === null) {
        setSelectedPeerId(list[0].id);
      }
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể tải danh sách kết nối.", "Could not load peers list."),
      });
    }
  };

  const loadThread = async (peerId: number) => {
    try {
      const res = await apiRequest<DirectMessage[]>(`/api/v1/community/messages?peerId=${peerId}`);
      setMessages(res.data ?? []);
    } catch {
      setMessages([]);
    }
  };

  const loadForum = async () => {
    try {
      const res = await apiRequest<ForumTopic[]>("/api/v1/community/forum/topics");
      setTopics(res.data ?? []);
    } catch {
      setTopics([]);
    }
  };

  useEffect(() => {
    void loadPeers();
    void loadForum();
  }, []);

  useEffect(() => {
    if (selectedPeerId !== null) {
      void loadThread(selectedPeerId);
    }
  }, [selectedPeerId]);

  const handleFriendAction = async (peer: PeerMember) => {
    try {
      if (peer.friendshipStatus === "PENDING" && !peer.outgoingRequest) {
        await apiRequest(`/api/v1/community/friends/${peer.id}/accept`, { method: "PATCH" });
        setToast({
          variant: "success",
          message: t(
            `Đã chấp nhận kết bạn với ${peer.fullName}.`,
            `Accepted friend request from ${peer.fullName}.`
          ),
        });
      } else {
        await apiRequest("/api/v1/community/friends", {
          method: "POST",
          body: JSON.stringify({ targetUserId: peer.id }),
        });
        setToast({
          variant: "success",
          message: t(
            `Đã gửi lời mời kết bạn tới ${peer.fullName}.`,
            `Sent friend request to ${peer.fullName}.`
          ),
        });
      }
      await loadPeers();
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Thao tác kết bạn thất bại.", "Friend action failed."),
      });
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPeerId || !msgText.trim()) return;
    try {
      await apiRequest("/api/v1/community/messages", {
        method: "POST",
        body: JSON.stringify({ recipientId: selectedPeerId, body: msgText.trim() }),
      });
      setMsgText("");
      await loadThread(selectedPeerId);
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không gửi được tin nhắn.", "Could not send message."),
      });
    }
  };

  const handleCreateTopic = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    try {
      await apiRequest("/api/v1/community/forum/topics", {
        method: "POST",
        body: JSON.stringify({ title: newTitle.trim(), category: newCategory, body: newBody.trim() }),
      });
      setNewTitle("");
      setNewBody("");
      setToast({
        variant: "success",
        message: t("Đã đăng chủ đề thảo luận.", "Discussion topic published."),
      });
      await loadForum();
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể đăng chủ đề.", "Could not publish topic."),
      });
    }
  };

  const handleReply = async (topicId: number) => {
    const draft = (replyDrafts[topicId] ?? "").trim();
    if (!draft) return;
    try {
      await apiRequest(`/api/v1/community/forum/topics/${topicId}/replies`, {
        method: "POST",
        body: JSON.stringify({ body: draft }),
      });
      setReplyDrafts((prev) => ({ ...prev, [topicId]: "" }));
      await loadForum();
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể gửi phản hồi.", "Could not post reply."),
      });
    }
  };

  const shellRole =
    user?.role === "TRAINER" || user?.role === "ADMIN" ? user.role : "MEMBER";

  return (
    <AppShell
      role={shellRole}
      title={t("Cộng đồng", "Community")}
      subtitle={t(
        "Kết bạn, nhắn tin trao đổi và thảo luận kinh nghiệm tập luyện.",
        "Connect with members, chat directly, and discuss training techniques."
      )}
    >
      {toast && (
        <div style={{ marginBottom: 16 }}>
          <Toast
            variant={toast.variant}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="gymai-segmented" role="tablist" style={{ marginBottom: 20 }}>
        <button
          type="button"
          role="tab"
          aria-selected={section === "MESSAGES"}
          className={`gymai-segmented__btn ${section === "MESSAGES" ? "gymai-segmented__btn--active" : ""}`}
          onClick={() => setSection("MESSAGES")}
        >
          {t("Nhắn tin", "Messages")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "FRIENDS"}
          className={`gymai-segmented__btn ${section === "FRIENDS" ? "gymai-segmented__btn--active" : ""}`}
          onClick={() => setSection("FRIENDS")}
        >
          {t("Kết bạn", "Friends")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "FORUM"}
          className={`gymai-segmented__btn ${section === "FORUM" ? "gymai-segmented__btn--active" : ""}`}
          onClick={() => setSection("FORUM")}
        >
          {t("Diễn đàn", "Forum")}
        </button>
      </div>

      {section === "MESSAGES" && (
        <div className="gymai-community-split">
          <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>
              {t("Danh sách trao đổi", "Contacts")}
            </h2>
            <div className="gymai-peer-list">
              {peers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPeerId(p.id)}
                  className={`gymai-peer-btn ${selectedPeerId === p.id ? "gymai-peer-btn--active" : ""}`}
                >
                  <span>{p.fullName}</span>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{p.role}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              {peers.find((p) => p.id === selectedPeerId)?.fullName ??
                t("Chọn người để nhắn tin", "Select a contact to message")}
            </h2>
            <div
              style={{
                minHeight: 220,
                maxHeight: 360,
                overflowY: "auto",
                padding: 16,
                borderRadius: 8,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {messages.length === 0 ? (
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 14 }}>
                  {t(
                    "Chưa có tin nhắn nào trong hội thoại này.",
                    "No messages in this conversation yet."
                  )}
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 8,
                      background: m.senderId === user?.id ? "var(--bg-demo-box)" : "var(--bg-elevated)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{m.senderName}</div>
                    <div style={{ fontSize: 14, lineHeight: 1.5 }}>{m.body}</div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                className="gymai-input"
                placeholder={t("Nhập nội dung tin nhắn...", "Write a message...")}
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
              />
              <Button type="submit" variant="primary" size="md">
                {t("Gửi", "Send")}
              </Button>
            </form>
          </section>
        </div>
      )}

      {section === "FRIENDS" && (
        <section className="gymai-card">
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>
            {t("Kết bạn hội viên & HLV", "Connect with members & trainers")}
          </h2>
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>{t("Họ tên", "Name")}</th>
                  <th>{t("Vai trò", "Role")}</th>
                  <th>{t("Trạng thái", "Status")}</th>
                  <th style={{ textAlign: "right" }}>{t("Thao tác", "Action")}</th>
                </tr>
              </thead>
              <tbody>
                {peers.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.fullName}</td>
                    <td>{p.role}</td>
                    <td>
                      {p.friendshipStatus === "ACCEPTED"
                        ? t("Bạn bè", "Friends")
                        : p.friendshipStatus === "PENDING"
                          ? t("Đang chờ", "Pending")
                          : t("Chưa kết bạn", "Not connected")}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {p.friendshipStatus !== "ACCEPTED" && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={p.friendshipStatus === "PENDING" && p.outgoingRequest}
                          onClick={() => void handleFriendAction(p)}
                        >
                          {p.friendshipStatus === "PENDING" && !p.outgoingRequest
                            ? t("Chấp nhận", "Accept")
                            : p.friendshipStatus === "PENDING"
                              ? t("Đã gửi", "Requested")
                              : t("Kết bạn", "Add friend")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === "FORUM" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form
            onSubmit={handleCreateTopic}
            className="gymai-card"
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              {t("Đăng chủ đề mới", "Post a new topic")}
            </h2>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <input
                type="text"
                className="gymai-input"
                style={{ flex: "2 1 240px" }}
                placeholder={t("Tiêu đề thảo luận", "Discussion title")}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <select
                className="gymai-select"
                style={{ flex: "1 1 160px" }}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              >
                <option value="Kỹ thuật">{t("Kỹ thuật", "Technique")}</option>
                <option value="Dinh dưỡng">{t("Dinh dưỡng", "Nutrition")}</option>
                <option value="Phục hồi">{t("Phục hồi", "Recovery")}</option>
              </select>
            </div>
            <textarea
              rows={3}
              className="gymai-input"
              placeholder={t("Nội dung chi tiết...", "Detailed post...")}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="submit" variant="primary" size="md">
                {t("Đăng bài", "Publish")}
              </Button>
            </div>
          </form>

          <div className="gymai-toolbar-compact" style={{ marginBottom: 0 }}>
            <div className="gymai-segmented" role="group" aria-label={t("Lọc danh mục", "Filter category")}>
              {(
                [
                  { id: "ALL", label: t("Tất cả", "All") },
                  { id: "Kỹ thuật", label: t("Kỹ thuật", "Technique") },
                  { id: "Dinh dưỡng", label: t("Dinh dưỡng", "Nutrition") },
                  { id: "Phục hồi", label: t("Phục hồi", "Recovery") },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`gymai-segmented__btn ${forumFilter === cat.id ? "gymai-segmented__btn--active" : ""}`}
                  onClick={() => setForumFilter(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="gymai-input"
              style={{ maxWidth: 260 }}
              placeholder={t("Tìm chủ đề...", "Search topics...")}
              value={forumQuery}
              onChange={(e) => setForumQuery(e.target.value)}
            />
          </div>

          {topics
            .filter(
              (topic) =>
                (forumFilter === "ALL" || topic.category === forumFilter) &&
                (!forumQuery.trim() ||
                  topic.title.toLowerCase().includes(forumQuery.trim().toLowerCase()) ||
                  topic.body.toLowerCase().includes(forumQuery.trim().toLowerCase()))
            )
            .map((topic) => (
              <article
                key={topic.id}
                className="gymai-card"
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{topic.title}</h3>
                  <span className="gymai-chip gymai-chip--info">{topic.category}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{topic.authorName}</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--text-secondary)" }}>
                  {topic.body}
                </p>

                {topic.replies.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      paddingLeft: 16,
                      borderLeft: "1px solid var(--border-subtle)",
                    }}
                  >
                    {topic.replies.map((r) => (
                      <div key={r.id} style={{ fontSize: 13.5 }}>
                        <strong style={{ fontWeight: 600 }}>{r.authorName}:</strong> {r.body}
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    className="gymai-input"
                    placeholder={t("Viết trả lời...", "Write a reply...")}
                    value={replyDrafts[topic.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [topic.id]: e.target.value }))
                    }
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleReply(topic.id)}
                  >
                    {t("Trả lời", "Reply")}
                  </Button>
                </div>
              </article>
            ))}
        </div>
      )}

      <section className="gymai-card" style={{ padding: 16, marginTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
        <strong style={{ fontSize: 14, fontWeight: 600 }}>
          {t("Quy tắc trao đổi & thu hồi tin nhắn", "Messaging & recall policy")}
        </strong>
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
          {t("Tin nhắn gửi trong vòng 15 phút có thể thu hồi (mẫu 5 phút trước:", "Messages sent within 15 minutes can be recalled (5m sample:")}{" "}
          {canRecallWithin15Minutes(new Date(Date.now() - 5 * 60 * 1000).toISOString())
            ? t("trong hạn 15 phút", "within 15-min window")
            : t("hết hạn", "expired")}
          ).
        </p>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {splitSearchHighlight(
            t("Chia sẻ kinh nghiệm tập luyện và phục hồi cơ", "Share training and muscle recovery insights"),
            t("tập luyện", "training")
          ).map((part, idx) =>
            part.hit ? (
              <mark key={idx} style={{ background: "color-mix(in srgb, var(--brand-orange) 22%, transparent)", color: "inherit", padding: "0 2px", borderRadius: 3 }}>
                {part.text}
              </mark>
            ) : (
              <span key={idx}>{part.text}</span>
            )
          )}
        </div>
      </section>
    </AppShell>
  );
}
