
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import api from "../../services/api";
import "./AcceptInvitation.css";
import logo from "../../assets/logoname.webp";

function AcceptInvitation() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAcceptInvitation = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("This invitation link is invalid or missing its token.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/invitations/accept", {
        token,
        name: name.trim() || undefined,
        password,
      });

      const result = response.data.data;
      const employeeEmail = result?.employee?.email || result?.user?.email;
      const companySlug = result?.companySlug;

      if (!employeeEmail || !companySlug) {
        setError(
          "Your invitation was accepted, but the login details could not be prepared. Please contact your administrator."
        );
        return;
      }

      const params = new URLSearchParams({
        email: employeeEmail,
        companySlug,
        invitationAccepted: "1",
      });

      window.location.href = `/?${params.toString()}`;
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to accept this invitation. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="accept-invitation-page">
      <section className="accept-invitation-card">
        <div className="accept-invitation-brand">
          <img src={logo} alt="NEXORA" />
        </div>

        {!token ? (
          <div className="invitation-invalid">
            <div className="invitation-icon">
              <ShieldCheck size={25} />
            </div>
            <h1>Invalid invitation link</h1>
            <p>
              This invitation link does not contain a valid token. Please
              contact your company administrator for a new invitation.
            </p>
            <a href="/">Go to sign in</a>
          </div>
        ) : (
          <>
            <div className="accept-invitation-heading">
              <div className="invitation-icon">
                <ShieldCheck size={25} />
              </div>
              <span className="invitation-eyebrow">NEXORA WORKSPACE</span>
              <h1>Set up your account</h1>
              <p>
                Your company has invited you to join NEXORA. Create your
                account password to get started.
              </p>
            </div>

            <form
              className="accept-invitation-form"
              onSubmit={handleAcceptInvitation}
            >
              <div className="invitation-form-group">
                <label htmlFor="invitation-name">Full name</label>
                <div className="invitation-input-wrapper">
                  <UserRound size={19} />
                  <input
                    id="invitation-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    maxLength={100}
                  />
                </div>
                <span className="invitation-field-hint">
                  Optional. Your employee name will be used if left blank.
                </span>
              </div>

              <div className="invitation-form-group">
                <label htmlFor="invitation-password">Create password</label>
                <div className="invitation-input-wrapper">
                  <LockKeyhole size={19} />
                  <input
                    id="invitation-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="invitation-password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="invitation-form-group">
                <label htmlFor="invitation-confirm-password">
                  Confirm password
                </label>
                <div className="invitation-input-wrapper">
                  <LockKeyhole size={19} />
                  <input
                    id="invitation-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="invitation-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((current) => !current)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="invitation-error" role="alert">
                  {error}
                </div>
              )}

              <button
                className="accept-invitation-button"
                type="submit"
                disabled={loading}
              >
                <span>
                  {loading ? "Setting up your account..." : "Create account"}
                </span>
                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="invitation-security">
              <ShieldCheck size={17} />
              <span>
                Your account is protected by secure password authentication.
              </span>
            </div>
          </>
        )}

        <div className="accept-invitation-footer">
          <span>Powered by NEXORA ERP</span>
        </div>
      </section>
    </main>
  );
}

export default AcceptInvitation;
