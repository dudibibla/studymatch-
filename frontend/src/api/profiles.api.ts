import {api, apiMultipart} from "./client";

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
    id?: number;
    city?: string;
    cognitive_style?: number | null;
    communication_style?: number | null;
    social_style?: number | null;
    motivation_style?: number | null;
    user?: UserMini | null;
    user_id?: number;
    avatar_url?: string | null;
    avatar_illustrated_url?: string | null;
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

export function uploadAvatar(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    return apiMultipart<Profile>("/profiles/me/avatar", form);
}

export function deleteAvatar() {
    return api<Profile>("/profiles/me/avatar", { method: "DELETE" });
}
