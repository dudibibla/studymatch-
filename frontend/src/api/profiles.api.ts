import {api} from "./client";

export type UserMini = {
    id: number;
    full_name: string;
    email: string;
};

export type UpsertProfilePayload = {
    institution: string;
    city?: string;
    degree_type: string;
    department: string;
    year_of_study: string;
    phone_number?: string | null;
    gender?: string | null;
};

export type Profile = UpsertProfilePayload & {
    id?: number; // לפעמים נוח, לא חובה אבל לרוב יש
    city?: string;
    cognitive_style?: number | null;
    communication_style?: number | null;
    social_style?: number | null;
    motivation_style?: number | null;

    // ✅ מגיע מהבקאנד אחרי התיקון
    user?: UserMini | null;

    // (אם תרצה גם user_id)
    user_id?: number;
};

export function upsertProfile(payload: UpsertProfilePayload) {
    return api<Profile>("/profiles/me", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function getProfile() {
    return api<Profile>("/profiles/me", {method: "GET"});
}
