import {useEffect, useMemo, useState} from "react";
import {getSuggestionsMe} from "../../api/suggestions.api";
import {Modal} from "../../components/ui/Modal";
import {createMatchRequest} from "../../api/matchRequests.api";
import {getToken} from "../../utils/storage";
import {useNavigate} from "react-router-dom";
import {isApiError} from "../../api/client";

type Candidate = {
    user_id: number;
    full_name?: string | null;
    institution?: string;
    city?: string;
    department?: string;
    year_of_study?: string;
    score?: number;
    ml_score?: number;
};

export function MatchesPage() {
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    const nav = useNavigate();

    const [candidates, setCandidates] = useState<Candidate[]>([]);

    // Modal state
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<Candidate | null>(null);
    const [course, setCourse] = useState("");
    const [topic, setTopic] = useState("");
    const [sending, setSending] = useState(false);
    const [sentTo, setSentTo] = useState<Record<number, "pending">>({});

    const token = getToken();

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

        getSuggestionsMe({limit: 10, same_institution: true, same_department: true})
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
    }, [token, nav]);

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
            setSelected(null);
        } catch (e: any) {
            if (isApiError(e)) {
                if (e.status === 401 || e.status === 403) {
                    // כדי שלא יישאר מודאל פתוח אם מעבירים ל-login
                    setOpen(false);
                    setSelected(null);
                    nav("/login");
                    return;
                }

                if (e.status === 409) {
                    // כבר קיימת בקשה פתוחה / כפילות → נסמן כ-pending ונמשיך רגיל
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

    if (!token) {
        return (
            <div>
                <h1>Matches</h1>
                <p>Please login first.</p>
            </div>
        );
    }

    return (
        <div>
            <h1>Matches</h1>

            {loading && <p>Loading suggestions...</p>}
            {err && <p style={{color: "crimson"}}>{err}</p>}

            <div
                style={{
                    display: "grid",
                    gap: 12,
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                }}
            >
                {candidates.map((c) => {
                    const already = sentTo[c.user_id];
                    return (
                        <div
                            key={c.user_id}
                            style={{border: "1px solid #e5e7eb", borderRadius: 12, padding: 12}}
                        >
                            <div style={{fontWeight: 800}}>
                                {c.full_name ? c.full_name : `User #${c.user_id}`}
                            </div>

                            <div style={{opacity: 0.8, marginTop: 4}}>
                                {c.institution ?? ""}
                                {c.city ? ` • ${c.city}` : ""}
                                {c.department ? ` • ${c.department}` : ""}
                                {c.year_of_study ? ` • Year ${c.year_of_study}` : ""}
                            </div>
                            <div style={{marginTop: 6, fontSize: 13, opacity: 0.8}}>
                                {c.score !== undefined && (
                                    <div>Score: {c.score.toFixed(2)}</div>
                                )}
                                {c.ml_score !== undefined && (
                                    <div>ML Score: {c.ml_score.toFixed(2)}</div>
                                )}
                            </div>

                            <div style={{marginTop: 10}}>
                                <button type="button" disabled={!!already} onClick={() => openModal(c)}>
                                    {already ? "Sent (Pending)" : "Send request"}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Modal open={open} title="Send match request" onClose={() => setOpen(false)}>
                {!selected ? null : (
                    <div style={{display: "grid", gap: 10}}>
                        <div style={{fontWeight: 700}}>
                            Candidate #{selected.user_id}
                            {titleLine ? (
                                <div style={{fontWeight: 400, opacity: 0.75}}>{titleLine}</div>
                            ) : null}
                            <div style={{fontSize: 12, opacity: 0.7}}>
                                The request will be sent to this candidate.
                            </div>
                        </div>

                        <label>
                            Course (required)
                            <input
                                value={course}
                                onChange={(e) => setCourse(e.target.value)}
                                placeholder="e.g. Databases / Algorithms / Calculus"
                            />
                        </label>

                        <label>
                            Topic (optional)
                            <input
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="e.g. Normalization / Graphs / Integrals"
                            />
                        </label>

                        <div style={{display: "flex", gap: 10, marginTop: 6}}>
                            <button type="button" disabled={!canSend || sending} onClick={onSend}>
                                {sending ? "Sending..." : "Send"}
                            </button>
                            <button type="button" onClick={() => setOpen(false)}>
                                Cancel
                            </button>
                        </div>

                        <div style={{fontSize: 12, opacity: 0.7}}>
                            Validation: course 2–60 chars, topic up to 80 chars.
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
