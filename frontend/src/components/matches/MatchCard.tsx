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
    };
    disabled?: boolean;
    onAction?: () => void;
};

export function MatchCard({user, disabled = false, onAction}: MatchCardProps) {
    const rawScore = user.final_score ?? user.ml_score ?? user.score ?? 0;
    const percent = Math.max(0, Math.min(100, Math.round(rawScore * 100)));

    return (
        <article className={`${styles.card} illu-card ${disabled ? styles.disabled : ""}`}>
            <div className={styles.imageArea}>
                <div className={styles.scoreBadge}>{percent}%</div>

                <div className={styles.cartoonFace}>
                    <div className={styles.hair}/>
                    <div className={styles.face}>
                        <span className={styles.eyeLeft}/>
                        <span className={styles.eyeRight}/>
                        <span className={styles.smile}/>
                    </div>
                    <div className={styles.body}/>
                </div>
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

                <div className={styles.tags}>
                    <span>Study</span>
                    <span>Similar Style</span>
                    <span>Goals</span>
                </div>

                <div className={styles.actions}>
                    <button
                        className={`${styles.rejectBtn} illu-button`}
                        type="button"
                        disabled={disabled}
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