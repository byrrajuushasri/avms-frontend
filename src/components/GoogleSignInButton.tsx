"use client";

import { useEffect, useRef, useState } from "react";

/** Public OAuth client ID (not a secret). Without it the button is hidden. */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

type GoogleIdApi = {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdApi } };
  }
}

let scriptPromise: Promise<void> | null = null;
// The login page renders the button in both its web and app views; Google's
// script is initialized once and hands the credential to the latest handler.
let initialized = false;
let currentHandler: ((credential: string) => void) | null = null;
const loadScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Google sign-in could not be loaded."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

/**
 * Google's own "Sign in with Google" button. Gives the Google ID token
 * (credential) to onCredential; the backend checks it.
 */
export default function GoogleSignInButton({
  onCredential,
  disabled,
  error,
  text = "continue_with",
}: {
  onCredential: (credential: string) => void;
  disabled?: boolean;
  error?: string;
  /** Google's button wording: "Continue with Google" or "Sign in with Google". */
  text?: "continue_with" | "signin_with";
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    currentHandler = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        const api = window.google?.accounts?.id;
        const element = holder.current;
        if (cancelled || !api || !element) return;
        if (!initialized) {
          initialized = true;
          api.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (response) => {
              if (response.credential) currentHandler?.(response.credential);
            },
            ux_mode: "popup",
            auto_select: false,
            cancel_on_tap_outside: true,
          });
        }
        element.innerHTML = "";
        api.renderButton(element, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text,
          logo_alignment: "center",
          width: Math.min(400, Math.max(240, Math.floor(element.getBoundingClientRect().width) || 320)),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID || failed) return null;

  return (
    <div className={disabled ? "pointer-events-none opacity-60" : ""}>
      <div className="my-1 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        or
        <span className="h-px flex-1 bg-gray-200" />
      </div>
      <div ref={holder} className="mt-3 flex min-h-11 w-full justify-center" />
      {error ? (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-center text-sm font-medium text-[#800018]">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-center text-xs text-gray-500">
          Use the Gmail address you registered with.
        </p>
      )}
    </div>
  );
}
