import { useState } from "react";
import "./RegisterPage.css";
import { useNavigate, Link } from "react-router-dom";
import { upsertProfile } from "../../api/profiles.api";
import { authLogin, authRegister } from "../../api/auth.api";
import { setRefreshToken, setToken, setUserId } from "../../utils/storage";
import { nameError, emailError, latinFieldError, cityError, phoneError } from "../../utils/validators";
import { DEGREE_OPTIONS, DEPARTMENT_OPTIONS, INSTITUTION_OPTIONS } from "../../constants/studyOptions";
import { AppSelect } from "../../components/ui/AppSelect";

export function RegisterPage() {
  const nav = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Once the account exists and we're logged in, a later profile-save failure
  // must NOT recreate the account — only the profile step is retried.
  const [accountReady, setAccountReady] = useState(false);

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
  const departmentErr = latinFieldError("Department", department);
  const cityErr = cityError(city);
  const phoneErr = phoneError(phoneNumber);

  const step1Valid =
    !nameErr &&
    fullName.trim().length >= 2 &&
    !emailErr &&
    email.trim().length > 0 &&
    password.length >= 6 &&
    password === confirmPassword;

  const step2Valid =
    institution !== "" &&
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

    setLoading(true);

    // Phase 1 — create account + log in. Skipped on retry so we never
    // re-register an email that already exists.
    if (!accountReady) {
      try {
        await authRegister({
          email: trimmedEmail,
          full_name: trimmedName,
          password,
        });

        const loginRes = await authLogin({ email: trimmedEmail, password });
        setToken(loginRes.access_token);
        setRefreshToken(loginRes.refresh_token);
        setUserId(loginRes.user.id);
        setAccountReady(true);
      } catch (e: any) {
        setErr(e?.message ?? "Registration failed");
        setLoading(false);
        return;
      }
    }

    // Phase 2 — save the study profile. Retryable on its own; the account
    // already exists at this point, so we surface an honest, actionable error.
    try {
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
      setErr(
        (e?.message ?? "Couldn't save your study profile.") +
          " Your account was created — please try again."
      );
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
                  className="app-form-control"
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
                  className="app-form-control"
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
                  className="app-form-control"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </label>

              <label>
                Confirm password
                <input
                  className="app-form-control"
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
              <AppSelect
                label="Institution"
                value={institution}
                options={INSTITUTION_OPTIONS}
                onChange={setInstitution}
                placeholder="Select institution"
              />

              <AppSelect
                label="Department"
                value={department}
                options={DEPARTMENT_OPTIONS}
                onChange={setDepartment}
                placeholder="Select department"
              />
              {departmentErr && <div className="register-hint">{departmentErr}</div>}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <AppSelect
                  label="Year of study"
                  value={yearOfStudy}
                  options={[1, 2, 3, 4, 5, 6, 7, 8].map((y) => String(y))}
                  onChange={setYearOfStudy}
                  placeholder="Select"
                />

                <AppSelect
                  label="Degree"
                  value={degreeType}
                  options={DEGREE_OPTIONS}
                  onChange={setDegreeType}
                  placeholder="Select"
                />
              </div>

              <label>
                City
                <input
                  className="app-form-control"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Jerusalem / ירושלים"
                  maxLength={100}
                />
              </label>
              {cityErr && <div className="register-hint">{cityErr}</div>}

              <label>
                Phone number{" "}
                <span style={{ fontWeight: 400, fontSize: 12 }}>(optional — used for WhatsApp coordination)</span>
                <input
                  className="app-form-control"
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
                  {loading
                    ? (accountReady ? "Saving profile..." : "Creating account...")
                    : (accountReady ? "Retry & continue" : "Finish & find matches")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
