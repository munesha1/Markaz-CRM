import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiRequest, setToken } from "../utils/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REMEMBERED_EMAIL_KEY = "markaz_remembered_email";

function getInitialRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

function Login() {
  const navigate = useNavigate();
  const initialRememberedEmail = getInitialRememberedEmail();

  const [email, setEmail] = useState(initialRememberedEmail);
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(Boolean(initialRememberedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Email address is required";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    }

    return errors;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const data = await apiRequest("/users/login", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          password,
        }),
        skipAuthRedirect: true,
      });

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors if localStorage is unavailable
      }

      // Save JWT token and navigate into workspace
      setToken(data.token);
      navigate("/dashboard");
    } catch (err) {
      if (err.status === 400 && Array.isArray(err.data?.errors)) {
        const backendErrors = {};
        for (const item of err.data.errors) {
          if (item.path && !backendErrors[item.path]) {
            backendErrors[item.path] = item.msg;
          }
        }
        if (Object.keys(backendErrors).length > 0) {
          setFieldErrors(backendErrors);
        }
        setError(err.data.errors[0]?.msg || err.message || "Validation failed");
      } else {
        setError(err.message || "Invalid email or password");
      }
    } finally {
      setLoading(false);
    }
  };

  const inputBaseClass = (hasError) =>
    `w-full rounded-xl border py-2.5 pl-10 text-sm text-slate-800 outline-none transition ${
      hasError
        ? "border-red-300 bg-red-50/40 focus:border-red-500 focus:bg-white"
        : "border-slate-200 bg-[#F5F7FB]/70 focus:border-[#7256C7] focus:bg-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-800 antialiased">
      {/* Top Bar matching Company Registration */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#17365D] to-[#7256C7] shadow-sm">
              <svg
                className="h-5 w-5 text-white"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 18V6l8 6 8-6v12" />
                <path d="M4 18h16" />
              </svg>
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-lg font-extrabold tracking-tight text-[#17365D]">
                MARKAZ
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#7256C7]">
                Business OS
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-[#F5F7FB] hover:text-[#17365D]"
            >
              Back to Home
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-[#7256C7] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#7256C7]/25 transition hover:bg-[#6045b5]"
            >
              Register Your Company
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Navy Brand Panel matching RegisterCompany.jsx */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#17365D] p-8 text-white shadow-xl shadow-[#17365D]/15">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-slate-100">
                <span className="h-2 w-2 rounded-full bg-[#7256C7]" />
                MARKAZ – Your Business. One Place.
              </span>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
                Welcome Back to MARKAZ
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Sign in to access your company workspace—manage teams,
                customers, products, orders, invoices, tasks, and live CRM
                analytics in one secure place.
              </p>

              <ul className="mt-8 space-y-4 text-sm text-slate-200">
                {[
                  "Strict tenant-isolated company workspaces",
                  "Role-based access for Super Admin, Admin, Manager & Employee",
                  "HS256 JWT authentication with instant session revocation",
                  "Unified CRM, billing & document management",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <svg
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#a996e8]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
                Setting up a new business?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-white underline decoration-[#7256C7] underline-offset-4 hover:text-[#c7b9f5]"
                >
                  Register Your Company
                </Link>
              </div>
            </div>
          </div>

          {/* Right White Login Form Card matching RegisterCompany.jsx */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-[#17365D]/8 sm:p-9">
              <h2 className="text-xl font-bold text-[#17365D]">
                Sign in to your account
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your work email and password to continue.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
                >
                  <svg
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} noValidate className="mt-6 space-y-5">
                {/* Email Field */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                    </span>
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.email;
                            return next;
                          });
                        }
                        if (error) setError("");
                      }}
                      placeholder="name@company.com"
                      disabled={loading}
                      className={`${inputBaseClass(Boolean(fieldErrors.email))} pr-4`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </span>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.password;
                            return next;
                          });
                        }
                        if (error) setError("");
                      }}
                      placeholder="Enter your password"
                      disabled={loading}
                      className={`${inputBaseClass(
                        Boolean(fieldErrors.password)
                      )} pr-16`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      disabled={loading}
                      className="absolute inset-y-0 right-0 flex items-center px-3.5 text-xs font-semibold text-[#7256C7] transition hover:text-[#17365D]"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                {/* Remember Me */}
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      disabled={loading}
                      className="h-4 w-4 rounded border-slate-300 text-[#7256C7] accent-[#7256C7] focus:ring-[#7256C7]"
                    />
                    Remember me
                  </label>
                </div>

                {/* Full-width Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7256C7] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#7256C7]/25 transition-all hover:-translate-y-0.5 hover:bg-[#6045b5] disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0"
                >
                  {loading && (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    />
                  )}
                  <span>{loading ? "Signing In..." : "Sign In"}</span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500">
                  <Link
                    to="/"
                    className="font-medium text-slate-600 transition hover:text-[#17365D]"
                  >
                    ← Back to Home
                  </Link>
                  <span>
                    Don&apos;t have a company workspace?{" "}
                    <Link
                      to="/register"
                      className="font-semibold text-[#17365D] underline decoration-[#7256C7]/60 underline-offset-4 transition hover:text-[#7256C7]"
                    >
                      Register Your Company
                    </Link>
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Login;
