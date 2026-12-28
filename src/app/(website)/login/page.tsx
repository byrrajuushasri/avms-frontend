"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import RegistrationPolicy from "@/components/matrimony/RegistrationPolicy";
import PageHero from "@/components/PageHero";
import { requestExtensionWithCredentials } from "@/lib/matrimony-registrations";

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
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
        throw new Error(
          "Use your Matrimony account email and password to log in here."
        );
      }

      localStorage.removeItem("adminToken");
      localStorage.removeItem("token");
      localStorage.removeItem("admin");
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

  const inputCls =
    "mt-2 h-14 w-full rounded-2xl border border-[#b9a3a6] bg-white px-4 text-base text-gray-900 outline-none transition placeholder:text-[#8f7a7d] focus:border-[#800018] focus:ring-2 focus:ring-[#800018]/15";

  return (
    <section className="min-h-[70vh] bg-white">
      <PageHero title="మళ్లీ స్వాగతం" subtitle="Welcome back. Log in to view profiles." width="max-w-md" />

      <div className="mx-auto max-w-md px-6 pb-10 pt-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="login-email" className="text-[15px] font-bold text-gray-900">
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

          <div>
            <label htmlFor="login-password" className="text-[15px] font-bold text-gray-900">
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
                className="absolute right-1 top-2 flex h-14 items-center px-4 text-[15px] font-bold text-[#800018]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-3 text-[15px] text-gray-800">
              <input type="checkbox" className="h-5 w-5 accent-[#800018]" />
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
                  <label htmlFor="extension-note" className="block text-sm font-medium text-gray-700">
                    Message to the AVMS administration (optional)
                  </label>
                  <textarea
                    id="extension-note"
                    rows={2}
                    maxLength={1000}
                    value={extensionNote}
                    onChange={(event) => setExtensionNote(event.target.value)}
                    className="w-full rounded-xl border border-[#b9a3a6] bg-white p-3 text-sm outline-none focus:border-[#800018] focus:ring-2 focus:ring-[#800018]/15"
                  />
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
            className="h-14 w-full rounded-2xl bg-[#800018] text-lg font-bold text-white transition hover:bg-[#600012] disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-gray-200 pt-7">
          <p className="text-[17px] font-bold text-gray-900">New here?</p>
          <Link
            href="/register"
            className="flex h-12 items-center rounded-2xl border-2 border-[#800018] px-6 text-[17px] font-bold text-[#800018] transition hover:bg-[#fbf1f2]"
          >
            Register free
          </Link>
        </div>
      </div>
    </section>
  );
}
