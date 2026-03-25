import {api} from "./client";

export type MatchRequest = {
    id: number;
    requester_user_id: number;
    target_user_id: number;
    status: "pending" | "accepted" | "declined" | "canceled";
    course?: string | null;
    topic?: string | null;
    requester_name?: string | null;
    target_name?: string | null;
};

export type MatchRequestCreate = {
    target_user_id: number;
    course?: string;
    topic?: string;
};

export function createMatchRequest(payload: MatchRequestCreate) {
    return api<MatchRequest>("/match-requests", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function listSent(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return api<MatchRequest[]>(`/match-requests/sent/me${qs}`, {method: "GET"});
}

export function listReceived(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return api<MatchRequest[]>(`/match-requests/received/me${qs}`, {method: "GET"});
}

export function respondToRequest(requestId: number, action: "accept" | "decline") {
    return api<MatchRequest>(`/match-requests/${requestId}/respond`, {
        method: "PATCH",
        body: JSON.stringify({action}),
    });
}

export function cancelRequest(requestId: number) {
    return api<MatchRequest>(`/match-requests/${requestId}/cancel`, {
        method: "PATCH",
        body: JSON.stringify({}),
    });
}

