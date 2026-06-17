import { useCallback, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area } from "react-easy-crop";
import "./AvatarCropperModal.css";

type Props = {
    onConfirm: (file: File, crop: { x: number; y: number; w: number; h: number }) => void;
    onClose: () => void;
    uploading?: boolean;
    error?: string | null;
};

export function AvatarCropperModal({ onConfirm, onClose, uploading = false, error }: Props) {
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedArea, setCroppedArea] = useState<Area | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const f = e.target.files?.[0];
        if (!f) return;
        setFile(f);
        const url = URL.createObjectURL(f);
        setImageSrc(url);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedArea(null);
    }

    const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
        setCroppedArea(croppedAreaPixels);
    }, []);

    function handleConfirm() {
        if (!file || !croppedArea || !imageSrc) return;
        const img = new Image();
        img.onload = () => {
            const w = img.naturalWidth;
            const h = img.naturalHeight;
            onConfirm(file, {
                x: croppedArea.x / w,
                y: croppedArea.y / h,
                w: croppedArea.width / w,
                h: croppedArea.height / h,
            });
        };
        img.src = imageSrc;
    }

    return (
        <div className="acm-backdrop" onClick={onClose}>
            <div className="acm-modal" onClick={(e) => e.stopPropagation()}>
                <div className="acm-header">
                    <span>Edit profile photo</span>
                    <button className="acm-close" onClick={onClose}>✕</button>
                </div>

                {!imageSrc ? (
                    <div className="acm-pick">
                        <p>Choose a photo from your device.</p>
                        <button
                            type="button"
                            className="acm-pick-btn"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            Choose photo
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            style={{ display: "none" }}
                            onChange={onFileChange}
                        />
                    </div>
                ) : (
                    <>
                        <div className="acm-crop-area">
                            <Cropper
                                image={imageSrc}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                cropShape="round"
                                showGrid={false}
                                onCropChange={setCrop}
                                onZoomChange={setZoom}
                                onCropComplete={onCropComplete}
                            />
                        </div>

                        <div className="acm-zoom-row">
                            <span className="acm-zoom-label">Zoom</span>
                            <input
                                type="range"
                                min={1}
                                max={3}
                                step={0.01}
                                value={zoom}
                                onChange={(e) => setZoom(Number(e.target.value))}
                                className="acm-zoom-slider"
                            />
                        </div>

                        {error && <div className="acm-error">{error}</div>}

                        <div className="acm-actions">
                            <button
                                type="button"
                                className="acm-change-btn"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                            >
                                Change photo
                            </button>
                            <button
                                type="button"
                                className="acm-confirm-btn"
                                onClick={handleConfirm}
                                disabled={uploading || !croppedArea}
                            >
                                {uploading ? "Saving..." : "Save"}
                            </button>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            style={{ display: "none" }}
                            onChange={onFileChange}
                        />
                    </>
                )}
            </div>
        </div>
    );
}
