import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { apiRequest } from "../utils/api";

const INITIAL_FORM = {
  companyName: "",
  companyEmail: "",
  adminName: "",
  adminEmail: "",
  password: "",
  confirmPassword: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COMMON_WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "password1!",
  "password123",
  "password@1",
  "password@123",
  "p@ssword",
  "p@ssword1",
  "p@ssword1!",
  "p@ssw0rd",
  "passw0rd!",
  "admin123",
  "admin@123",
  "admin123!",
  "welcome1",
  "welcome1!",
  "welcome@123",
  "qwerty123",
  "qwerty123!",
  "qwerty@123",
  "changeme1",
  "changeme1!",
  "letmein1!",
  "abc12345!",
  "abcd@1234",
  "12345678",
  "12345678!",
  "12345678a!",
  "markaz@123",
]);

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function validatePasswordStrength(password) {
  if (!password) {
    return "Password is required";
  }
  if (!/\S/.test(password)) {
    return "Password cannot be empty or whitespace only";
  }
  const bytes = getUtf8ByteLength(password);
  if (bytes < 8) {
    return "Password must be at least 8 UTF-8 bytes long";
  }
  if (bytes > 72) {
    return "Password must not exceed 72 UTF-8 bytes";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number";
  }
  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return "Password must include at least one special character";
  }
  if (COMMON_WEAK_PASSWORDS.has(password.trim().toLowerCase())) {
    return "Password is too common and easily guessed";
  }
  return "";
}

