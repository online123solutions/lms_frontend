import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../api/apiservice";
import { AuthContext } from "../../App";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useTheme } from "../../theme/theme";
import { ThemeMenu } from "../../components/layout/AppShell";
import "./login.css";

import logoLight from "../../assets/logo3.png";
import logoDark from "../../assets/logo4.png";
import steelStudyLogo from "../../assets/steelstudy-logo.png";

const fieldCls =
  "ui:h-11 ui:w-full ui:rounded-control ui:border ui:border-line-strong ui:bg-surface ui:px-3.5 ui:text-[14px] ui:text-fg ui:outline-none ui:transition-[border-color,box-shadow] ui:duration-150 ui:placeholder:text-muted/70 ui:focus:border-primary ui:focus:ring-[3px] ui:focus:ring-primary/20";
const labelCls = "ui:mb-1.5 ui:block ui:text-[13px] ui:font-medium ui:text-fg";

/* Framing-plan grid: column lines A–D, row lines 1–3 (positions in % of the field) */
const COLS = [["A", 13.9], ["B", 31.9], ["C", 68.1], ["D", 86.1]];
const ROWS = [["1", 25.5], ["2", 50], ["3", 74.5]];

const FramingGrid = () => (
  <div className="login-grid" aria-hidden="true">
    {COLS.map(([label, x], i) => (
      <span key={`c${label}`} className="col" style={{ left: `${x}%`, animationDelay: `${i * 60}ms` }} />
    ))}
    <span className="col faint" style={{ left: "50%" }} />
    {ROWS.map(([label, y], i) => (
      <span key={`r${label}`} className="row" style={{ top: `${y}%`, animationDelay: `${140 + i * 80}ms` }} />
    ))}
    {COLS.flatMap(([c, x]) =>
      [ROWS[0], ROWS[2]].map(([r, y]) => <span key={`m${c}${r}`} className="mark" style={{ left: `${x}%`, top: `${y}%` }} />)
    )}
    {/* Grid bubbles: one overlay, % coordinates so they sit exactly on the % lines */}
    <svg className="bubbles" width="100%" height="100%">
      {COLS.map(([label, x]) => (
        <g key={`b${label}`}>
          <circle cx={`${x}%`} cy="96" r="13.2" />
          <text x={`${x}%`} y="96.5" textAnchor="middle" dominantBaseline="central">{label}</text>
        </g>
      ))}
      {ROWS.map(([label, y]) => (
        <g key={`b${label}`} className="r">
          <circle cx="4.5%" cy={`${y}%`} r="13.2" />
          <text x="4.5%" y={`${y}%`} dy="0.5" textAnchor="middle" dominantBaseline="central">{label}</text>
        </g>
      ))}
    </svg>
  </div>
);

