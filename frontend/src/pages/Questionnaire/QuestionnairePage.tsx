// src/pages/Questionnaire/QuestionnairePage.tsx
import { useMemo, useState } from "react";
import "./QuestionnairePage.css";
import { useNavigate } from "react-router-dom";
import { getUserId } from "../../utils/storage";
import { submitAnswers } from "../../api/answers.api";

type Q = { code: string; text: string };

const STEPS: { title: string; questions: Q[] }[] = [
  {
    title: "Cognitive",
    questions: [
      { code: "COG_1", text: "I prefer structured study plans." },
      { code: "COG_2", text: "I learn best with examples." },
      { code: "COG_3", text: "I like to understand the big picture first." },
    ],
  },
  {
    title: "Communication",
    questions: [
      { code: "COMM_1", text: "I like to talk through problems." },
      { code: "COMM_2", text: "I prefer concise explanations." },
      { code: "COMM_3", text: "I ask questions when unsure." },
    ],
  },
  {
    title: "Social",
    questions: [
      { code: "SOC_1", text: "I enjoy studying with others." },
      { code: "SOC_2", text: "I’m comfortable leading discussions." },
      { code: "SOC_3", text: "I prefer calm study sessions." },
    ],
  },
  {
    title: "Motivation",
    questions: [
      { code: "MOT_1", text: "Deadlines help me focus." },
      { code: "MOT_2", text: "I stay motivated over long tasks." },
      { code: "MOT_3", text: "I like clear goals for each session." },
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
  const [err, setErr] = useState<string | null>(null);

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

  return (
    <div className="questionnaire-page">
      <div style={{ maxWidth: 720 }}>
        <h1>Questionnaire</h1>

        <p>
          Step {step + 1} / {STEPS.length} — <b>{current.title}</b>
        </p>

        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          {current.questions.map((q) => (
            <div
              key={q.code}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 12,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 8 }}>
                {q.text}
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                {OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    style={{
                      display: "flex",
                      gap: 6,
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="radio"
                      name={q.code}
                      value={opt.value}
                      checked={answers[q.code] === opt.value}
                      onChange={() => setAnswer(q.code, opt.value)}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {err && (
          <div style={{ color: "crimson", marginTop: 10 }}>
            {err}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <button
            type="button"
            disabled={step === 0 || loading}
            onClick={() => setStep((s) => s - 1)}
          >
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              disabled={!stepComplete || loading}
              onClick={() => setStep((s) => s + 1)}
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={!allComplete || loading}
              onClick={onFinish}
            >
              {loading ? "Submitting..." : "Finish"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}