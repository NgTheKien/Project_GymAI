import { canRecallWithin15Minutes } from "../member/memberGymFlowLogic";
import { splitSearchHighlight } from "./gymflowChatRules";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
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
        message: err instanceof ApiError ? err.message : "Không thể tải danh sách kết nối.",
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
        setToast({ variant: "success", message: `Đã chấp nhận kết bạn với ${peer.fullName}.` });
      } else {
        await apiRequest("/api/v1/community/friends", {
          method: "POST",
          body: JSON.stringify({ targetUserId: peer.id }),
        });
        setToast({ variant: "success", message: `Đã gửi lời mời kết bạn tới ${peer.fullName}.` });
      }
      await loadPeers();
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : "Thao tác kết bạn thất bại.",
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
        message: err instanceof ApiError ? err.message : "Không gửi được tin nhắn.",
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
      setToast({ variant: "success", message: "Đã đăng chủ đề thảo luận." });
      await loadForum();
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : "Không thể đăng chủ đề.",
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
        message: err instanceof ApiError ? err.message : "Không thể gửi phản hồi.",
      });
    }
  };

  const shellRole =
    user?.role === "TRAINER" || user?.role === "ADMIN" ? user.role : "MEMBER";

  return (
    <AppShell
      role={shellRole}
      title="Cộng đồng"
      subtitle="Kết bạn, nhắn tin trao đổi và thảo luận kinh nghiệm tập luyện."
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
          Nhắn tin
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "FRIENDS"}
          className={`gymai-segmented__btn ${section === "FRIENDS" ? "gymai-segmented__btn--active" : ""}`}
          onClick={() => setSection("FRIENDS")}
        >
          Kết bạn
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "FORUM"}
          className={`gymai-segmented__btn ${section === "FORUM" ? "gymai-segmented__btn--active" : ""}`}
          onClick={() => setSection("FORUM")}
        >
          Diễn đàn
        </button>
      </div>

      {section === "MESSAGES" && (
        <div className="gymai-community-split">
          <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>Danh sách trao đổi</h2>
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
              {peers.find((p) => p.id === selectedPeerId)?.fullName ?? "Chọn người để nhắn tin"}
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
                  Chưa có tin nhắn nào trong hội thoại này.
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
                placeholder="Nhập nội dung tin nhắn..."
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
              />
              <Button type="submit" variant="primary" size="md">
                Gửi
              </Button>
            </form>
          </section>
        </div>
      )}

      {section === "FRIENDS" && (
        <section className="gymai-card">
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Kết bạn hội viên &amp; HLV</h2>
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {peers.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.fullName}</td>
                    <td>{p.role}</td>
                    <td>
                      {p.friendshipStatus === "ACCEPTED"
                        ? "Bạn bè"
                        : p.friendshipStatus === "PENDING"
                          ? "Đang chờ"
                          : "Chưa kết bạn"}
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
                            ? "Chấp nhận"
                            : p.friendshipStatus === "PENDING"
                              ? "Đã gửi"
                              : "Kết bạn"}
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
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Đăng chủ đề mới</h2>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <input
                type="text"
                className="gymai-input"
                style={{ flex: "2 1 240px" }}
                placeholder="Tiêu đề thảo luận"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <select
                className="gymai-select"
                style={{ flex: "1 1 160px" }}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              >
                <option value="Kỹ thuật">Kỹ thuật</option>
                <option value="Dinh dưỡng">Dinh dưỡng</option>
                <option value="Phục hồi">Phục hồi</option>
              </select>
            </div>
            <textarea
              rows={3}
              className="gymai-input"
              placeholder="Nội dung chi tiết..."
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="submit" variant="primary" size="md">
                Đăng bài
              </Button>
            </div>
          </form>

          <div className="gymai-toolbar-compact" style={{ marginBottom: 0 }}>
            <div className="gymai-segmented" role="group" aria-label="Lọc danh mục">
              {(["ALL", "Kỹ thuật", "Dinh dưỡng", "Phục hồi"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`gymai-segmented__btn ${forumFilter === cat ? "gymai-segmented__btn--active" : ""}`}
                  onClick={() => setForumFilter(cat)}
                >
                  {cat === "ALL" ? "Tất cả" : cat}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="gymai-input"
              style={{ maxWidth: 260 }}
              placeholder="Tìm chủ đề..."
              value={forumQuery}
              onChange={(e) => setForumQuery(e.target.value)}
            />
          </div>

          {topics
            .filter(
              (t) =>
                (forumFilter === "ALL" || t.category === forumFilter) &&
                (!forumQuery.trim() ||
                  t.title.toLowerCase().includes(forumQuery.trim().toLowerCase()) ||
                  t.body.toLowerCase().includes(forumQuery.trim().toLowerCase()))
            )
            .map((t) => (
              <article
                key={t.id}
                className="gymai-card"
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{t.title}</h3>
                  <span className="gymai-chip gymai-chip--info">{t.category}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{t.authorName}</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--text-secondary)" }}>
                  {t.body}
                </p>

                {t.replies.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      paddingLeft: 16,
                      borderLeft: "1px solid var(--border-subtle)",
                    }}
                  >
                    {t.replies.map((r) => (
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
                    placeholder="Viết trả lời..."
                    value={replyDrafts[t.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleReply(t.id)}
                  >
                    Trả lời
                  </Button>
                </div>
              </article>
            ))}
        </div>
      )}
    
      <section className="gymai-card" style={{ padding: 16, marginTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
        <strong style={{ fontSize: 14, fontWeight: 600 }}>Quy tắc trao đổi & thu hồi tin nhắn</strong>
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
          Tin nhắn gửi trong vòng 15 phút có thể thu hồi (mẫu 5 phút trước: {canRecallWithin15Minutes(new Date(Date.now() - 5 * 60 * 1000).toISOString()) ? "trong hạn 15 phút" : "hết hạn"}).
        </p>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {splitSearchHighlight("Chia sẻ kinh nghiệm tập luyện và phục hồi cơ", "tập luyện").map((part, idx) =>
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
