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

export type CropCoords = {
    x: number;
    y: number;
    w: number;
    h: number;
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
    has_avatar?: boolean;
    crop_x?: number;
    crop_y?: number;
    crop_w?: number;
    crop_h?: number;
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

export function uploadAvatar(file: File, crop: CropCoords) {
    const form = new FormData();
    form.append("avatar", file);
    form.append("crop_x", String(crop.x));
    form.append("crop_y", String(crop.y));
    form.append("crop_w", String(crop.w));
    form.append("crop_h", String(crop.h));
    return apiMultipart<Profile>("/profiles/me/avatar", form);
}

export function recropAvatar(crop: CropCoords) {
    return api<Profile>("/profiles/me/avatar/recrop", {
        method: "POST",
        body: JSON.stringify({ crop_x: crop.x, crop_y: crop.y, crop_w: crop.w, crop_h: crop.h }),
    });
}

export function deleteAvatar() {
    return api<Profile>("/profiles/me/avatar", { method: "DELETE" });
}
