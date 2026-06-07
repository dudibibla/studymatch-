import {api} from "./client";

export type MatchSession = {
    id: number;
    match_request_id: number;
    status: string;
    proposed_time?: string | null;
    proposed_place?: string | null;
    requester_confirmed: boolean;
    target_confirmed: boolean;
    confirmed_at?: string | null;
    closed_at?: string | null;
    close_reason?: string | null;
    other_user_name?: string | null;
};

export type MatchSessionContact = {
    other_user_id: number;
    other_phone_number: string;
};

export type MySessionsSummary = {
    pending_count: number;
    has_pending: boolean;
};

export function createSession(match_request_id: number) {
    return api<MatchSession>("/match-sessions", {
        method: "POST",
        body: JSON.stringify({match_request_id}),
    });
}

/** ✅ NEW: no userId from frontend */
export function listMySessions(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return api<MatchSession[]>(`/match-sessions/me${qs}`, {method: "GET"});
}

export function getMySessionsSummary() {
    return api<MySessionsSummary>("/api/matching/my-sessions/summary/", {method: "GET"});
}

export function updateSession(
    sessionId: number,
    payload: { proposed_time?: string | null; proposed_place?: string | null }
) {
    return api<MatchSession>(`/match-sessions/${sessionId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

/** ✅ Use -me endpoints (no actor_user_id) */
export function confirmSessionMe(sessionId: number) {
    return api<MatchSession>(`/match-sessions/${sessionId}/confirm-me`, {
        method: "POST",
        body: JSON.stringify({}),
    });
}

export function declineProposalMe(sessionId: number) {
    return api<MatchSession>(`/match-sessions/${sessionId}/decline-proposal-me`, {
        method: "POST",
        body: JSON.stringify({}),
    });
}

export function closeSessionMe(sessionId: number, close_reason: string) {
    return api<MatchSession>(`/match-sessions/${sessionId}/close-me`, {
        method: "POST",
        body: JSON.stringify({close_reason}),
    });
}

/** ✅ Contact without actor_user_id param */
export function getSessionContact(sessionId: number) {
    return api<MatchSessionContact>(`/match-sessions/${sessionId}/contact`, {method: "GET"});
}
