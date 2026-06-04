import {useEffect, useMemo, useState} from "react";
import {getUserId} from "../../utils/storage";
import {Modal} from "../../components/ui/Modal";
import {useNavigate} from "react-router-dom";
import {isApiError} from "../../api/client";
import "./StatusPage.css";

import {
    cancelRequest,
    listReceived,
    listSent,
    respondToRequest,
    type MatchRequest,
} from "../../api/matchRequests.api";

import {
    listMySessions,
    updateSession,
    confirmSessionMe,
    declineProposalMe,
    closeSessionMe,
    getSessionContact,
    type MatchSession,
} from "../../api/matchSessions.api";

import {
    createFeedback,
    getFeedbackForSession,
    type SessionFeedback,
} from "../../api/sessionFeedback.api";

export function StatusPage() {
    const userIdMaybe = getUserId();
    const nav = useNavigate();

    const [sent, setSent] = useState<MatchRequest[]>([]);
    const [received, setReceived] = useState<MatchRequest[]>([]);
    const [sessions, setSessions] = useState<MatchSession[]>([]);

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    // inputs per session (proposal)
    const [proposal, setProposal] = useState<
        Record<number, { time: string; place: string }>
    >({});

    // feedback modal
    const [fbOpen, setFbOpen] = useState(false);
    const [fbSessionId, setFbSessionId] = useState<number | null>(null);
    const [fbExisting, setFbExisting] = useState<SessionFeedback[] | null>(null);
    const [rating, setRating] = useState(5);
    const [tagSet, setTagSet] = useState<{
        traits: boolean;
        department: boolean;
        year: boolean;
        institution: boolean;
    }>({
        traits: false,
        department: false,
        year: false,
        institution: false,
    });

    const [comment, setComment] = useState("");

    const requestsById = useMemo(() => {
        const m = new Map<number, MatchRequest>();
        for (const r of sent) m.set(r.id, r);
        for (const r of received) m.set(r.id, r);
        return m;
    }, [sent, received]);

    useEffect(() => {
        if (!userIdMaybe) return;
        void load();

        const t = setInterval(() => {
            if (document.visibilityState === "visible") load();
        }, 10000);

        return () => clearInterval(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userIdMaybe]);

    if (!userIdMaybe) {
        return (
            <div className="status-page">
                <div>
                    <h1>Status</h1>
                    <p>Please login first.</p>
                </div>
            </div>
        );
    }

    const userId = userIdMaybe;

    const myFeedback =
        fbExisting?.find((f) => f.from_user_id === userId) ?? null;

    const toLocalInput = (iso?: string | null) => {
        if (!iso) return "";
        const d = new Date(iso);
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
            d.getDate()
        )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    function formatTime(iso?: string | null) {
        if (!iso) return "-";

        const d = new Date(iso);

        return d.toLocaleString(undefined, {
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    // ✅ שם "המשתתף השני" עבור Session לפי match_request_id
    function otherNameForSession(s: MatchSession): string | null {
        const req = requestsById.get(s.match_request_id);
        if (!req) return null;

        const iAmRequester = req.requester_user_id === userId;
        return iAmRequester ? (req.target_name ?? null) : (req.requester_name ?? null);
    }

    // ✅ handler אחיד לשגיאות (הכי קריטי)
    function handleApiError(e: any, fallbackMsg: string) {
        if (isApiError(e)) {
            if (e.status === 401 || e.status === 403) {
                nav("/login");
                return true;
            }
        }
        setErr(e?.message ?? fallbackMsg);
        return false;
    }

    async function load() {
        setLoading(true);
        setErr(null);
        try {
            const [s, r, sess] = await Promise.all([
                listSent(),
                listReceived(),
                listMySessions(),
            ]);
            setSent(s);
            setReceived(r);
            setSessions(sess);

            // init proposal inputs
            setProposal((prev) => {
                const next = {...prev};
                for (const ss of sess) {
                    if (!next[ss.id]) {
                        next[ss.id] = {
                            time: toLocalInput(ss.proposed_time),
                            place: ss.proposed_place ?? "",
                        };
                    } else {
                        next[ss.id] = {
                            time: next[ss.id].time || toLocalInput(ss.proposed_time),
                            place: ss.proposed_place ?? next[ss.id].place ?? "",
                        };
                    }
                }
                return next;
            });
        } catch (e: any) {
            handleApiError(e, "Failed to load status");
        } finally {
            setLoading(false);
        }
    }

    async function onCancel(reqId: number) {
        setErr(null);
        try {
            await cancelRequest(reqId);
            await load();
        } catch (e: any) {
            handleApiError(e, "Cancel failed");
        }
    }

    async function onRespond(reqId: number, action: "accept" | "decline") {
        setErr(null);
        try {
            await respondToRequest(reqId, action);
            await load();
        } catch (e: any) {
            handleApiError(e, "Respond failed");
        }
    }

    // --- Sessions actions ---
    async function onUpdateSession(sessionId: number) {
        setErr(null);
        try {
            const p = proposal[sessionId] ?? {time: "", place: ""};
            const proposed_time = p.time ? new Date(p.time).toISOString() : null;
            const proposed_place = p.place || null;
            await updateSession(sessionId, {proposed_time, proposed_place});
            await load();
        } catch (e: any) {
            handleApiError(e, "Update session failed");
        }
    }

    async function onConfirmSession(sessionId: number) {
        setErr(null);
        try {
            await confirmSessionMe(sessionId);
            await load();
        } catch (e: any) {
            handleApiError(e, "Confirm failed");
        }
    }

    async function onDeclineProposal(sessionId: number) {
        setErr(null);
        try {
            await declineProposalMe(sessionId);
            await load();
        } catch (e: any) {
            handleApiError(e, "Decline proposal failed");
        }
    }

    async function onCloseSession(sessionId: number) {
        setErr(null);
        try {
            await closeSessionMe(sessionId, "completed");
            await load();
        } catch (e: any) {
            handleApiError(e, "Close failed");
        }
    }

    function openFeedback(sessionId: number) {
        setFbSessionId(sessionId);
        setFbExisting(null);
        setRating(5);
        setTagSet({traits: false, department: false, year: false, institution: false});
        setComment("");
        setFbOpen(true);

        void (async () => {
            try {
                const fb = await getFeedbackForSession(sessionId);
                setFbExisting(fb);
            } catch (e: any) {
                // גם פה אם לא מחובר - להעיף ל-login
                if (isApiError(e) && (e.status === 401 || e.status === 403)) {
                    setFbOpen(false);
                    nav("/login");
                    return;
                }
                setFbExisting([]);
            }
        })();
    }

    async function submitFeedback() {
        if (!fbSessionId) return;

        const session = sessions.find((s) => s.id === fbSessionId);
        const req = requestsById.get(session?.match_request_id ?? -1);

        if (!req) {
            setErr("Cannot submit feedback: match_request not found in status lists.");
            return;
        }

        const otherUserId =
            req.requester_user_id === userId ? req.target_user_id : req.requester_user_id;

        // ✅ בניית CSV מה-checkboxes
        const tagsCsv = (Object.entries(tagSet) as [string, boolean][])
            .filter(([, v]) => v)
            .map(([k]) => k)
            .join(",");

        try {
            await createFeedback({
                session_id: fbSessionId,
                to_user_id: otherUserId,
                rating,
                tags: tagsCsv || undefined,
                comment: comment.trim() || undefined,
            });

            const fb = await getFeedbackForSession(fbSessionId);
            setFbExisting(fb);
            await load();
        } catch (e: any) {
            if (isApiError(e) && (e.status === 401 || e.status === 403)) {
                setFbOpen(false);
                nav("/login");
                return;
            }
            setErr(e?.message ?? "Submit feedback failed");
        }
    }

    async function onWhatsApp(sessionId: number) {
        setErr(null);
        try {
            const data = await getSessionContact(sessionId);

            const raw = data.other_phone_number ?? "";
            const clean = raw.replace(/[^\d]/g, "");
            if (!clean) {
                setErr("Phone number is missing");
                return;
            }

            window.open(`https://wa.me/${clean}`, "_blank");
        } catch (e: any) {
            if (isApiError(e)) {
                if (e.status === 401 || e.status === 403) {
                    nav("/login");
                    return;
                }
                if (e.status === 409) {
                    // אם השרת חסם (למשל כי session closed) — הודעה ידידותית
                    setErr("WhatsApp is not available for this session (it may be closed).");
                    return;
                }
            }
            setErr(e?.message ?? "Could not open WhatsApp");
        }
    }

    const openOrConfirmed = sessions.filter(
        (s) => s.status === "open" || s.status === "confirmed"
    );
    const closed = sessions.filter((s) => s.status === "closed");

    return (
        <div className="status-page">
            <div style={{display: "grid", gap: 16}}>
                <h1>Status</h1>

                <button type="button" onClick={() => void load()}>
                    Refresh
                </button>

                {loading && <p>Loading...</p>}
                {err && <p style={{color: "crimson"}}>{err}</p>}

                {/* Sent */}
                <section style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 12}}>
                    <h2 style={{marginTop: 0}}>Sent requests</h2>

                    {sent.length === 0 ? (
                        <p style={{opacity: 0.8}}>No sent requests.</p>
                    ) : (
                        <div style={{display: "grid", gap: 10}}>
                            {sent.map((r) => (
                                <div
                                    key={r.id}
                                    style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 10}}
                                >
                                    <div style={{fontWeight: 800}}>
                                        {r.target_name ?? `User #${r.target_user_id}`}{" "}
                                        <span style={{opacity: 0.7}}>({r.status})</span>
                                    </div>

                                    <div style={{opacity: 0.85, marginTop: 4}}>
                                        Course: {r.course ?? "-"} {r.topic ? `• Topic: ${r.topic}` : ""}
                                    </div>

                                    <div style={{marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap"}}>
                                        <button
                                            type="button"
                                            disabled={r.status !== "pending"}
                                            onClick={() => onCancel(r.id)}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Received */}
                <section style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 12}}>
                    <h2 style={{marginTop: 0}}>Received requests</h2>

                    {received.length === 0 ? (
                        <p style={{opacity: 0.8}}>No received requests.</p>
                    ) : (
                        <div style={{display: "grid", gap: 10}}>
                            {received.map((r) => (
                                <div
                                    key={r.id}
                                    style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 10}}
                                >
                                    <div style={{fontWeight: 800}}>
                                        {r.requester_name ?? `User #${r.requester_user_id}`}{" "}
                                        <span style={{opacity: 0.7}}>({r.status})</span>
                                    </div>

                                    <div style={{opacity: 0.85, marginTop: 4}}>
                                        Course: {r.course ?? "-"} {r.topic ? `• Topic: ${r.topic}` : ""}
                                    </div>

                                    <div style={{marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap"}}>
                                        <button
                                            type="button"
                                            disabled={r.status !== "pending"}
                                            onClick={() => onRespond(r.id, "accept")}
                                        >
                                            Accept
                                        </button>
                                        <button
                                            type="button"
                                            disabled={r.status !== "pending"}
                                            onClick={() => onRespond(r.id, "decline")}
                                        >
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Sessions */}
                <section style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 12}}>
                    <h2 style={{marginTop: 0}}>Sessions</h2>

                    {sessions.length === 0 ? (
                        <p style={{opacity: 0.8}}>No sessions yet.</p>
                    ) : (
                        <div style={{display: "grid", gap: 10}}>
                            {openOrConfirmed.map((s) => {
                                const hasProposal = !!s.proposed_time && !!s.proposed_place;

                                return (
                                    <div
                                        key={s.id}
                                        style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 10}}
                                    >
                                        <div style={{fontWeight: 800}}>
                                            {otherNameForSession(s) ?? `Session #${s.id}`}{" "}
                                            <span style={{opacity: 0.7}}>({s.status})</span>
                                        </div>

                                        {/* ✅ Badge קטן */}
                                        {s.status === "confirmed" ? (
                                            <div style={{marginTop: 6, fontSize: 12, fontWeight: 700}}>
                                                ✅ Meeting confirmed
                                            </div>
                                        ) : s.status === "open" && hasProposal ? (
                                            <div style={{marginTop: 6, fontSize: 12, fontWeight: 600, opacity: 0.85}}>
                                                ⏳ Proposal ready — waiting for confirmations
                                            </div>
                                        ) : (
                                            <div style={{marginTop: 6, fontSize: 12, opacity: 0.75}}>
                                                ✍️ Set a time and place to confirm
                                            </div>
                                        )}

                                        {s.proposed_time && (
                                            <div style={{marginTop: 6, opacity: 0.85}}>
                                                Time: {formatTime(s.proposed_time)}
                                            </div>
                                        )}

                                        {s.proposed_place && (
                                            <div style={{opacity: 0.85}}>
                                                Place: {s.proposed_place}
                                            </div>
                                        )}

                                        <div style={{opacity: 0.85, marginTop: 4}}>
                                            match_request_id: {s.match_request_id}
                                        </div>

                                        <div style={{marginTop: 10, display: "grid", gap: 8}}>
                                            <label style={{display: "grid", gap: 4}}>
                                                <span>Proposed time</span>
                                                <input
                                                    type="datetime-local"
                                                    value={proposal[s.id]?.time ?? ""}
                                                    onChange={(e) =>
                                                        setProposal((p) => ({
                                                            ...p,
                                                            [s.id]: {time: e.target.value, place: p[s.id]?.place ?? ""},
                                                        }))
                                                    }
                                                />
                                            </label>

                                            <label style={{display: "grid", gap: 4}}>
                                                <span>Proposed place</span>
                                                <input
                                                    type="text"
                                                    value={proposal[s.id]?.place ?? ""}
                                                    onChange={(e) =>
                                                        setProposal((p) => ({
                                                            ...p,
                                                            [s.id]: {time: p[s.id]?.time ?? "", place: e.target.value},
                                                        }))
                                                    }
                                                />
                                            </label>
                                        </div>

                                        <div style={{marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap"}}>
                                            <button
                                                type="button"
                                                disabled={s.status === "closed"}
                                                onClick={() => onUpdateSession(s.id)}
                                            >
                                                Update proposal
                                            </button>

                                            <button
                                                type="button"
                                                disabled={!hasProposal || s.status === "closed"}
                                                onClick={() => onConfirmSession(s.id)}
                                            >
                                                Confirm
                                            </button>

                                            <button
                                                type="button"
                                                disabled={!hasProposal || s.status === "closed"}
                                                onClick={() => onDeclineProposal(s.id)}
                                            >
                                                Decline proposal
                                            </button>

                                            <button
                                                type="button"
                                                disabled={s.status !== "confirmed"}
                                                onClick={() => onCloseSession(s.id)}
                                            >
                                                Close
                                            </button>
                                        </div>

                                        {(s.status === "open" || s.status === "confirmed") && (
                                            <button type="button" onClick={() => void onWhatsApp(s.id)}>
                                                WhatsApp
                                            </button>
                                        )}
                                    </div>
                                );
                            })}

                            {closed.length > 0 && (
                                <>
                                    <h3 style={{margin: "12px 0 0"}}>Closed sessions</h3>
                                    {closed.map((s) => (
                                        <div
                                            key={s.id}
                                            style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 10}}
                                        >
                                            <div style={{fontWeight: 800}}>
                                                {otherNameForSession(s) ?? `Session #${s.id}`}{" "}
                                                <span style={{opacity: 0.7}}>(closed)</span>
                                            </div>

                                            <div style={{opacity: 0.85, marginTop: 4}}>
                                                close_reason: {s.close_reason ?? "-"}
                                            </div>

                                            <div style={{marginTop: 8, display: "flex", gap: 8}}>
                                                <button type="button" onClick={() => openFeedback(s.id)}>
                                                    Add / View feedback
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </>
                            )}
                        </div>
                    )}
                </section>

                <Modal
                    open={fbOpen}
                    title={`Session Feedback${fbSessionId ? ` #${fbSessionId}` : ""}`}
                    onClose={() => setFbOpen(false)}
                >
                    {fbExisting === null ? (
                        <p>Loading feedback...</p>
                    ) : (
                        <>
                            {fbExisting.length > 0 && (
                                <div style={{display: "grid", gap: 8, marginBottom: 12}}>
                                    <div style={{fontWeight: 800}}>Existing feedback:</div>
                                    {fbExisting.map((f) => (
                                        <div
                                            key={f.id}
                                            style={{border: "1px solid #e5e7eb", borderRadius: 10, padding: 10}}
                                        >
                                            <div>
                                                from {f.from_user_id} → to {f.to_user_id} • rating: {f.rating}
                                            </div>
                                            {f.tags && <div style={{opacity: 0.8}}>tags: {f.tags}</div>}
                                            {f.comment && <div style={{opacity: 0.8}}>comment: {f.comment}</div>}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {myFeedback ? (
                                <div
                                    style={{
                                        marginTop: 12,
                                        padding: 10,
                                        border: "1px solid #e5e7eb",
                                        borderRadius: 10,
                                    }}
                                >
                                    <div style={{fontWeight: 700}}>
                                        You already submitted feedback.
                                    </div>
                                    <div>Rating: {myFeedback.rating}</div>
                                    {myFeedback.tags && <div>Tags: {myFeedback.tags}</div>}
                                    {myFeedback.comment && <div>Comment: {myFeedback.comment}</div>}
                                </div>
                            ) : (
                                <div style={{display: "grid", gap: 10}}>
                                    <label style={{display: "grid", gap: 4}}>
                                        <span>Rating (1-5)</span>
                                        <input
                                            type="number"
                                            min={1}
                                            max={5}
                                            value={rating}
                                            onChange={(e) => setRating(Number(e.target.value))}
                                        />
                                    </label>

                                    <div style={{display: "grid", gap: 8}}>
                                        <div style={{fontWeight: 600}}>What affected the match?</div>

                                        <label style={{display: "flex", alignItems: "center", gap: 8}}>
                                            <input
                                                type="checkbox"
                                                checked={tagSet.traits}
                                                onChange={(e) =>
                                                    setTagSet((prev) => ({
                                                        ...prev,
                                                        traits: e.target.checked,
                                                    }))
                                                }
                                            />
                                            Personality
                                        </label>

                                        <label style={{display: "flex", alignItems: "center", gap: 8}}>
                                            <input
                                                type="checkbox"
                                                checked={tagSet.department}
                                                onChange={(e) =>
                                                    setTagSet((prev) => ({
                                                        ...prev,
                                                        department: e.target.checked,
                                                    }))
                                                }
                                            />
                                            Department
                                        </label>

                                        <label style={{display: "flex", alignItems: "center", gap: 8}}>
                                            <input
                                                type="checkbox"
                                                checked={tagSet.year}
                                                onChange={(e) =>
                                                    setTagSet((prev) => ({
                                                        ...prev,
                                                        year: e.target.checked,
                                                    }))
                                                }
                                            />
                                            Study Year
                                        </label>

                                        <label style={{display: "flex", alignItems: "center", gap: 8}}>
                                            <input
                                                type="checkbox"
                                                checked={tagSet.institution}
                                                onChange={(e) =>
                                                    setTagSet((prev) => ({
                                                        ...prev,
                                                        institution: e.target.checked,
                                                    }))
                                                }
                                            />
                                            Institution
                                        </label>
                                    </div>

                                    <label style={{display: "grid", gap: 4}}>
                                        <span>Comment (optional)</span>
                                        <textarea
                                            rows={3}
                                            value={comment}
                                            onChange={(e) => setComment(e.target.value)}
                                        />
                                    </label>

                                    <button type="button" onClick={() => void submitFeedback()}>
                                        Submit feedback
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </Modal>
            </div>
        </div>
    );
}