const Signup = () => {
  const { setIsAuthenticated, setRole, setIsSuperUser } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const navigate = useNavigate();
  const [themePref, resolvedTheme, setThemePref] = useTheme();

  const clearCache = () => {
    localStorage.clear();
    sessionStorage.clear();
    setError(null);
    setNotice("Saved data cleared. Sign in again.");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!credentials.username || !credentials.password) {
      setError("Enter your username and password.");
      return;
    }

    setLoading(true);
    const result = await login(credentials.username, credentials.password);
    setLoading(false);

    if (result.success) {
      setIsAuthenticated(true);
      setRole(result.data.role);
      setIsSuperUser(result.data.is_superuser);

      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("role", result.data.role);
      localStorage.setItem("isSuperUser", result.data.is_superuser ? "true" : "false");
      localStorage.setItem("activeContent", "dashboard");
      localStorage.setItem("authToken", result.data.token);
      localStorage.setItem("username", result.data.username);

      navigate(result.data.dashboard_url || "/dashboard");
    } else {
      setError(result.error || "Sign-in failed. Check your username and password and try again.");
    }
  };

  return (
    <div className="ui-scope login-field ui:relative ui:flex ui:min-h-dvh ui:flex-col ui:overflow-hidden">
      <FramingGrid />

      <header className="ui:relative ui:flex ui:items-center ui:justify-between ui:gap-4 ui:px-5 ui:pt-5 ui:sm:px-14 ui:sm:pt-9">
        <img src={logoDark} alt="Structures Online" className="ui:h-7 ui:w-auto ui:sm:h-8" />
        <ThemeMenu preference={themePref} resolved={resolvedTheme} onChange={setThemePref} onDark />
      </header>

      <main className="ui:relative ui:flex ui:flex-1 ui:items-center ui:justify-center ui:px-4 ui:py-12">
        <div className="login-card ui:w-full ui:max-w-[420px] ui:rounded-panel ui:bg-surface ui:px-6 ui:pb-7 ui:pt-8 ui:sm:px-9 ui:sm:pb-8 ui:sm:pt-9">
          <div className="ui:mb-7 ui:flex ui:items-center ui:gap-3">
            <img src={resolvedTheme === "dark" ? logoDark : logoLight} alt="Structures Online" className="ui:h-6 ui:w-auto" />
            <span className="ui:h-6 ui:w-px ui:bg-line" aria-hidden="true" />
            <img src={steelStudyLogo} alt="steel.study" className="login-ss-logo ui:h-8 ui:w-auto" />
          </div>

          <h1 className="ui:text-[24px] ui:font-semibold ui:leading-tight ui:tracking-[-0.02em] ui:text-fg">Sign in to steel.study</h1>
          <p className="ui:mt-1.5 ui:text-[14px] ui:text-muted">Use the username and password from your admin.</p>

          <form onSubmit={handleLogin} noValidate className="ui:mt-6 ui:flex ui:flex-col ui:gap-4">
            <div>
              <label htmlFor="login-username" className={labelCls}>Username</label>
              <input
                id="login-username"
                type="text"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                value={credentials.username}
                onChange={handleChange}
                aria-invalid={Boolean(error) && !credentials.username}
                className={fieldCls}
              />
            </div>

            <div>
              <label htmlFor="login-password" className={labelCls}>Password</label>
              <div className="ui:relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={credentials.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(error) && !credentials.password}
                  className={`${fieldCls} ui:pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="ui:absolute ui:right-1.5 ui:top-1/2 ui:grid ui:size-8 ui:-translate-y-1/2 ui:place-items-center ui:rounded-[6px] ui:text-muted ui:transition-colors ui:hover:bg-hover ui:hover:text-fg ui:focus-visible:outline-none ui:focus-visible:ring-2 ui:focus-visible:ring-primary/40"
                >
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="ui:rounded-control ui:border ui:border-danger/25 ui:bg-danger-soft ui:px-3 ui:py-2.5 ui:text-[13px] ui:text-danger-text">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="ui:rounded-control ui:bg-brand-soft ui:px-3 ui:py-2.5 ui:text-[13px] ui:text-brand-text">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="ui:mt-1 ui:inline-flex ui:h-11 ui:items-center ui:justify-center ui:gap-2 ui:rounded-control ui:bg-primary ui:text-[14px] ui:font-semibold ui:text-on-primary ui:shadow-card ui:transition-colors ui:hover:bg-primary-hover ui:focus-visible:outline-none ui:focus-visible:ring-[3px] ui:focus-visible:ring-primary/35 ui:disabled:cursor-wait ui:disabled:opacity-70"
            >
              {loading && <Loader2 size={16} className="ui:animate-spin" aria-hidden="true" />}
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="ui:mt-5 ui:text-center ui:text-[13px] ui:leading-relaxed ui:text-muted">
            Trouble signing in? Ask your admin to reset your password, or{" "}
            <button
              type="button"
              onClick={clearCache}
              className="ui:rounded-[3px] ui:text-muted ui:underline ui:decoration-current/40 ui:underline-offset-[3px] ui:hover:text-fg ui:hover:decoration-current ui:focus-visible:outline-none ui:focus-visible:ring-2 ui:focus-visible:ring-primary/40"
            >
              clear this browser’s saved data
            </button>
            .
          </p>
        </div>
      </main>

      <footer className="ui:relative ui:flex ui:flex-col ui:gap-1 ui:px-5 ui:pb-5 ui:text-[12.5px] ui:text-[var(--on-field)] ui:sm:flex-row ui:sm:justify-between ui:sm:px-14 ui:sm:pb-9">
        <p><span className="ui:font-semibold ui:text-white">Structures Online</span> · Structural Steel Design &amp; Detailing</p>
        <p>Quiz times are in Indian Standard Time (IST)</p>
      </footer>
    </div>
  );
};

export default Signup;
