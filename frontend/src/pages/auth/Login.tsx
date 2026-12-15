
import { useState, type FormEvent } from "react";
import axios from "axios";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import api from "../../services/api";
import "./Login.css";
import logo from "../../assets/logoname.webp";

function Login() {
  const loginParams = new URLSearchParams(window.location.search);

  const [email, setEmail] = useState(
    () => loginParams.get("email") || ""
  );

  const [password, setPassword] = useState("");

  const [companySlug, setCompanySlug] = useState(
    () => loginParams.get("companySlug") || ""
  );

  const [invitationAccepted] = useState(
    () => loginParams.get("invitationAccepted") === "1"
  );

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
        ...(companySlug.trim() && {
          companySlug: companySlug.trim(),
        }),
      });

      const loginData = response.data.data;

      const accessToken = loginData.accessToken;
      const sessionType = loginData.sessionType;
      const role = loginData.role;

      if (!accessToken || !sessionType) {
        throw new Error("Invalid login response from server");
      }

      sessionStorage.setItem("accessToken", accessToken);
      sessionStorage.setItem("userRole", role || "");
      sessionStorage.setItem("sessionType", sessionType);

      if (sessionType === "PLATFORM") {
        window.location.href = "/platform/dashboard";
      } else if (sessionType === "TENANT") {
        window.location.href = "/dashboard";
      } else {
        throw new Error("Unknown login session type");
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Login failed. Please try again."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-shell">
        <aside className="login-showcase">
          <div className="brand">
            <img src={logo} alt="NEXORA" className="login-logo" />
          </div>

          <div className="showcase-content">
            <span className="eyebrow">ONE PLATFORM. TOTAL CONTROL.</span>

            <h1>
              Run your business.
              <br />
              <span>Move forward.</span>
            </h1>

            <p>
              Bring your people, operations, and business processes together
              in one intelligent workspace.
            </p>

            <div className="showcase-features">
              <div className="feature-item">
                <div className="feature-icon">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <strong>Secure workspace</strong>
                  <span>Your business data stays protected.</span>
                </div>
              </div>

              <div className="feature-item">
                <div className="feature-icon">
                  <Building2 size={19} />
                </div>
                <div>
                  <strong>Connected operations</strong>
                  <span>Manage your organization in one place.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="showcase-footer">
            <span>SMARTER OPERATIONS START HERE.</span>
            <span>© 2026 NEXORA</span>
          </div>
        </aside>

        <section className="login-panel">
          <div className="login-form-container">
            <div className="mobile-brand">
              <img src={logo} alt="NEXORA" className="login-logo" />
            </div>

            <div className="form-heading">
              <span className="form-label">
                {invitationAccepted ? "ACCOUNT READY" : "WELCOME BACK"}
              </span>

              <h2>
                {invitationAccepted
                  ? "Your account is ready"
                  : "Sign in to your account"}
              </h2>

              <p>
                {invitationAccepted
                  ? "Your employee account has been created. Sign in to continue."
                  : "Enter your company name, email and password to continue."}
              </p>
            </div>

            <form onSubmit={handleLogin} className="login-form">
              <div className="form-group">
                <label htmlFor="companySlug">
                  Company name or company code
                </label>

                <div className="input-wrapper">
                  <Building2 size={19} />

                  <input
                    id="companySlug"
                    type="text"
                    placeholder="Company name or company code"
                    value={companySlug}
                    onChange={(e) => setCompanySlug(e.target.value)}
                    autoComplete="organization"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email address</label>

                <div className="input-wrapper">
                  <Mail size={19} />

                  <input
                    id="email"
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>

                <div className="input-wrapper">
                  <LockKeyhole size={19} />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {invitationAccepted && (
                <div className="login-success">
                  Your account has been created successfully. You can now sign
                  in using your new password.
                </div>
              )}

              {error && <div className="login-error">{error}</div>}

              <button
                className="login-button"
                type="submit"
                disabled={loading}
              >
                <span>
                  {loading ? "Signing in..." : "Sign in to workspace"}
                </span>

                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="login-security">
              <ShieldCheck size={17} />
              <span>Protected access to your company workspace</span>
            </div>
          </div>

          <div className="panel-footer">
            <span>Powered by NEXORA ERP</span>
            <span>Enterprise management made simple.</span>
          </div>
        </section>
      </section>
    </main>
  );
}

export default Login;
