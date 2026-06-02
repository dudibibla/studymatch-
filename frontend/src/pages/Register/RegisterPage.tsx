import { useState } from "react";
import "./RegisterPage.css";
import { useNavigate, Link } from "react-router-dom";
import { upsertProfile } from "../../api/profiles.api";
import { authLogin, authRegister } from "../../api/auth.api";
import { setRefreshToken, setToken, setUserId } from "../../utils/storage";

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
  const [institution, setInstitution] = useState("Hadassah");
  const [city, setCity] = useState("");
  const [degreeType, setDegreeType] = useState("B.Sc");
  const [department, setDepartment] = useState("Computer Science");
  const [yearOfStudy, setYearOfStudy] = useState("3");

  const step1Valid =
    fullName.trim().length >= 2 &&
    email.trim().includes("@") &&
    password.length >= 6 &&
    password === confirmPassword;

  const step2Valid =
    institution.trim().length >= 2 &&
    department.trim().length >= 2 &&
    yearOfStudy.trim().length >= 1;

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
        degree_type: degreeType.trim(),
        department: department.trim(),
        year_of_study: yearOfStudy.trim(),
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
                  placeholder="Ron Asher"
                  autoComplete="name"
                  autoFocus
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ron@example.com"
                  autoComplete="email"
                />
              </label>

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

              <label>
                Department
                <input value={department} onChange={(e) => setDepartment(e.target.value)} />
              </label>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label>
                  Year of study
                  <input value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)} />
                </label>

                <label>
                  Degree
                  <input value={degreeType} onChange={(e) => setDegreeType(e.target.value)} />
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

              <label>
                Phone number <span style={{ fontWeight: 400, fontSize: 12 }}>(optional — used for WhatsApp coordination)</span>
                <input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0541234567"
                  autoComplete="tel"
                />
              </label>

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
