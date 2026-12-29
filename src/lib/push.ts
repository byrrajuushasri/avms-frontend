/**
 * Phone notifications (Web Push) for Matrimony members.
 *
 * Free: uses the browser's own push service. The backend sends
 * notifications when a member gets a request or a request is accepted.
 * The VAPID public key comes from the backend (/push/config), so the
 * website needs no extra setting.
 */

const backend = () =>
  (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://avms-backend-production.up.railway.app"
  ).replace(/\/+$/, "");

export type PushState =
  | "unsupported" // browser has no push (or not in production build)
  | "ios-install" // iPhone/iPad: works only from the home-screen app
  | "off" // backend has push switched off
  | "denied" // the member blocked notifications for this site
  | "ask" // can be turned on
  | "on"; // this device receives notifications

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const supported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

type PushConfig = { enabled: boolean; publicKey: string | null };
const OFF: PushConfig = { enabled: false, publicKey: null };

// Only an "on" answer is kept: when push is switched on later on the server,
// the next check sees it without reloading the page.
let configPromise: Promise<PushConfig> | null = null;
const getConfig = () => {
  configPromise ??= fetch(`${backend()}/push/config`, { cache: "no-store" })
    .then((response) => (response.ok ? (response.json() as Promise<PushConfig>) : OFF))
    .catch(() => OFF)
    .then((config) => {
      if (!config.enabled || !config.publicKey) configPromise = null;
      return config;
    });
  return configPromise;
};

/** The service worker (public/sw.js); registered by InstallApp in production. */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (process.env.NODE_ENV !== "production") return null;
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  return navigator.serviceWorker.ready;
}

function keyToBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

async function post(path: string, token: string, body: unknown) {
  const response = await fetch(`${backend()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Could not update notifications. Please try again.");
}

export async function getPushState(): Promise<PushState> {
  if (!supported()) return isIos() && !isStandalone() ? "ios-install" : "unsupported";
  if (process.env.NODE_ENV !== "production") return "unsupported";
  const config = await getConfig();
  if (!config.enabled || !config.publicKey) return "off";
  if (Notification.permission === "denied") return "denied";
  const reg = await registration();
  const subscription = await reg?.pushManager.getSubscription();
  return subscription && Notification.permission === "granted" ? "on" : "ask";
}

/** The browser's push service can hang on a bad network: give up after 20s. */
function withTimeout<T>(promise: Promise<T>, ms = 20000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Could not turn on alerts. Check your internet and try again.")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function enable(path: string, token: string): Promise<PushState> {
  const config = await getConfig();
  if (!config.enabled || !config.publicKey) return "off";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "ask";
  const reg = await registration();
  if (!reg) return "unsupported";
  let subscription = await reg.pushManager.getSubscription();
  subscription ??= await withTimeout(
    reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyToBytes(config.publicKey),
    }),
  );
  await post(path, token, subscription.toJSON());
  return "on";
}

/** Asks permission (must run from a tap) and registers this device for the member. */
export const enablePush = (token: string) => enable("/push/subscribe", token);

/** Admin: registers this device for "Send me a test". */
export const enableAdminTestPush = (adminToken: string) => enable("/push/admin/subscribe", adminToken);

/** Admin: stops test messages on this device. */
export async function disableAdminTestPush(adminToken: string): Promise<PushState> {
  const reg = supported() ? await registration() : null;
  const subscription = await reg?.pushManager.getSubscription();
  if (subscription) {
    await post("/push/admin/unsubscribe", adminToken, { endpoint: subscription.endpoint }).catch(() => undefined);
    await subscription.unsubscribe().catch(() => false);
  }
  return "ask";
}

/** Stops notifications on this device. */
export async function disablePush(token: string | null): Promise<PushState> {
  const reg = supported() ? await registration() : null;
  const subscription = await reg?.pushManager.getSubscription();
  if (subscription) {
    if (token) await post("/push/unsubscribe", token, { endpoint: subscription.endpoint }).catch(() => undefined);
    await subscription.unsubscribe().catch(() => false);
  }
  return "ask";
}

/** On logout: this phone must not keep getting the member's notifications. */
export function stopPushOnLogout() {
  try {
    const token = localStorage.getItem("access_token");
    void disablePush(token).catch(() => undefined);
  } catch {
    // Logging out works the same without it.
  }
}
