import styles from "./MatchCard.module.css";

type MatchCardProps = {
    user: {
        user_id?: number;
        full_name?: string | null;
        institution?: string;
        city?: string;
        department?: string;
        year_of_study?: string | number;
        final_score?: number;
        score?: number;
        ml_score?: number;
        avatar_url?: string | null;
        avatar_illustrated_url?: string | null;
    };
    disabled?: boolean;
    onAction?: () => void;
    onReject?: () => void;
};

export function MatchCard({user, disabled = false, onAction, onReject}: MatchCardProps) {
    const rawScore = user.final_score ?? user.ml_score ?? user.score ?? 0;
    const percent = Math.max(0, Math.min(100, Math.round(rawScore * 100)));
    const avatarSrc = user.avatar_illustrated_url ?? user.avatar_url ?? null;

    return (
        <article className={`${styles.card} illu-card ${disabled ? styles.disabled : ""}`}>
            <div className={styles.imageArea}>
                <div
                    className={styles.scoreBadge}
                    title={`${percent}% compatibility — based on learning style, study habits, and field of study`}
                    aria-label={`Compatibility score: ${percent}%`}
                    role="img"
                >
                    <svg
                        className={styles.scoreRing}
                        viewBox="0 0 74 46"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                    >
                        <rect
                            className={styles.scoreProgress}
                            x="1.5"
                            y="1.5"
                            width="71"
                            height="43"
                            rx="15"
                            ry="15"
                            pathLength={100}
                            style={{strokeDashoffset: 100 - percent}}
                        />
                    </svg>
                    <span className={styles.scoreValue}>{percent}%</span>
                </div>

                {avatarSrc ? (
                    <img
                        className={styles.cardAvatar}
                        src={avatarSrc}
                        alt={user.full_name ?? ""}
                        draggable={false}
                    />
                ) : (
                    <div className={styles.cartoonFace}>
                        <div className={styles.hair}/>
                        <div className={styles.face}>
                            <span className={styles.eyeLeft}/>
                            <span className={styles.eyeRight}/>
                            <span className={styles.smile}/>
                        </div>
                        <div className={styles.body}/>
                    </div>
                )}
            </div>

            <div className={styles.content}>
                <h2 className={`${styles.name} illu-title`}>
                    {user.full_name ?? `User #${user.user_id ?? ""}`}
                    <span className={styles.verify}>✓</span>
                </h2>

                <p className={`${styles.meta} illu-text`}>
                    {user.institution ?? "Unknown"}
                    {user.city ? ` • ${user.city}` : ""}
                </p>

                <p className={styles.details}>
                    {user.department ?? "Unknown"} • Year {user.year_of_study ?? "-"}
                </p>

                <div className={styles.actions}>
                    <button
                        className={`${styles.rejectBtn} illu-button`}
                        type="button"
                        disabled={disabled}
                        onClick={onReject}
                    >
                        ×
                    </button>

                    <button
                        className={`${styles.likeBtn} illu-button`}
                        type="button"
                        disabled={disabled}
                        onClick={onAction}
                    >
                        ♥
                    </button>
                </div>
            </div>
        </article>
    );
}
