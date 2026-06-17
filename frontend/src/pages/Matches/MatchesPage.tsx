import {useEffect, useMemo, useRef, useState} from "react";
import "./MatchesPage.css";
import {useNavigate} from "react-router-dom";

import {dismissSuggestion, getSuggestionsMe} from "../../api/suggestions.api";
import {createMatchRequest} from "../../api/matchRequests.api";
import {isApiError} from "../../api/client";
import {getToken} from "../../utils/storage";

import {Modal} from "../../components/ui/Modal";
import {MatchCard} from "../../components/matches/MatchCard";

type Candidate = {
    user_id: number;
    full_name?: string | null;
    institution?: string;
    city?: string;
    department?: string;
    year_of_study?: string;
    score?: number;
    ml_score?: number;
    final_score?: number;
    avatar_url?: string | null;
    avatar_illustrated_url?: string | null;
};

export function MatchesPage() {
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    const nav = useNavigate();

    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [limit, setLimit] = useState(20);
    const [search, setSearch] = useState("");

    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<Candidate | null>(null);
    const [course, setCourse] = useState("");
    const [topic, setTopic] = useState("");
    const [sending, setSending] = useState(false);
    const [sentTo, setSentTo] = useState<Record<number, "pending">>({});
    const [toast, setToast] = useState<string | null>(null);

    // Deferred dismissal: removing a card waits a few seconds before hitting the
    // server, so the user can Undo a mis-tap (Tinder-style).
    const [undo, setUndo] = useState<{ candidate: Candidate; index: number } | null>(null);
    const undoTimerRef = useRef<number | null>(null);
    const undoRef = useRef<{ candidate: Candidate; index: number } | null>(null);

    const token = getToken();

    const filteredCandidates = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return candidates;
        return candidates.filter((c) =>
            [c.full_name, c.institution, c.city, c.department]
                .some((field) => field?.toLowerCase().includes(q))
        );
    }, [candidates, search]);

    const courseTrimmed = course.trim();
    const topicTrimmed = topic.trim();

    const canSend =
        courseTrimmed.length >= 2 &&
        courseTrimmed.length <= 60 &&
        topicTrimmed.length <= 80;

    const titleLine = useMemo(() => {
        if (!selected) return "";
        const parts = [
            selected.year_of_study ? `Year ${selected.year_of_study}` : null,
            selected.department ?? null,
        ].filter(Boolean);
        return parts.join(" • ");
    }, [selected]);

    useEffect(() => {
        if (!token) return;

        setLoading(true);
        setErr(null);

        getSuggestionsMe({limit})
            .then((data: any) => {
                setCandidates((data?.results ?? []) as Candidate[]);
            })
            .catch((e: any) => {
                if (isApiError(e)) {
                    if (e.status === 401 || e.status === 403) {
                        nav("/login");
                        return;
                    }
                    if (e.status === 404) {
                        nav("/me");
                        return;
                    }
                    if (e.status === 409) {
                        nav("/questionnaire");
                        return;
                    }
                }
                setErr(e?.message ?? "Failed to load suggestions");
            })
            .finally(() => setLoading(false));
    }, [token, nav, limit]);

    function openModal(c: Candidate) {
        setSelected(c);
        setCourse("");
        setTopic("");
        setOpen(true);
    }

    async function onSend() {
        if (!token || !selected) return;
        setErr(null);
        if (!canSend) return;

        try {
            setSending(true);

            await createMatchRequest({
                target_user_id: selected.user_id,
                course: courseTrimmed,
                topic: topicTrimmed ? topicTrimmed : undefined,
            });

            setSentTo((prev) => ({...prev, [selected.user_id]: "pending"}));
            setOpen(false);
            const name = selected.full_name ?? `User #${selected.user_id}`;
            setToast(`Match request sent to ${name}! ♥`);
            setTimeout(() => setToast(null), 3500);
            setSelected(null);
        } catch (e: any) {
            if (isApiError(e)) {
                if (e.status === 401 || e.status === 403) {
                    setOpen(false);
                    setSelected(null);
                    nav("/login");
                    return;
                }

                if (e.status === 409) {
                    setSentTo((prev) => ({...prev, [selected.user_id]: "pending"}));
                    setOpen(false);
                    setSelected(null);
                    return;
                }
            }

            setErr(e?.message ?? "Failed to send request");
        } finally {
            setSending(false);
        }
    }

    function commitDismiss(userId: number) {
        dismissSuggestion(userId).catch(() => {});
    }

    function flushPendingDismiss() {
        if (undoTimerRef.current != null) {
            window.clearTimeout(undoTimerRef.current);
            undoTimerRef.current = null;
        }
        if (undoRef.current) {
            commitDismiss(undoRef.current.candidate.user_id);
            undoRef.current = null;
        }
    }

    function onReject(c: Candidate) {
        // Any previously dismissed card that's still "undoable" is now committed.
        flushPendingDismiss();

        const index = candidates.findIndex((x) => x.user_id === c.user_id);
        setCandidates((prev) => prev.filter((x) => x.user_id !== c.user_id));

        const entry = { candidate: c, index: index < 0 ? candidates.length : index };
        undoRef.current = entry;
        setUndo(entry);

        undoTimerRef.current = window.setTimeout(() => {
            commitDismiss(c.user_id);
            undoRef.current = null;
            undoTimerRef.current = null;
            setUndo(null);
        }, 5000);
    }

    function onUndo() {
        if (undoTimerRef.current != null) {
            window.clearTimeout(undoTimerRef.current);
            undoTimerRef.current = null;
        }
        const entry = undoRef.current;
        undoRef.current = null;
        setUndo(null);
        if (!entry) return;
        setCandidates((prev) => {
            const next = [...prev];
            next.splice(Math.min(entry.index, next.length), 0, entry.candidate);
            return next;
        });
    }

    // Commit any pending dismissal if the user navigates away before it expires.
    useEffect(() => {
        return () => {
            if (undoTimerRef.current != null) {
                window.clearTimeout(undoTimerRef.current);
            }
            if (undoRef.current) {
                dismissSuggestion(undoRef.current.candidate.user_id).catch(() => {});
            }
        };
    }, []);

    if (!token) {
        return (
            <div>
                <h1>Matches</h1>
                <p>Please login first.</p>
            </div>
        );
    }

    return (
        <div className="matches-page">
            <section className="matches-shell">
                <div className="matches-header">
                    <div>
                        <h1>Top Matches for You</h1>
                        <p>Students who fit your study style and goals</p>
                    </div>
                    <button className="see-all-btn" type="button" onClick={() => setLimit(limit === 20 ? 100 : 20)}>
                        {limit === 20 ? 'See all →' : '← See less'}
                    </button>
                </div>

                <div className="matches-search-wrap">
                    <input
                        className="matches-search"
                        type="search"
                        placeholder="Search by name, department, city…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {loading && <p className="matches-state">Loading suggestions...</p>}
                {err && <p className="matches-error">{err}</p>}

                {!loading && !err && candidates.length === 0 && (
                    <div className="matches-empty">
                        <h2>No matches yet</h2>
                        <p>
                            We're still looking for students who match your study style.
                            Make sure your profile and questionnaire are complete to improve results.
                        </p>
                        <a href="/me" className="matches-empty__cta">Complete my profile →</a>
                    </div>
                )}

                {!loading && !err && candidates.length > 0 && filteredCandidates.length === 0 && (
                    <p className="matches-state">No results for "{search}"</p>
                )}

                <div className="matches-grid">
                    {filteredCandidates.map((c) => {
                        const already = sentTo[c.user_id];

                        return (
                            <MatchCard
                                key={c.user_id}
                                user={c}
                                disabled={!!already}
                                onAction={() => {
                                    if (!already) openModal(c);
                                }}
                                onReject={() => onReject(c)}
                            />
                        );
                    })}
                </div>
            </section>

            {toast && <div className="matches-toast">{toast}</div>}

            {undo && (
                <div className="matches-toast matches-toast--undo">
                    <span>Removed {undo.candidate.full_name ?? "candidate"}</span>
                    <button type="button" className="matches-undo-btn" onClick={onUndo}>
                        Undo
                    </button>
                </div>
            )}

            <Modal open={open} title="Send match request" onClose={() => setOpen(false)}>
                {!selected ? null : (
                    <div style={{display: "grid", gap: 10}}>
                        <div style={{fontWeight: 700}}>
                            {selected.full_name ?? `User #${selected.user_id}`}
                            {titleLine ? (
                                <div style={{fontWeight: 400, opacity: 0.75}}>{titleLine}</div>
                            ) : null}
                        </div>

                        <label>
                            Course (required)
                            <input
                                value={course}
                                onChange={(e) => setCourse(e.target.value)}
                                placeholder="e.g. Databases / Algorithms"
                            />
                        </label>

                        <label>
                            Topic (optional)
                            <input
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="e.g. Graphs / Normalization"
                            />
                        </label>

                        <div style={{display: "flex", gap: 10}}>
                            <button type="button" disabled={!canSend || sending} onClick={onSend}>
                                {sending ? "Sending..." : "Send"}
                            </button>
                            <button type="button" onClick={() => setOpen(false)}>
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}