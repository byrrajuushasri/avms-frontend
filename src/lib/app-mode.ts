/**
 * "App mode": the website opened as the installed app (PWA), from the home
 * screen. In app mode <html data-app="1"> is set, which hides the website
 * header/footer and shows the app top bar + bottom tabs (see globals.css).
 *
 * Also previewable in a normal browser: open any page with ?app-preview=1
 * (and ?app-preview=0 to leave the preview).
 */
export const APP_PREVIEW_KEY = "avms_app_preview";

/**
 * Runs in <head> before the first paint (no flash of the website header).
 * In the app, "/" and "/app" have no page of their own: they go straight to
 * Profiles (logged in) or Login, before anything is drawn. A signed-in super
 * admin goes to the admin app screens instead.
 */
export const APP_MODE_SCRIPT = `(function(){try{var d=document.documentElement,q=location.search;if(/[?&]app-preview=1/.test(q))sessionStorage.setItem("${APP_PREVIEW_KEY}","1");if(/[?&]app-preview=0/.test(q))sessionStorage.removeItem("${APP_PREVIEW_KEY}");if(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true||sessionStorage.getItem("${APP_PREVIEW_KEY}")==="1"){d.setAttribute("data-app","1");var p=location.pathname;if(p==="/"||p==="/app"||p==="/app/"){var t=localStorage.getItem("access_token")?"/search":"/login";try{var a=JSON.parse(localStorage.getItem("admin")||"null");a=a&&(a.user||a);if((localStorage.getItem("adminToken")||localStorage.getItem("token"))&&a&&a.role==="super_admin")t="/admin/app"}catch(e){}if(localStorage.getItem("avms_view_as")&&localStorage.getItem("access_token"))t="/search";location.replace(t+q+location.hash)}}else d.removeAttribute("data-app")}catch(e){}})()`;

export function isAppMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      sessionStorage.getItem(APP_PREVIEW_KEY) === "1"
    );
  } catch {
    return false;
  }
}
