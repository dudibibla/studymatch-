import {useEffect, useRef, useState} from "react";
import {createChatMessage, listChatMessages, type ChatMessage} from "../../api/chat.api";
import {getUserId, getToken} from "../../utils/storage";
import "./ChatShowcase.css";

export function ChatShowcase() {
    const myUserId = getUserId();
    const canPost = !!getToken();

    const [items, setItems] = useState<ChatMessage[]>([]);
    const [text, setText] = useState("");
    const [err, setErr] = useState<string | null>(null);
    const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);

    const listRef = useRef<HTMLDivElement | null>(null);
    const lastIdRef = useRef<number | undefined>(undefined);

    useEffect(() => {
        if (items.length) {
            lastIdRef.current = items[items.length - 1].id;
        }
    }, [items]);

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

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void onSend();
        }
    }

    return (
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
                                    <div className="avatar">{getInitials(m.user)}</div>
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
                                    </div>
                                </div>
                                {mine && (
                                    <div className="avatar avatar-me">{getInitials(m.user)}</div>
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
    );
}
