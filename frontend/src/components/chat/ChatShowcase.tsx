import {useEffect, useRef, useState} from "react";
import {
    createChatMessage,
    createPrivateMessage,
    listChatMessages,
    listPrivateConversation,
    listPrivateConversationUsers,
    type ChatMessage,
    type ChatUser,
    type PrivateMessage,
} from "../../api/chat.api";
import {listReceived, listSent, type MatchRequest} from "../../api/matchRequests.api";
import {getUserId, getToken} from "../../utils/storage";
import "./ChatShowcase.css";

type ApprovedMatch = {
    id: number;
    user: ChatUser;
    course?: string | null;
    topic?: string | null;
    unread_count: number;
};

type MobileChatView = "campus" | "matches" | "private";

export function ChatShowcase() {
    const myUserId = getUserId();
    const canPost = !!getToken();

    const [items, setItems] = useState<ChatMessage[]>([]);
    const [text, setText] = useState("");
    const [err, setErr] = useState<string | null>(null);
    const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
    const [privateUser, setPrivateUser] = useState<ChatUser | null>(null);
    const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
    const [privateText, setPrivateText] = useState("");
    const [privateErr, setPrivateErr] = useState<string | null>(null);
    const [privateLoading, setPrivateLoading] = useState(false);
    const [approvedMatches, setApprovedMatches] = useState<ApprovedMatch[]>([]);
    const [matchesLoading, setMatchesLoading] = useState(false);
    const [matchesErr, setMatchesErr] = useState<string | null>(null);
    const [mobileView, setMobileView] = useState<MobileChatView>("campus");

    const listRef = useRef<HTMLDivElement | null>(null);
    const privateListRef = useRef<HTMLDivElement | null>(null);
    const privateMessagesRef = useRef<PrivateMessage[]>([]);
    const lastIdRef = useRef<number | undefined>(undefined);

    function isPrivateListNearBottom() {
        const el = privateListRef.current;
        if (!el) return true;
        return el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    }

    useEffect(() => {
        if (items.length) {
            lastIdRef.current = items[items.length - 1].id;
        }
    }, [items]);

    useEffect(() => {
        privateMessagesRef.current = privateMessages;
    }, [privateMessages]);

    async function loadInitial() {
        setErr(null);
        try {
            const data = await listChatMessages(undefined, 50);
            setItems(data);
            requestAnimationFrame(() => {
                listRef.current?.scrollTo({top: listRef.current.scrollHeight});
            });
        } catch (e: any) {
            setErr(e?.message ?? "Failed to load chat");
        }
    }

    useEffect(() => {
        void loadInitial();
        const t = setInterval(async () => {
            try {
                const data = await listChatMessages(lastIdRef.current, 50);
                if (data.length) {
                    setItems((prev) => [...prev, ...data]);
                    requestAnimationFrame(() => {
                        listRef.current?.scrollTo({
                            top: listRef.current!.scrollHeight,
                            behavior: "smooth",
                        });
                    });
                }
            } catch {
                // silent
            }
        }, 2500);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        if (!canPost || myUserId == null) return;

        let alive = true;
        setMatchesLoading(true);
        setMatchesErr(null);

        Promise.all([listSent("accepted"), listReceived("accepted"), listPrivateConversationUsers()])
            .then(([sent, received, summaries]) => {
                if (!alive) return;
                const unreadByUserId = new Map(
                    summaries.map((summary) => [summary.user.id, summary.unread_count])
                );

                setApprovedMatches(
                    buildApprovedMatches([...sent, ...received]).map((match) => ({
                        ...match,
                        unread_count: unreadByUserId.get(match.user.id) ?? 0,
                    }))
                );
            })
            .catch((e: any) => {
                if (!alive) return;
                setMatchesErr(e?.message ?? "Failed to load approved matches");
            })
            .finally(() => {
                if (alive) setMatchesLoading(false);
            });

        return () => {
            alive = false;
        };
    }, [canPost, myUserId]);

    useEffect(() => {
        if (!canPost || myUserId == null) return;

        const t = setInterval(() => {
            void refreshPrivateUnreadCounts();
        }, 4000);

        return () => clearInterval(t);
    }, [canPost, myUserId]);

    useEffect(() => {
        if (!canPost || !privateUser || privateUser.id === myUserId) return;

        let alive = true;
        const userId = privateUser.id;

        const pollPrivateConversation = async () => {
            const shouldScroll = isPrivateListNearBottom();
            try {
                const data = await listPrivateConversation(userId);
                if (!alive) return;

                const current = privateMessagesRef.current;
                const sameMessages =
                    current.length === data.length &&
                    current.every((message, index) => message.id === data[index]?.id);

                if (sameMessages) return;

                privateMessagesRef.current = data;
                setPrivateMessages(data);

                if (shouldScroll) {
                    requestAnimationFrame(() => {
                        privateListRef.current?.scrollTo({
                            top: privateListRef.current.scrollHeight,
                            behavior: "smooth",
                        });
                    });
                }
            } catch {
                // Keep private drawer polling quiet; opening the drawer still surfaces load errors.
            }
        };

        const t = setInterval(() => {
            void pollPrivateConversation();
        }, 2500);

        return () => {
            alive = false;
            clearInterval(t);
        };
    }, [canPost, myUserId, privateUser]);

    const canSend = text.trim().length >= 1 && text.trim().length <= 500;

    async function onSend() {
        if (!canPost || !canSend) return;
        setErr(null);
        try {
            const created = await createChatMessage({
                content: text.trim(),
                ...(replyTo ? {reply_to_id: replyTo.id} : {}),
            });
            setItems((prev) => [...prev, created]);
            setText("");
            setReplyTo(null);
            requestAnimationFrame(() => {
                listRef.current?.scrollTo({
                    top: listRef.current!.scrollHeight,
                    behavior: "smooth",
                });
            });
        } catch (e: any) {
            setErr(e?.message ?? "Failed to send");
        }
    }

    function getDisplayName(user?: {full_name?: string; email?: string; id?: number}) {
        return user?.full_name || user?.email?.split("@")[0] || `User ${user?.id}`;
    }

    function getInitials(user?: {full_name?: string; email?: string}) {
        const name = user?.full_name || user?.email?.split("@")[0] || "?";
        return name
            .split(/[\s._-]+/)
            .map((w: string) => w[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
    }

    function formatTime(iso: string) {
        try {
            return new Date(iso).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"});
        } catch {
            return "";
        }
    }

    function buildApprovedMatches(requests: MatchRequest[]): ApprovedMatch[] {
        const byUserId = new Map<number, ApprovedMatch>();

        requests
            .filter((request) => request.status === "accepted")
            .forEach((request) => {
                const isRequester = request.requester_user_id === myUserId;
                const otherUserId = isRequester ? request.target_user_id : request.requester_user_id;

                if (!otherUserId || otherUserId === myUserId || byUserId.has(otherUserId)) {
                    return;
                }

                byUserId.set(otherUserId, {
                    id: request.id,
                    user: {
                        id: otherUserId,
                        email: "",
                        full_name: isRequester ? request.target_name ?? undefined : request.requester_name ?? undefined,
                    },
                    course: request.course,
                    topic: request.topic,
                    unread_count: 0,
                });
            });

        return Array.from(byUserId.values());
    }

    async function refreshPrivateUnreadCounts() {
        try {
            const summaries = await listPrivateConversationUsers();
            const unreadByUserId = new Map(
                summaries.map((summary) => [summary.user.id, summary.unread_count])
            );

            setApprovedMatches((prev) =>
                prev.map((match) => {
                    const unreadCount = unreadByUserId.get(match.user.id) ?? 0;
                    return match.unread_count === unreadCount
                        ? match
                        : {...match, unread_count: unreadCount};
                })
            );
        } catch {
            // Unread badges are best-effort and should not disrupt chat.
        }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void onSend();
        }
    }

    function selectMobileView(view: Exclude<MobileChatView, "private">) {
        if (mobileView === "private") {
            closePrivateDrawer();
        }
        setMobileView(view);
    }

    async function openPrivateDrawer(user: ChatUser) {
        if (!canPost || user.id === myUserId) return;
        setMobileView("private");
        setPrivateUser(user);
        setPrivateText("");
        setPrivateErr(null);
        setPrivateLoading(true);
        try {
            const data = await listPrivateConversation(user.id);
            setPrivateMessages(data);
            setApprovedMatches((prev) =>
                prev.map((match) =>
                    match.user.id === user.id && match.unread_count !== 0
                        ? {...match, unread_count: 0}
                        : match
                )
            );
            requestAnimationFrame(() => {
                privateListRef.current?.scrollTo({top: privateListRef.current.scrollHeight});
            });
        } catch (e: any) {
            setPrivateErr(e?.message ?? "Failed to load private conversation");
        } finally {
            setPrivateLoading(false);
        }
    }

    function closePrivateDrawer() {
        setPrivateUser(null);
        setPrivateMessages([]);
        setPrivateText("");
        setPrivateErr(null);
        setMobileView("matches");
    }

    const canSendPrivate = privateText.trim().length >= 1 && privateText.trim().length <= 500;

    async function onSendPrivate() {
        if (!privateUser || !canSendPrivate) return;
        setPrivateErr(null);
        try {
            const created = await createPrivateMessage(privateUser.id, {content: privateText.trim()});
            setPrivateMessages((prev) => [...prev, created]);
            setPrivateText("");
            requestAnimationFrame(() => {
                privateListRef.current?.scrollTo({
                    top: privateListRef.current!.scrollHeight,
                    behavior: "smooth",
                });
            });
        } catch (e: any) {
            setPrivateErr(e?.message ?? "Failed to send private message");
        }
    }

    function handlePrivateKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void onSendPrivate();
        }
    }

    return (
        <div className={`chat-shell ${privateUser ? "private-open" : ""} mobile-view-${mobileView}`}>
        {canPost && (
            <div className="chat-mobile-tabs" aria-label="Chat sections">
                <button
                    type="button"
                    className={`chat-mobile-tab ${mobileView === "campus" ? "active" : ""}`}
                    onClick={() => selectMobileView("campus")}
                    aria-pressed={mobileView === "campus"}
                >
                    Campus Chat
                </button>
                <button
                    type="button"
                    className={`chat-mobile-tab ${mobileView === "matches" ? "active" : ""}`}
                    onClick={() => selectMobileView("matches")}
                    aria-pressed={mobileView === "matches"}
                >
                    Match Chats
                </button>
            </div>
        )}
        {canPost && (
            <aside className="chat-side" aria-label="My matches">
                <div className="chat-side-header">
                    <div>
                        <div className="chat-side-kicker">Private</div>
                        <h3>My Matches</h3>
                    </div>
                    <span>{approvedMatches.length}</span>
                </div>

                {matchesErr && <div className="chat-side-error">{matchesErr}</div>}

                <div className="match-list">
                    {matchesLoading ? (
                        <div className="match-empty">Loading approved matches...</div>
                    ) : approvedMatches.length === 0 ? (
                        <div className="match-empty">Accepted matches will appear here.</div>
                    ) : (
                        approvedMatches.map((match) => {
                            const details = [match.course, match.topic].filter(Boolean).join(" / ");
                            return (
                                <div key={`${match.id}-${match.user.id}`} className="match-row">
                                    <div className="match-avatar">
                                        {match.user.avatar_illustrated_url || match.user.avatar_url
                                            ? <img src={match.user.avatar_illustrated_url ?? match.user.avatar_url ?? ""} alt="" />
                                            : getInitials(match.user)}
                                    </div>
                                    <div className="match-info">
                                        <div className="match-name-line">
                                            <div className="match-name">{getDisplayName(match.user)}</div>
                                            {match.unread_count > 0 && (
                                                <span className="match-unread-badge" aria-label={`${match.unread_count} unread private messages`}>
                                                    {match.unread_count}
                                                </span>
                                            )}
                                        </div>
                                        {details && <div className="match-detail">{details}</div>}
                                    </div>
                                    <button
                                        type="button"
                                        className="match-message-btn"
                                        onClick={() => openPrivateDrawer(match.user)}
                                    >
                                        Message
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </aside>
        )}
        <div className="chat-hero">
            <div className="chat-hero-inner">

                <div className="chat-header">
                    <div className="chat-header-dot" />
                    <div>
                        <h2 className="chat-title">Campus Chat</h2>
                        <div className="chat-sub">Live global feed · reply to any message</div>
                    </div>
                </div>

                {err && <div className="chat-error">{err}</div>}

                <div className="chat-body" ref={listRef}>
                    {items.map((m) => {
                        const mine = myUserId != null && m.user?.id === myUserId;
                        return (
                            <div key={m.id} className={`bubble ${mine ? "me" : "other"}`}>
                                {!mine && (
                                    <div className="avatar">
                                        {m.user?.avatar_illustrated_url || m.user?.avatar_url
                                            ? <img src={m.user.avatar_illustrated_url ?? m.user.avatar_url ?? ""} alt="" />
                                            : getInitials(m.user)}
                                    </div>
                                )}
                                <div className="bubble-inner">
                                    {m.reply_to && (
                                        <div className="reply-preview">
                                            <span className="reply-preview-author">
                                                {getDisplayName(m.reply_to.user)}
                                            </span>
                                            <span className="reply-preview-text">
                                                {m.reply_to.content}
                                            </span>
                                        </div>
                                    )}
                                    {!mine && (
                                        <div className="sender-line">{getDisplayName(m.user)}</div>
                                    )}
                                    <div className="message-text">{m.content}</div>
                                    <div className="meta">
                                        <span className="msg-time">{formatTime(m.created_at)}</span>
                                        <button
                                            type="button"
                                            className="reply-btn"
                                            onClick={() => setReplyTo(m)}
                                            title="Reply"
                                        />
                                        {!mine && canPost && (
                                            <button
                                                type="button"
                                                className="private-btn"
                                                onClick={() => openPrivateDrawer(m.user)}
                                            >
                                                Private message
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {mine && (
                                    <div className="avatar avatar-me">
                                        {m.user?.avatar_illustrated_url || m.user?.avatar_url
                                            ? <img src={m.user.avatar_illustrated_url ?? m.user.avatar_url ?? ""} alt="" />
                                            : getInitials(m.user)}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {replyTo && (
                    <div className="replying-mini">
                        <div className="replying-mini-content">
                            <span className="replying-to-label">Replying to</span>
                            <span className="replying-to-name">{getDisplayName(replyTo.user)}</span>
                            <span className="replying-to-text">{replyTo.content}</span>
                        </div>
                        <button
                            type="button"
                            className="replying-close"
                            onClick={() => setReplyTo(null)}
                        >
                            ✕
                        </button>
                    </div>
                )}

                <div className="composer">
                    {canPost ? (
                        <>
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Write a message... (Enter to send)"
                                rows={1}
                            />
                            <button
                                type="button"
                                className="send-btn"
                                onClick={onSend}
                                disabled={!canSend}
                                title="Send"
                            >
                                ↑
                            </button>
                        </>
                    ) : (
                        <div className="composer-guest">Login to join the conversation</div>
                    )}
                </div>

            </div>
        </div>
        {privateUser && (
            <aside className="private-drawer" aria-label="Private chat drawer">
                <div className="private-drawer-header">
                    <div>
                        <div className="private-drawer-label">Private chat</div>
                        <h3>{getDisplayName(privateUser)}</h3>
                    </div>
                    <button type="button" className="private-close" onClick={closePrivateDrawer}>
                        Close
                    </button>
                </div>

                {privateErr && <div className="private-error">{privateErr}</div>}

                <div className="private-message-list" ref={privateListRef}>
                    {privateLoading ? (
                        <div className="private-empty">Loading conversation...</div>
                    ) : privateMessages.length === 0 ? (
                        <div className="private-empty">No private messages yet.</div>
                    ) : (
                        privateMessages.map((message) => {
                            const mine = myUserId != null && message.sender.id === myUserId;
                            return (
                                <div key={message.id} className={`private-message ${mine ? "me" : "other"}`}>
                                    <div className="private-message-author">
                                        {mine ? "You" : getDisplayName(message.sender)}
                                    </div>
                                    <div className="private-message-bubble">{message.content}</div>
                                    <div className="private-message-time">{formatTime(message.created_at)}</div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="private-composer">
                    <textarea
                        value={privateText}
                        onChange={(e) => setPrivateText(e.target.value)}
                        onKeyDown={handlePrivateKeyDown}
                        placeholder={`Message ${getDisplayName(privateUser)}...`}
                        rows={2}
                    />
                    <button
                        type="button"
                        onClick={onSendPrivate}
                        disabled={!canSendPrivate}
                    >
                        Send
                    </button>
                </div>
            </aside>
        )}
        </div>
    );
}
