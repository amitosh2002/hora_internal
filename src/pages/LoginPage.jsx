import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Hexagon } from "lucide-react";
import RegionSelect from "../components/RegionSelect";
import { session } from "../services/api";
import { errorMessage } from "../services/client";
import { signedIn } from "../store/authSlice";
import "../styles/login.scss";

export default function LoginPage() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      dispatch(signedIn(await session.login(email.trim(), password)));
    } catch (err) {
      setError(errorMessage(err, "Signing in failed. Try again in a moment."));
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card-full">
        <div className="auth-left">
          <div className="auth-brand"><Hexagon size={28} color="#5a5fd6" strokeWidth={2} /><span>Hora ToolBox</span></div>
          <div className="auth-heading">
            <h1>Welcome back</h1>
            <p className="subtitle">Internal access only. Each region has its own staff accounts.</p>
          </div>

          <RegionSelect />
          {error && <div className="error-banner" role="alert"><AlertCircle size={15} />{error}</div>}

          <form onSubmit={submit}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <input id="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="toggle-pass" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" className="sign-in-btn" disabled={busy}>{busy && <span className="btn-spinner" />}{busy ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="auth-help">Forgot your password? Ask a super admin to set a new one under Staff &amp; Access.</p>
        </div>
        <div className="auth-right"><div className="overlay" /></div>
      </div>
    </div>
  );
}
