"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaEnvelope, FaLock, FaHeart } from "react-icons/fa";
import RegistrationPolicy from "@/components/matrimony/RegistrationPolicy";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { AuthLogo, AuthSocialLinks } from "@/components/app/AuthApp";
import { requestExtensionWithCredentials } from "@/lib/matrimony-registrations";
import { isAppMode } from "@/lib/app-mode";

/** Roles allowed into the admin panel (same list as the admin login page). */
const ADMIN_ROLES = ["super_admin", "state_admin", "district_admin", "mandal_admin", "sangam_admin"];

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [googleError, setGoogleError] = useState("");
  const [loading, setLoading] = useState(false);
  // Set when the registration has expired: the user can ask for an extension.
  const [expired, setExpired] = useState(false);
  const [extensionNote, setExtensionNote] = useState("");
  const [extensionSending, setExtensionSending] = useState(false);
  const [extensionMessage, setExtensionMessage] = useState("");
  const [extensionError, setExtensionError] = useState("");

  const sendExtensionRequest = async () => {
    setExtensionError("");
    setExtensionMessage("");
    if (!login.trim() || !password) {
      setExtensionError("Enter your email address and password above.");
      return;
    }
    try {
      setExtensionSending(true);
      await requestExtensionWithCredentials({
        email: login.trim(),
        password,
        note: extensionNote.trim() || undefined,
      });
      setExtensionMessage(
        "Your extension request has been sent. The AVMS administration will contact you about the volunteer contribution. Your account is reactivated after approval."
      );
    } catch (requestError) {
      setExtensionError(
        requestError instanceof Error ? requestError.message : "Could not send the request."
      );
    } finally {
      setExtensionSending(false);
    }
  };

  const backendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://avms-backend-production.up.railway.app";

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setGoogleError("");
    setExpired(false);

    if (!login.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }

    try {
      setLoading(true);

      // Matrimony accounts sign in against the Matrimony table only.
      const response = await fetch(`${backendUrl}/auth/matrimony/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: login.trim(),
          password,
        }),
      });

      // Installed app: one login screen for members and admins. When the
      // details are not a Matrimony account, try them as an admin account.
      if (response.status === 401 && isAppMode() && (await tryAdminLogin())) return;

      await finishLogin(response, "Use your Matrimony account email and password to log in here.");
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /**
   * App only: signs in an admin (Membership table, admin role) with the same
   * form. Saves the admin session in its own keys (as the admin login page
   * does) and opens the admin screens. Returns false when it is not an admin.
   */
  const tryAdminLogin = async () => {
    try {
      const response = await fetch(`${backendUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login: login.trim(), password }),
      });
      const data = await response.json().catch(() => null);
      const role = String(data?.user?.role || "");
      if (!response.ok || !data?.access_token || !ADMIN_ROLES.includes(role)) return false;
      localStorage.setItem("adminToken", data.access_token);
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("admin", JSON.stringify(data.user));
      router.replace(role === "super_admin" ? "/admin/app" : "/admin/dashboard");
      return true;
    } catch {
      return false;
    }
  };

  // Sign in with Google: the backend checks Google's token and finds the
  // Matrimony registration with that Gmail address.
  const handleGoogleCredential = async (credential: string) => {
    setError("");
    setGoogleError("");
    setExpired(false);
    try {
      setLoading(true);
      const response = await fetch(`${backendUrl}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      await finishLogin(response, "Use the Gmail address of your Matrimony registration.");
    } catch (loginError) {
      setGoogleError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const finishLogin = async (response: Response, wrongAccountMessage: string) => {
      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Unable to log in. Check your credentials.";
        setExpired(data?.code === "REGISTRATION_EXPIRED");
        throw new Error(message);
      }

      if (!data?.access_token || !data?.user) {
        throw new Error("Login information was not received from the server.");
      }

      if (data.user.account_type !== "matrimonial") {
        throw new Error(wrongAccountMessage);
      }

      // The admin session (adminToken / admin) is kept: member and admin
      // logins use separate keys.
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Email links send members here with ?next=/profile/123; only same-site
      // paths are followed.
      const next = new URLSearchParams(window.location.search).get("next");
      const safeNext =
        next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
          ? next
          : "/search";
      router.replace(safeNext);
  };

  const inputCls =
    "h-14 w-full rounded-2xl border border-[#b9a3a6] bg-white px-4 text-base text-gray-900 outline-none transition placeholder:text-[#8f7a7d] focus:border-[#800018] focus:ring-2 focus:ring-[#800018]/15";

  // Website: the original design.
  const webView = (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#fffaf0] via-white to-white">

      {/* Background Blur */}
      <div className="absolute -left-52 top-24 w-[500px] h-[500px] rounded-full bg-pink-200/40 blur-[120px]" />
      <div className="absolute -right-56 bottom-0 w-[520px] h-[520px] rounded-full bg-rose-200/40 blur-[120px]" />
      <div className="absolute right-24 top-16 w-60 h-60 rounded-full bg-pink-100/60 blur-[90px]" />
      <div className="absolute left-20 bottom-20 w-48 h-48 rounded-full bg-rose-100/70 blur-[70px]" />

      {/* Floating Hearts */}
      <FaHeart className="absolute left-10 top-52 text-pink-300 text-7xl opacity-20 rotate-12" />
      <FaHeart className="absolute right-24 top-36 text-pink-300 text-5xl opacity-20" />
      <FaHeart className="absolute right-24 bottom-28 text-rose-300 text-8xl opacity-20" />
      <FaHeart className="absolute left-1/2 bottom-20 text-pink-200 text-6xl opacity-20" />

     
      {/* Login Card */}
      <div className="relative z-10 flex items-center justify-center px-6 pt-10 pb-6">

        <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-[30px] border border-pink-100 shadow-[0_20px_60px_rgba(233,30,99,0.12)] p-10">

          {/* Heading */}

          <div className="text-center">

          <h2 className="text-2xl  text-[#800018]">
              Welcome Back!
            </h2>

            <p className="text-gray-500 mt-2">
              Login to continue your journey
            </p>

          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">

            {/* Email */}

            <div className="of">

              <label className="of-label">
                Email Address
              </label>

              <div className="flex items-center h-12 px-4 rounded-xl border border-[#f2d9df] bg-white focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-pink-100 transition-all">

                <FaEnvelope className="text-[#800018] mr-3" />

                <input
                  type="email"
                  value={login}
                  onChange={(event) => setLogin(event.target.value)}
                  placeholder="Enter your registered email"
                  autoComplete="username"
                  required
                  className="w-full outline-none text-sm"
                />

              </div>

            </div>

            {/* Password */}

            <div>

              <div className="of">

                <label className="of-label">
                  Password
                </label>

              <div className="flex items-center h-12 px-4 rounded-xl border border-[#f2d9df] bg-white focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-pink-100 transition-all">

                <FaLock className="text-[#800018] mr-3" />

                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full outline-none text-sm"
                />

              </div>

              </div>

              <div className="mt-2 text-right">
                <Link
                  href="/forgot-password"
                  className="text-sm text-[#800018] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

            </div>

            {error && (
              <p role="alert" className="text-sm text-[#800018]">
                {error}
              </p>
            )}

            {expired && (
              <div className="space-y-3 rounded-2xl border border-[#a67816]/40 bg-[#fffaf0] p-4">
                <RegistrationPolicy compact />
                {extensionMessage ? (
                  <p role="status" className="rounded-xl bg-green-50 p-3 text-sm font-medium text-green-800">
                    {extensionMessage}
                  </p>
                ) : (
                  <>
                    <div className="of pt-2 [--of-bg:#fffaf0]">
                      <label htmlFor="extension-note" className="of-label top-2!">
                        Message to the AVMS administration (optional)
                      </label>
                      <textarea
                        id="extension-note"
                        rows={2}
                        maxLength={1000}
                        value={extensionNote}
                        onChange={(event) => setExtensionNote(event.target.value)}
                        className="w-full rounded-xl border border-[#f2d9df] bg-white p-3 pt-4 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-pink-100"
                      />
                    </div>
                    {extensionError && (
                      <p role="alert" className="text-sm text-[#800018]">{extensionError}</p>
                    )}
                    <button
                      type="button"
                      disabled={extensionSending}
                      onClick={() => void sendExtensionRequest()}
                      className="h-11 w-full rounded-xl bg-[#800018] text-sm font-semibold text-white hover:bg-[#600012] disabled:opacity-60"
                    >
                      {extensionSending ? "Sending…" : "Request 180-day extension"}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Remember */}

            <div className="flex justify-between items-center">

              <label className="flex items-center gap-2 text-sm text-gray-600">

                <input
                  type="checkbox"
                  className="accent-[#800018]"
                />

                Remember Me

              </label>

            </div>

            {/* Login */}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#d81b60] via-[#e91e63] to-[#f06292] text-white font-semibold shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
            >
              {loading ? "Logging in..." : "Login"}
            </button>

            <GoogleSignInButton onCredential={handleGoogleCredential} disabled={loading} error={googleError} />

            {/* Register */}

            <p className="text-center text-sm text-gray-600">

              Don&apos;t have an account?

              <Link
                href="/register"
                className="ml-1 font-semibold text-[#800018] hover:underline"
              >
                Register for Matrimony
              </Link>

            </p>

          </form>

        </div>

      </div>

    </section>
  );

  // Installed app: full-screen login (no top bar or bottom tabs).
  const appView = (
    <section className="auth-app">
      <div className="mx-auto flex max-w-md flex-col px-6 pb-10 pt-14">
        <div className="flex flex-col items-center text-center">
          <AuthLogo size={104} />
          <h1 className="mt-6 text-[28px] font-bold tracking-tight text-[#2b1416]">Welcome back</h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="of">
            <label htmlFor="login-email" className="of-label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={login}
              onChange={(event) => setLogin(event.target.value)}
              placeholder="name@example.com"
              autoComplete="username"
              required
              className={inputCls}
            />
          </div>

          <div className="of">
            <label htmlFor="login-password" className="of-label">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                required
                className={`${inputCls} pr-20`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1 top-0 flex h-[3.25rem] items-center px-4 text-[15px] font-bold text-[#800018]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-3 text-[15px] text-gray-800">
              <input type="checkbox" className="h-5 w-5 rounded accent-[#800018]" />
              Remember me
            </label>
            <Link href="/forgot-password" className="text-[15px] font-bold text-[#800018] hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-[#800018]">
              {error}
            </p>
          )}

          {expired && (
            <div className="space-y-3 rounded-2xl border border-[#a67816]/40 bg-[#fffaf0] p-4">
              <RegistrationPolicy compact />
              {extensionMessage ? (
                <p role="status" className="rounded-xl bg-green-50 p-3 text-sm font-medium text-green-800">
                  {extensionMessage}
                </p>
              ) : (
                <>
                  <div className="of pt-2 [--of-bg:#fffaf0]">
                    <label htmlFor="app-extension-note" className="of-label top-2!">
                      Message to the AVMS administration (optional)
                    </label>
                    <textarea
                      id="app-extension-note"
                      rows={2}
                      maxLength={1000}
                      value={extensionNote}
                      onChange={(event) => setExtensionNote(event.target.value)}
                      className="w-full rounded-xl border border-[#b9a3a6] bg-white p-3 pt-4 text-sm outline-none focus:border-[#800018] focus:ring-2 focus:ring-[#800018]/15"
                    />
                  </div>
                  {extensionError && (
                    <p role="alert" className="text-sm text-[#800018]">{extensionError}</p>
                  )}
                  <button
                    type="button"
                    disabled={extensionSending}
                    onClick={() => void sendExtensionRequest()}
                    className="h-11 w-full rounded-xl bg-[#800018] text-sm font-semibold text-white hover:bg-[#600012] disabled:opacity-60"
                  >
                    {extensionSending ? "Sending…" : "Request 180-day extension"}
                  </button>
                </>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-[3.25rem] w-full rounded-full bg-[#800018] text-lg font-bold text-white shadow-[0_8px_20px_rgba(128,0,24,0.22)] transition hover:bg-[#600012] active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>

          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            disabled={loading}
            error={googleError}
            text="signin_with"
          />
        </form>

        <p className="mt-7 text-center text-[17px] text-[#6b5558]">
          New here?
          <Link href="/register" className="ml-2 font-bold text-[#800018] hover:underline">
            Register free
          </Link>
        </p>

        <div className="mt-6">
          <AuthSocialLinks />
        </div>
      </div>
    </section>
  );

  return (
    <>
      <div className="web-only">{webView}</div>
      <div className="app-only">{appView}</div>
    </>
  );
}
