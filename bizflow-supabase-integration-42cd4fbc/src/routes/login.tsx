
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "../integrations/supabase/client";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        if (!data.session) {
          throw new Error(
            "Login succeeded but no session was created. Please try again."
          );
        }

        await navigate({ to: "/" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        if (data.session) {
          await navigate({ to: "/" });
        } else {
          setMessage(
            "Your account has been created. Check your email for a confirmation link, then sign in."
          );
          setMode("login");
          setShowPassword(false);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: #f3f6fb;
          font-family: Inter, Arial, sans-serif;
          color: #17263d;
        }

        .login-card {
          width: 100%;
          max-width: 440px;
          background: white;
          border: 1px solid #e8edf4;
          border-radius: 20px;
          padding: 38px;
          box-shadow: 0 15px 50px #20395812;
        }

        .login-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 35px;
        }

        .login-logo {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          background: linear-gradient(140deg, #69e4c3, #198fbc);
          color: #10243a;
          font-size: 24px;
          font-weight: 900;
        }

        .login-brand-name {
          font-size: 25px;
          font-weight: 800;
        }

        .login-brand-sub {
          font-size: 10px;
          color: #8b98aa;
          margin-top: 3px;
        }

        .login-heading {
          font-size: 27px;
          font-weight: 800;
          margin: 0 0 9px;
        }

        .login-description {
          color: #8290a3;
          font-size: 13px;
          line-height: 1.6;
          margin-bottom: 28px;
        }

        .login-label {
          display: block;
          font-size: 12px;
          font-weight: 700;
          margin: 17px 0 8px;
        }

        .login-input {
          width: 100%;
          border: 1px solid #e1e7ef;
          background: #fbfcfe;
          border-radius: 10px;
          padding: 14px;
          outline: none;
          font-size: 14px;
          color: #17263d;
        }

        .login-input:focus {
          border-color: #258fbd;
          box-shadow: 0 0 0 3px #258fbd18;
        }

        .password-wrapper {
          position: relative;
          width: 100%;
        }

        .password-input {
          padding-right: 52px;
        }

        .password-toggle {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          border: none;
          background: transparent;
          color: #66778d;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
          border-radius: 6px;
        }

        .password-toggle:hover {
          color: #1686a9;
          background: #edf6fa;
        }

        .password-toggle:focus-visible {
          outline: 2px solid #258fbd;
          outline-offset: 2px;
        }

        .password-toggle svg {
          width: 21px;
          height: 21px;
        }

        .login-submit {
          width: 100%;
          border: 0;
          border-radius: 10px;
          padding: 15px;
          margin-top: 25px;
          background: #142b49;
          color: white;
          font-size: 14px;
          font-weight: 750;
          cursor: pointer;
        }

        .login-submit:disabled {
          opacity: .6;
          cursor: wait;
        }

        .login-switch {
          text-align: center;
          font-size: 12px;
          color: #7d8ba0;
          margin-top: 24px;
        }

        .login-switch button {
          border: 0;
          background: none;
          color: #167b9e;
          font-weight: 800;
          cursor: pointer;
        }

        .login-message {
          padding: 12px;
          border-radius: 9px;
          font-size: 12px;
          line-height: 1.5;
          margin-top: 15px;
          background: #eaf8f1;
          color: #16734f;
        }

        .login-error {
          padding: 12px;
          border-radius: 9px;
          font-size: 12px;
          line-height: 1.5;
          margin-top: 15px;
          background: #fff0f0;
          color: #b52d36;
        }

        .login-footer {
          text-align: center;
          color: #a0aaba;
          font-size: 10px;
          margin-top: 30px;
        }

        @media (max-width: 480px) {
          .login-card {
            padding: 26px 21px;
          }
        }
      `}</style>

      <section className="login-card">
        <div className="login-brand">
          <div className="login-logo">B</div>
          <div>
            <div className="login-brand-name">bizflow</div>
            <div className="login-brand-sub">
              BUSINESS COMMAND CENTER
            </div>
          </div>
        </div>

        <h1 className="login-heading">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>

        <p className="login-description">
          {mode === "login"
            ? "Sign in to manage your business, track your numbers and stay in control."
            : "Join Bizflow and bring your business operations together in one place."}
        </p>

        <form onSubmit={handleSubmit}>
          <label className="login-label" htmlFor="email">
            Email address
          </label>

          <input
            id="email"
            className="login-input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <label className="login-label" htmlFor="password">
            Password
          </label>

          <div className="password-wrapper">
            <input
              id="password"
              className="login-input password-input"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              minLength={6}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                  <path d="M9.9 5.2A11 11 0 0112 5c5.5 0 9 7 9 7a15 15 0 01-3.1 3.8" />
                  <path d="M6.2 6.2C4.1 7.6 3 10 3 12c0 0 3.5 7 9 7a10.8 10.8 0 004-.8" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          {error && <div className="login-error">{error}</div>}
          {message && <div className="login-message">{message}</div>}

          <button
            className="login-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <div className="login-switch">
          {mode === "login"
            ? "New to Bizflow? "
            : "Already have an account? "}

          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
              setShowPassword(false);
            }}
          >
            {mode === "login" ? "Create Account" : "Sign In"}
          </button>
        </div>

        <div className="login-footer">
          BIZFLOW · YOUR BUSINESS. YOUR NUMBERS. YOUR NEXT MOVE.
        </div>
      </section>
    </main>
  );
}
