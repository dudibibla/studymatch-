import { useState, useEffect, useCallback } from "react";
import "./AccessibilityMenu.css";

type A11yState = {
  fontSize: number;
  highContrast: boolean;
  grayscale: boolean;
  underlineLinks: boolean;
  largerCursor: boolean;
};

const DEFAULT: A11yState = {
  fontSize: 100,
  highContrast: false,
  grayscale: false,
  underlineLinks: false,
  largerCursor: false,
};

const STORAGE_KEY = "a11y_prefs";

function load(): A11yState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

function applyToDOM(state: A11yState) {
  document.documentElement.style.fontSize = `${state.fontSize}%`;

  const cls = document.body.classList;
  state.highContrast ? cls.add("a11y-high-contrast") : cls.remove("a11y-high-contrast");
  state.grayscale ? cls.add("a11y-grayscale") : cls.remove("a11y-grayscale");
  state.underlineLinks ? cls.add("a11y-underline-links") : cls.remove("a11y-underline-links");
  state.largerCursor ? cls.add("a11y-larger-cursor") : cls.remove("a11y-larger-cursor");
}

export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yState>(load);

  useEffect(() => {
    applyToDOM(prefs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const toggle = useCallback(<K extends keyof A11yState>(key: K) => {
    setPrefs((p) => ({ ...p, [key]: !p[key] }));
  }, []);

  const changeFontSize = useCallback((delta: number) => {
    setPrefs((p) => ({ ...p, fontSize: Math.min(150, Math.max(80, p.fontSize + delta)) }));
  }, []);

  const reset = useCallback(() => setPrefs(DEFAULT), []);

  return (
    <>
      {/* global CSS effects */}
      <style>{`
        .a11y-high-contrast { filter: contrast(1.6) brightness(1.05); }
        .a11y-grayscale      { filter: grayscale(1); }
        .a11y-high-contrast.a11y-grayscale { filter: grayscale(1) contrast(1.6); }
        .a11y-underline-links a { text-decoration: underline !important; }
        .a11y-larger-cursor, .a11y-larger-cursor * { cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath d='M8 2 L8 26 L14 20 L19 30 L22 28.5 L17 18.5 L25 18.5 Z' fill='black' stroke='white' stroke-width='1.5'/%3E%3C/svg%3E") 0 0, auto !important; }
      `}</style>

      <div className="a11y-widget" role="complementary" aria-label="תפריט נגישות">
        {/* floating trigger button */}
        <button
          className="a11y-trigger"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="פתח תפריט נגישות"
          title="נגישות"
        >
          {/* International Accessibility Symbol – person reaching */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="12" cy="3.5" r="2" />
            <path d="M15.5 8.5H12.9l-.8 3.1-2.9-.5-.3 1.6 3.9.7L12 17.2l-2.8-2.1-1 1.3 3.8 2.9 1 3.4 1.5-.4-.9-3.1 1.6-4.8h2.3V13h-1.9l.5-1.9H18V9.6h-2.5z" />
          </svg>
        </button>

        {/* dropdown panel */}
        {open && (
          <div
            className="a11y-panel"
            role="dialog"
            aria-modal="false"
            aria-label="אפשרויות נגישות"
          >
            <div className="a11y-panel-header">
              <span>נגישות</span>
              <button
                className="a11y-close"
                onClick={() => setOpen(false)}
                aria-label="סגור תפריט נגישות"
              >
                ✕
              </button>
            </div>

            <section className="a11y-section" aria-labelledby="a11y-font-label">
              <span id="a11y-font-label" className="a11y-section-title">גודל גופן</span>
              <div className="a11y-row">
                <button
                  className="a11y-action"
                  onClick={() => changeFontSize(-10)}
                  aria-label="הקטן גופן"
                  disabled={prefs.fontSize <= 80}
                >
                  A−
                </button>
                <span className="a11y-value" aria-live="polite">{prefs.fontSize}%</span>
                <button
                  className="a11y-action"
                  onClick={() => changeFontSize(10)}
                  aria-label="הגדל גופן"
                  disabled={prefs.fontSize >= 150}
                >
                  A+
                </button>
              </div>
            </section>

            <section className="a11y-section">
              {([
                ["highContrast",   "ניגודיות גבוהה", "🔆"],
                ["grayscale",      "גווני אפור",      "◑"],
                ["underlineLinks", "הדגש קישורים",   "U̲"],
                ["largerCursor",   "סמן גדול",         "↖"],
              ] as [keyof A11yState, string, string][]).map(([key, label, icon]) => (
                <button
                  key={key}
                  className={`a11y-toggle ${prefs[key] ? "active" : ""}`}
                  onClick={() => toggle(key)}
                  aria-pressed={!!prefs[key]}
                >
                  <span className="a11y-toggle-icon" aria-hidden="true">{icon}</span>
                  {label}
                </button>
              ))}
            </section>

            <button className="a11y-reset" onClick={reset} aria-label="איפוס הגדרות נגישות">
              איפוס הגדרות
            </button>

            <p className="a11y-statement">
              האתר עומד בדרישות{" "}
              <a
                href="https://www.gov.il/he/departments/guides/web_accessibility"
                target="_blank"
                rel="noopener noreferrer"
              >
                תקן נגישות ישראלי 5568
              </a>
            </p>
          </div>
        )}
      </div>
    </>
  );
}
