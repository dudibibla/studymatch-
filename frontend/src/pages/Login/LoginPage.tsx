import {useState} from "react";
import "./LoginPage.css";
import {useNavigate, useSearchParams} from "react-router-dom";
import {authLogin} from "../../api/auth.api";
import {setRefreshToken, setToken, setUserId} from "../../utils/storage";

export function LoginPage() {
    const nav = useNavigate();
    const [searchParams] = useSearchParams();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErr(null);

        const trimmed = email.trim().toLowerCase();
        if (!trimmed) return setErr("Enter email");
        if (!password) return setErr("Enter password");

        try {
            setLoading(true);

            const auth = await authLogin({email: trimmed, password});

            setToken(auth.access_token);
            setRefreshToken(auth.refresh_token);
            setUserId(auth.user.id);

            const next = searchParams.get("next");
            nav(next ? decodeURIComponent(next) : "/");
        } catch (e: any) {
            setErr(e?.message ?? "Login failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div style={{maxWidth: 520}}>
                <h1>Login</h1>

                <form onSubmit={onSubmit} style={{display: "grid", gap: 10}}>
                    <label>
                        Email
                        <input
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                        />
                    </label>

                    <label>
                        Password
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                        />
                    </label>

                    {err && <div style={{color: "crimson"}}>{err}</div>}

                    <button type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>
                </form>
            </div>
        </div>
    );
}