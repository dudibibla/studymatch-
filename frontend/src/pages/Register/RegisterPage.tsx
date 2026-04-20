// src/pages/Register/RegisterPage.tsx
import {useState} from "react";
import {useNavigate} from "react-router-dom";
import {upsertProfile} from "../../api/profiles.api";
import {authLogin, authRegister} from "../../api/auth.api";
import {setRefreshToken, setToken, setUserId} from "../../utils/storage";

export function RegisterPage() {
    const nav = useNavigate();

    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [phoneNumber, setPhoneNumber] = useState("");
    const [institution, setInstitution] = useState("Hadassah");
    const [city, setCity] = useState("");
    const [degreeType, setDegreeType] = useState("B.Sc");
    const [department, setDepartment] = useState("Computer Science");
    const [yearOfStudy, setYearOfStudy] = useState("3");

    const canSubmit =
        fullName.trim().length >= 2 &&
        email.trim().includes("@") &&
        department.trim().length >= 2 &&
        yearOfStudy.trim().length >= 1 &&
        password.length >= 6 &&
        password === confirmPassword;

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErr(null);
        if (!canSubmit) return;

        const trimmedEmail = email.trim().toLowerCase();
        const trimmedName = fullName.trim();

        try {
            setLoading(true);

            // 1) register
            await authRegister({
                email: trimmedEmail,
                full_name: trimmedName,
                password,
            });

            // 2) login immediately to get token (required for /profiles/me)
            const loginRes = await authLogin({email: trimmedEmail, password});
            setToken(loginRes.access_token);
            setRefreshToken(loginRes.refresh_token);
            setUserId(loginRes.user.id);

            // 3) upsert profile (NO user_id)
            await upsertProfile({
                institution: institution.trim(),
                city: city.trim(),
                degree_type: degreeType.trim(),
                department: department.trim(),
                year_of_study: yearOfStudy.trim(),
                phone_number: phoneNumber.trim() || null,
            });

            // 4) go home
            nav("/");
        } catch (e: any) {
            setErr(e?.message ?? "Registration failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{maxWidth: 520}}>
            <h1>Register</h1>

            <form onSubmit={onSubmit} style={{display: "grid", gap: 10}}>
                <label>
                    Full name
                    <input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ron Asher"
                        autoComplete="name"
                    />
                </label>

                <label>
                    Email
                    <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ron@test.com"
                        autoComplete="email"
                    />
                </label>

                <label>
                    Password (min 6)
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

                <label>
                    Phone number
                    <input
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="0541234567"
                        autoComplete="tel"
                    />
                </label>

                <label>
                    Institution
                    <input value={institution} onChange={(e) => setInstitution(e.target.value)}/>
                </label>

                <label>
                    City
                    <input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Jerusalem"
                    />
                </label>

                <label>
                    Degree type
                    <input value={degreeType} onChange={(e) => setDegreeType(e.target.value)}/>
                </label>

                <label>
                    Department
                    <input value={department} onChange={(e) => setDepartment(e.target.value)}/>
                </label>

                <label>
                    Year of study
                    <input value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)}/>
                </label>

                {!canSubmit && (
                    <div style={{opacity: 0.75}}>
                        Make sure email is valid, password is 6+ chars, and passwords match.
                    </div>
                )}

                {err && <div style={{color: "crimson"}}>{String(err)}</div>}

                <button type="submit" disabled={!canSubmit || loading}>
                    {loading ? "Registering..." : "Register"}
                </button>
            </form>
        </div>
    );
}
