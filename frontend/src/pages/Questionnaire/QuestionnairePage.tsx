// src/pages/Questionnaire/QuestionnairePage.tsx
import { useEffect, useMemo, useState } from "react";
import "./QuestionnairePage.css";
import { useNavigate } from "react-router-dom";
import { getUserId } from "../../utils/storage";
import { getAnswers, submitAnswers } from "../../api/answers.api";

type Q = { code: string; text: string };

const STEPS: { title: string; description: string; questions: Q[] }[] = [
  {
    title: "Learning Style",
    description: "How you best absorb and process new information.",
    questions: [
      { code: "COG_1", text: "I prefer structured study plans over flexible ones." },
      { code: "COG_2", text: "I learn best when concepts are explained through real examples." },
      { code: "COG_3", text: "I like to understand the big picture before diving into details." },
    ],
  },
  {
    title: "Communication",
    description: "How you prefer to communicate and exchange ideas while studying.",
    questions: [
      { code: "COMM_1", text: "I find it helpful to talk through problems out loud." },
      { code: "COMM_2", text: "I prefer short, focused explanations over lengthy ones." },
      { code: "COMM_3", text: "I ask questions freely whenever something is unclear." },
    ],
  },
  {
    title: "Study Social Style",
    description: "How you interact with others in a study environment.",
    questions: [
      { code: "SOC_1", text: "I enjoy studying with a partner rather than alone." },
      { code: "SOC_2", text: "I’m comfortable taking the lead in group discussions." },
      { code: "SOC_3", text: "I prefer quiet, focused sessions over lively discussions." },
    ],
  },
  {
    title: "Motivation",
    description: "What drives you to stay consistent and on track.",
    questions: [
      { code: "MOT_1", text: "Deadlines and time pressure help me focus." },
      { code: "MOT_2", text: "I can stay motivated consistently over long projects." },
      { code: "MOT_3", text: "I work better when each session has a clear goal." },
    ],
  },
];

const OPTIONS = [
  { value: 1, label: "Strongly disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Agree" },
  { value: 4, label: "Strongly agree" },
];

export function QuestionnairePage() {
  const nav = useNavigate();
  const userIdMaybe = getUserId();

  const allCodes = useMemo(
    () => STEPS.flatMap((s) => s.questions.map((q) => q.code)),
    []
  );

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!userIdMaybe) return;
    getAnswers()
      .then((existing) => {
        if (Object.keys(existing).length > 0) {
          setAnswers(existing);
        }
      })
      .catch(() => {})
      .finally(() => setInitialLoading(false));
  }, []);

  if (!userIdMaybe) {
    return (
      <div className="questionnaire-page">
        <div>
          <h1>Questionnaire</h1>
          <p>You must login first.</p>
        </div>
      </div>
    );
  }

  if (initialLoading) {
    return (
      <div className="questionnaire-page">
        <div style={{ maxWidth: 720 }}>
          <p>Loading your previous answers...</p>
        </div>
      </div>
    );
  }

  const current = STEPS[step];

  const stepComplete = current.questions.every(
    (q) => answers[q.code] != null
  );
  const allComplete = allCodes.every((c) => answers[c] != null);

  function setAnswer(code: string, value: number) {
    setAnswers((prev) => ({ ...prev, [code]: value }));
  }

  async function onFinish() {
    setErr(null);

    if (!allComplete) {
      setErr("Please answer all questions.");
      return;
    }

    try {
      setLoading(true);

      await submitAnswers({ answers });

      nav("/");
    } catch (e: any) {
      setErr(e?.message ?? "Failed to submit answers");
    } finally {
      setLoading(false);
    }
  }

  const progressPct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className="questionnaire-page">
      <div className="questionnaire-card">
        <div className="q-static-header">
          <h1>Your Study Type</h1>

          {/* Progress bar */}
          <div className="q-progress-wrap">
            <div className="q-progress-bar" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="q-progress-label">
            Step {step + 1} of {STEPS.length}
          </div>
        </div>

        {/* Section header */}
        <div className="q-section-header">
          <div>
            <h2 className="q-section-title">{current.title}</h2>
            <p className="q-section-desc">{current.description}</p>
          </div>
        </div>

        <div className="q-scroll-content">
          <div className="q-questions-list">
            {current.questions.map((q) => (
              <div key={q.code} className="q-question">
                <div className="q-question-text">{q.text}</div>

                <div className="q-options">
                  {OPTIONS.map((opt) => {
                    const selected = answers[q.code] === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`q-option ${selected ? "q-option--selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name={q.code}
                          value={opt.value}
                          checked={selected}
                          onChange={() => setAnswer(q.code, opt.value)}
                          className="q-radio"
                        />
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {err && <div className="q-error">{err}</div>}

          <div className="q-nav">
            <button
              type="button"
              className="q-btn q-btn--back"
              disabled={step === 0 || loading}
              onClick={() => setStep((s) => s - 1)}
            >
              ← Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                className="q-btn q-btn--next"
                disabled={!stepComplete || loading}
                onClick={() => setStep((s) => s + 1)}
              >
                Next →
              </button>
            ) : (
              <button
                type="button"
                className="q-btn q-btn--finish"
                disabled={!allComplete || loading}
                onClick={onFinish}
              >
                {loading ? "Saving..." : "See my matches →"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
