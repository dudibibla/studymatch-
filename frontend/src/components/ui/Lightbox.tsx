import { useEffect } from "react";
import "./Lightbox.css";

type LightboxProps = {
    src: string;
    alt?: string;
    onClose: () => void;
};

export function Lightbox({ src, alt = "", onClose }: LightboxProps) {
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true">
            <button className="lightbox-close" onClick={onClose} aria-label="Close">✕</button>
            <img
                className="lightbox-img"
                src={src}
                alt={alt}
                onClick={(e) => e.stopPropagation()}
            />
        </div>
    );
}