function validateRegistrationForm(values) {
  const errors = {};
  const companyName = values.companyName.trim();
  const companyEmail = values.companyEmail.trim().toLowerCase();
  const adminName = values.adminName.trim();
  const adminEmail = values.adminEmail.trim().toLowerCase();

  if (!companyName) {
    errors.companyName = "Company name is required";
  } else if (companyName.length > 100) {
    errors.companyName = "Company name must be 100 characters or fewer";
  }

  if (!companyEmail) {
    errors.companyEmail = "Company email is required";
  } else if (!EMAIL_REGEX.test(companyEmail)) {
    errors.companyEmail = "Please enter a valid company email";
  } else if (companyEmail.length > 150) {
    errors.companyEmail = "Company email must be 150 characters or fewer";
  }

  if (!adminName) {
    errors.adminName = "Admin name is required";
  } else if (adminName.length > 100) {
    errors.adminName = "Admin name must be 100 characters or fewer";
  }

  if (!adminEmail) {
    errors.adminEmail = "Admin email is required";
  } else if (!EMAIL_REGEX.test(adminEmail)) {
    errors.adminEmail = "Please enter a valid admin email";
  } else if (adminEmail.length > 150) {
    errors.adminEmail = "Admin email must be 150 characters or fewer";
  }

  const passwordError = validatePasswordStrength(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

function RegisterCompany() {
  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);

  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (submitError) {
      setSubmitError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setSuccessMessage("");

    const errors = validateRegistrationForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const data = await apiRequest("/companies/register", {
        method: "POST",
        skipAuthRedirect: true,
        body: JSON.stringify({
          companyName: formValues.companyName.trim(),
          companyEmail: formValues.companyEmail.trim().toLowerCase(),
          adminName: formValues.adminName.trim(),
          adminEmail: formValues.adminEmail.trim().toLowerCase(),
          password: formValues.password,
        }),
      });

      setSuccessMessage(
        data?.message
          ? `${data.message}. Redirecting to login...`
          : "Company registered successfully. Redirecting to login..."
      );

      redirectTimerRef.current = setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
    } catch (err) {
      if (err.status === 409) {
        setSubmitError(
          err.message ||
            "A company or admin user with this email already exists."
        );
      } else if (err.status === 429) {
        setSubmitError(
          err.message ||
            "Too many registration attempts. Please wait a few minutes and try again."
        );
      } else if (err.status === 400 && Array.isArray(err.data?.errors)) {
        const backendFieldErrors = {};
        for (const item of err.data.errors) {
          if (item.path && !backendFieldErrors[item.path]) {
            backendFieldErrors[item.path] = item.msg;
          }
        }
        if (Object.keys(backendFieldErrors).length > 0) {
          setFieldErrors(backendFieldErrors);
        }
        setSubmitError(
          err.data.errors[0]?.msg || err.message || "Validation failed"
        );
      } else {
        setSubmitError(
          err.message || "Unable to register company. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const passwordValue = formValues.password;
  const passwordChecks = [
    {
      label: "8–72 UTF-8 bytes",
      met:
        passwordValue.length > 0 &&
        getUtf8ByteLength(passwordValue) >= 8 &&
        getUtf8ByteLength(passwordValue) <= 72,
    },
    { label: "Uppercase & lowercase", met: /[A-Z]/.test(passwordValue) && /[a-z]/.test(passwordValue) },
    { label: "Number", met: /[0-9]/.test(passwordValue) },
    { label: "Special character", met: /[^A-Za-z0-9\s]/.test(passwordValue) },
  ];

  const inputBaseClass = (hasError) =>
    `mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm text-slate-800 outline-none transition ${
      hasError
        ? "border-red-300 bg-red-50/40 focus:border-red-500 focus:bg-white"
        : "border-slate-200 bg-[#F5F7FB]/70 focus:border-[#7256C7] focus:bg-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-800 antialiased">
      {/* Top Bar */}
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
              Home
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-[#17365D]/20 bg-white px-4 py-2 text-sm font-semibold text-[#17365D] transition hover:border-[#7256C7] hover:text-[#7256C7]"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Onboarding Info Panel */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#17365D] p-8 text-white shadow-xl shadow-[#17365D]/15">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-slate-100">
                <span className="h-2 w-2 rounded-full bg-[#7256C7]" />
                MARKAZ – Your Business. One Place.
              </span>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
                Register Your Company
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Provision an isolated company workspace and your primary Admin
                account in seconds. Everything your team needs—employees,
                customers, orders, invoices, and analytics—ready from day one.
              </p>

              <ul className="mt-8 space-y-4 text-sm text-slate-200">
                {[
                  "Dedicated multi-tenant company workspace",
                  "First Company Admin account provisioned atomically",
                  "Strong password security & HS256 JWT authentication",
                  "Role-based permissions for Admin, Manager & Employee",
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
                Already have a workspace account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-white underline decoration-[#7256C7] underline-offset-4 hover:text-[#c7b9f5]"
                >
                  Sign in here
                </Link>
              </div>
            </div>
          </div>

          {/* Right Registration Form Card */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-[#17365D]/8 sm:p-9">
              <h2 className="text-xl font-bold text-[#17365D]">
                Company &amp; Admin Details
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Complete the form below to create your company workspace.
              </p>

              {successMessage && (
                <div
                  role="status"
                  className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-800"
                >
                  <p className="font-semibold">{successMessage}</p>
                  <Link
                    to="/login"
                    className="mt-1 inline-block text-xs font-semibold text-emerald-700 underline"
                  >
                    Go to Login now →
                  </Link>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
                >
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="companyName"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Company Name
                    </label>
                    <input
                      id="companyName"
                      name="companyName"
                      type="text"
                      value={formValues.companyName}
                      onChange={handleFieldChange("companyName")}
                      placeholder="Acme Enterprises"
                      maxLength={100}
                      disabled={submitting || Boolean(successMessage)}
                      className={inputBaseClass(Boolean(fieldErrors.companyName))}
                    />
                    {fieldErrors.companyName && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.companyName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="companyEmail"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Company Email
                    </label>
                    <input
                      id="companyEmail"
                      name="companyEmail"
                      type="email"
                      value={formValues.companyEmail}
                      onChange={handleFieldChange("companyEmail")}
                      placeholder="contact@company.com"
                      maxLength={150}
                      disabled={submitting || Boolean(successMessage)}
                      className={inputBaseClass(Boolean(fieldErrors.companyEmail))}
                    />
                    {fieldErrors.companyEmail && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.companyEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="adminName"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Admin Name
                    </label>
                    <input
                      id="adminName"
                      name="adminName"
                      type="text"
                      value={formValues.adminName}
                      onChange={handleFieldChange("adminName")}
                      placeholder="Ayesha Khan"
                      maxLength={100}
                      disabled={submitting || Boolean(successMessage)}
                      className={inputBaseClass(Boolean(fieldErrors.adminName))}
                    />
                    {fieldErrors.adminName && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.adminName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="adminEmail"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Admin Email
                    </label>
                    <input
                      id="adminEmail"
                      name="adminEmail"
                      type="email"
                      value={formValues.adminEmail}
                      onChange={handleFieldChange("adminEmail")}
                      placeholder="admin@company.com"
                      maxLength={150}
                      disabled={submitting || Boolean(successMessage)}
                      className={inputBaseClass(Boolean(fieldErrors.adminEmail))}
                    />
                    {fieldErrors.adminEmail && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.adminEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={formValues.password}
                        onChange={handleFieldChange("password")}
                        placeholder="Create a strong password"
                        disabled={submitting || Boolean(successMessage)}
                        className={`${inputBaseClass(Boolean(fieldErrors.password))} pr-16`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.5 text-xs font-semibold text-[#7256C7] hover:text-[#17365D]"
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

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={formValues.confirmPassword}
                        onChange={handleFieldChange("confirmPassword")}
                        placeholder="Re-enter your password"
                        disabled={submitting || Boolean(successMessage)}
                        className={`${inputBaseClass(
                          Boolean(fieldErrors.confirmPassword)
                        )} pr-16`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.5 text-xs font-semibold text-[#7256C7] hover:text-[#17365D]"
                      >
                        {showConfirmPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                {/* Live Password Strength Checklist */}
                <div className="rounded-2xl border border-slate-200/80 bg-[#F5F7FB] p-4">
                  <p className="text-xs font-semibold text-[#17365D]">
                    Password Requirements
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {passwordChecks.map((check) => (
                      <div
                        key={check.label}
                        className={`flex items-center gap-2 text-xs ${
                          check.met ? "font-semibold text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            check.met ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                        {check.label}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || Boolean(successMessage)}
                  className="w-full rounded-xl bg-[#7256C7] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#7256C7]/25 transition-all hover:-translate-y-0.5 hover:bg-[#6045b5] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {submitting ? "Registering Company..." : "Register Company"}
                </button>

                <p className="text-center text-xs text-slate-500">
                  Already registered?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-[#17365D] hover:text-[#7256C7]"
                  >
                    Sign in to your account
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default RegisterCompany;
