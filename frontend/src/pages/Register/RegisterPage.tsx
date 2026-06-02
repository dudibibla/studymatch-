import { useState } from "react";
import "./RegisterPage.css";
import { useNavigate, Link } from "react-router-dom";
import { upsertProfile } from "../../api/profiles.api";
import { authLogin, authRegister } from "../../api/auth.api";
import { setRefreshToken, setToken, setUserId } from "../../utils/storage";

// ── validators ────────────────────────────────────────────────────────────────
const HEB = /[֐-׿]/;
const LATIN_NAME = /^[a-zA-Z\s'\-.]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_IL = /^0[0-9]{9}$/;

function nameError(v: string): string | null {
  if (!v) return null;
  if (HEB.test(v)) return "Use English characters only.";
  if (/\d/.test(v)) return "Name cannot contain numbers.";
  if (!LATIN_NAME.test(v.trim())) return "Only letters, spaces, hyphens, and apostrophes allowed.";
  if (v.trim().length < 2) return "At least 2 characters required.";
  if (v.trim().length > 60) return "Maximum 60 characters.";
  return null;
}

function emailError(v: string): string | null {
  if (!v) return null;
  if (!EMAIL_RE.test(v.trim())) return "Enter a valid email address.";
  return null;
}

function latinFieldError(label: string, v: string): string | null {
  if (!v.trim()) return null;
  if (HEB.test(v)) return "Use English characters only.";
  if (v.trim().length < 2) return `${label} must be at least 2 characters.`;
  return null;
}

function phoneError(v: string): string | null {
  if (!v.trim()) return null;
  if (!PHONE_IL.test(v.trim())) return "Use Israeli format: 0XXXXXXXXX (10 digits).";
  return null;
}
// ─────────────────────────────────────────────────────────────────────────────

export function RegisterPage() {
  const nav = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Step 1
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2
  const [phoneNumber, setPhoneNumber] = useState("");
  const [institution, setInstitution] = useState("");
  const [city, setCity] = useState("");
  const [degreeType, setDegreeType] = useState("");
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");

  // computed errors
  const nameErr = nameError(fullName);
  const emailErr = emailError(email);
  const institutionErr = latinFieldError("Institution", institution);
  const departmentErr = latinFieldError("Department", department);
  const cityErr = latinFieldError("City", city);
  const phoneErr = phoneError(phoneNumber);

  const step1Valid =
    !nameErr &&
    fullName.trim().length >= 2 &&
    !emailErr &&
    email.trim().length > 0 &&
    password.length >= 6 &&
    password === confirmPassword;

  const step2Valid =
    !institutionErr &&
    institution.trim().length >= 2 &&
    !departmentErr &&
    department.trim().length >= 2 &&
    yearOfStudy !== "" &&
    !cityErr &&
    !phoneErr;

  function onNext(e: React.FormEvent) {
    e.preventDefault();
    if (!step1Valid) return;
    setErr(null);
    setStep(2);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!step1Valid || !step2Valid) return;

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();

    try {
      setLoading(true);

      await authRegister({
        email: trimmedEmail,
        full_name: trimmedName,
        password,
      });

      const loginRes = await authLogin({ email: trimmedEmail, password });
      setToken(loginRes.access_token);
      setRefreshToken(loginRes.refresh_token);
      setUserId(loginRes.user.id);

      await upsertProfile({
        institution: institution.trim(),
        city: city.trim(),
        degree_type: degreeType,
        department: department.trim(),
        year_of_study: yearOfStudy,
        phone_number: phoneNumber.trim() || null,
      });

      nav("/questionnaire");
    } catch (e: any) {
      setErr(e?.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-page">
      <div>
        <div className="register-steps">
          <div className={`register-step-dot ${step >= 1 ? "register-step-dot--done" : ""}`}>1</div>
          <div className={`register-step-line ${step >= 2 ? "register-step-line--done" : ""}`} />
          <div className={`register-step-dot ${step >= 2 ? "register-step-dot--done" : ""}`}>2</div>
        </div>

        {step === 1 && (
          <>
            <h1>Create your account</h1>
            <p className="register-subtitle">Step 1 of 2 — basic info</p>

            <form onSubmit={onNext} style={{ display: "grid", gap: 10 }}>
              <label>
                Full name
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                  autoFocus
                  maxLength={60}
                />
              </label>
              {nameErr && <div className="register-hint">{nameErr}</div>}

              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>
              {emailErr && <div className="register-hint">{emailErr}</div>}

              <label>
                Password <span style={{ fontWeight: 400, fontSize: 12 }}>(min 6 characters)</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </label>

              <label>
                Confirm password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </label>

              {password && confirmPassword && password !== confirmPassword && (
                <div className="register-hint">Passwords don't match.</div>
              )}

              {err && <div className="register-error">{String(err)}</div>}

              <button type="submit" disabled={!step1Valid}>
                Continue →
              </button>

              <p className="register-login-hint">
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <h1>Your study profile</h1>
            <p className="register-subtitle">Step 2 of 2 — helps us find your best matches</p>

            <form onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
              <label>
                Institution
                <input value={institution} onChange={(e) => setInstitution(e.target.value)} />
              </label>
              {institutionErr && <div className="register-hint">{institutionErr}</div>}

              <label>
                Department
                <input value={department} onChange={(e) => setDepartment(e.target.value)} />
              </label>
              {departmentErr && <div className="register-hint">{departmentErr}</div>}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label>
                  Year of study
                  <select value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)}>
                    <option value="">Select</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((y) => (
                      <option key={y} value={String(y)}>{y}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Degree
                  <select value={degreeType} onChange={(e) => setDegreeType(e.target.value)}>
                    <option value="">Select</option>
                    <option value="B.Sc.">B.Sc.</option>
                    <option value="B.A.">B.A.</option>
                    <option value="M.Sc.">M.Sc.</option>
                    <option value="M.A.">M.A.</option>
                    <option value="Ph.D.">Ph.D.</option>
                    <option value="LLB">LLB</option>
                    <option value="M.D.">M.D.</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
              </div>

              <label>
                City
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Jerusalem"
                />
              </label>
              {cityErr && <div className="register-hint">{cityErr}</div>}

              <label>
                Phone number{" "}
                <span style={{ fontWeight: 400, fontSize: 12 }}>(optional — used for WhatsApp coordination)</span>
                <input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0541234567"
                  autoComplete="tel"
                  maxLength={10}
                />
              </label>
              {phoneErr && <div className="register-hint">{phoneErr}</div>}

              {err && <div className="register-error">{String(err)}</div>}

              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  className="register-back-btn"
                  onClick={() => { setStep(1); setErr(null); }}
                >
                  ← Back
                </button>

                <button type="submit" disabled={!step2Valid || loading} style={{ flex: 1 }}>
                  {loading ? "Creating account..." : "Finish & find matches"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
