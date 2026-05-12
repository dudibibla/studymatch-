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
    const [composerOpen, setComposerOpen] = useState(false);

    const lastId = items.length ? items[items.length - 1].id : undefined;
    const listRef = useRef<HTMLDivElement | null>(null);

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

    async function pollNew() {
        try {
            const data = await listChatMessages(lastId, 50);
            if (data.length) {
                setItems((prev) => [...prev, ...data]);
                requestAnimationFrame(() => {
                    listRef.current?.scrollTo({
                        top: listRef.current!.scrollHeight,
                        behavior: "smooth"
                    });
                });
            }
        } catch {
            // silent
        }
    }

    useEffect(() => {
        void loadInitial();
        const t = setInterval(() => void pollNew(), 2500);
        return () => clearInterval(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lastId]);

    const canSend = text.trim().length >= 1 && text.trim().length <= 500;

    async function onSend() {
        if (!canPost) {
            setErr("Please login to send messages.");
            return;
        }
        if (!canSend) return;

        setErr(null);

        try {
            const created = await createChatMessage({
                content: text.trim(),
                ...(replyTo ? {reply_to_id: replyTo.id} : {}),
            });

            setItems((prev) => [...prev, created]);
            setText("");
            setReplyTo(null);
            setComposerOpen(false);

            requestAnimationFrame(() => {
                listRef.current?.scrollTo({
                    top: listRef.current!.scrollHeight,
                    behavior: "smooth"
                });
            });
        } catch (e: any) {
            setErr(e?.message ?? "Failed to send");
        }
    }

    function openComposer() {
        if (!canPost) {
            setErr("Please login to send messages.");
            return;
        }
        setComposerOpen(true);
    }

    function closeComposer() {
        setComposerOpen(false);
        setReplyTo(null);
        setText("");
    }

    function getDisplayName(user?: { full_name?: string; email?: string; id?: number }) {
        return (
            user?.full_name ||
            user?.email?.split("@")[0] ||
            `User ${user?.id}`
        );
    }

    return (
        <div className="chat-hero">
            <div className="chat-hero-inner">
                <div className="chat-header">
                    <div>
                        <h2 className="chat-title">Campus Chat</h2>
                        <div className="chat-sub">A live global feed • reply to any message</div>
                    </div>
                </div>


                {err && <div style={{color: "crimson", padding: "8px 12px"}}>{err}</div>}

                <div className="chat-body" ref={listRef}>
                    {items.map((m) => {
                        const mine = myUserId != null && m.user?.id === myUserId;

                        return (
                            <div key={m.id} className={`bubble ${mine ? "me" : "other"}`}>
                                <div className="bubble-inner">

                                    {m.reply_to && (
                                        <div className="reply-preview">
                                            <div style={{fontSize: 11, opacity: 0.7}}>
                                                Reply to {getDisplayName(m.reply_to.user)}
                                            </div>
                                            <div>{m.reply_to.content}</div>
                                        </div>
                                    )}

                                    <div className="sender-line">
                                        {getDisplayName(m.user)}
                                    </div>

                                    <div className="message-text">{m.content}</div>

                                    <div className="meta">
                                        <button
                                            type="button"
                                            className="reply-btn"
                                            onClick={() => {
                                                setReplyTo(m);
                                                setComposerOpen(true);
                                            }}
                                            title="Reply"
                                        />
                                    </div>

                                </div>
                            </div>
                        );
                    })}
                </div>

                {replyTo && composerOpen && (
                    <div className="replying-mini">
                        <div style={{overflow: "hidden"}}>
                            <div style={{fontSize: 12, opacity: 0.7}}>
                                Replying to {getDisplayName(replyTo.user)}
                            </div>
                            <div style={{
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis"
                            }}>
                                {replyTo.content}
                            </div>
                        </div>
                        <button type="button" onClick={() => setReplyTo(null)}>
                            ✕
                        </button>
                    </div>
                )}

                {composerOpen && (
                    <div className="composer">
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Write a message..."
                        />

                        <div className="actions">
                            <button type="button" onClick={onSend} disabled={!canSend}>
                                Send
                            </button>
                            <button type="button" onClick={closeComposer}>
                                Close
                            </button>
                        </div>
                    </div>
                )}

            </div>
            {!composerOpen && (
                <button
                    className="fab"
                    type="button"
                    onClick={openComposer}
                    title="Write a message"
                >
                    +
                </button>
            )}
        </div>
    );
}