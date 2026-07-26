// ============================================
// GLOBAL APP UTILITIES  (talks to the Django backend)
// ============================================
//
// CHANGE FROM THE ORIGINAL app.js:
// The old version stored EVERYTHING (users, sessions, progress) inside
// localStorage and never left the browser. This version keeps only the
// LOGIN TOKENS and a small "who am I" snapshot in localStorage - all
// real data (sessions, students, chat, scores...) now lives on the
// Django server and is fetched with the API helper below.

// ---- 1. Where is the backend running? -------------------------------
// While you are developing on your own computer, Django's dev server
// runs at this address. When you deploy the backend for real, change
// ONLY this one line - nothing else in the whole frontend needs to change.
const API_BASE_URL = "http://127.0.0.1:8000/api";

// ============================================
// STOP IF OPENED VIA file:// (double-clicked instead of served)
// ============================================
// This is, by far, the most common reason "nothing works": opening an
// HTML file directly (double-click, or File -> Open in the browser)
// loads it at an address starting with file:///... instead of
// http://.... Browsers deliberately cripple file:// pages for
// security - they cannot reliably talk to any server, no matter how
// correctly the backend/CORS is configured. There is no code fix for
// this; the page MUST be served over http://.
//
// Rather than let every button on the page silently fail one by one,
// we detect this immediately and show one unmissable banner + stop
// every form on the page from submitting the wrong way.
if (window.location.protocol === "file:") {
    document.addEventListener("DOMContentLoaded", () => {
        const banner = document.createElement("div");
        banner.style.cssText =
            "position:fixed;top:0;left:0;right:0;z-index:99999;background:#c0392b;" +
            "color:#fff;padding:14px 20px;font-family:sans-serif;font-size:14px;" +
            "text-align:center;box-shadow:0 2px 10px rgba(0,0,0,0.4);";
        banner.innerHTML =
            "⚠️ <strong>This page was opened directly from a file (file:// address).</strong> " +
            "It cannot talk to the backend this way, on purpose - browsers block it for security. " +
            "Serve this folder with a local web server instead " +
            "(e.g. run <code>python -m http.server 5500</code> in the <code>frontend</code> folder, " +
            "then open <code>http://127.0.0.1:5500</code>). See docs/USER_GUIDE.md.";
        document.body.prepend(banner);

        // Stop every form from doing a native (broken) submit, so you
        // get this message instead of a confusing browser-level error.
        document.querySelectorAll("form").forEach((form) => {
            form.addEventListener("submit", (e) => {
                e.preventDefault();
                alert("This page was opened as a local file and cannot submit data. Please open it through http://127.0.0.1:5500 instead - see docs/USER_GUIDE.md.");
            });
        });
    });
}

const App = {
    // ---- reading/writing the small "who am I" snapshot ----------------
    getUser() {
        return JSON.parse(localStorage.getItem("current_user") || "null");
    },

    setUser(user) {
        localStorage.setItem("current_user", JSON.stringify(user));
    },

    // ---- reading/writing the JWT login tokens --------------------------
    getAccessToken() {
        return localStorage.getItem("access_token");
    },

    getRefreshToken() {
        return localStorage.getItem("refresh_token");
    },

    setTokens(access, refresh) {
        localStorage.setItem("access_token", access);
        if (refresh) localStorage.setItem("refresh_token", refresh);
    },

    logout() {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("current_user");
        if (
            window.location.pathname.includes("/student-pages/") ||
            window.location.pathname.includes("/instructor-pages/") ||
            window.location.pathname.includes("/institution-pages/")
        ) {
            window.location.href = "../login.html";
        } else {
            window.location.href = "login.html";
        }
    },

    // ---- THE CORE HELPER: every page calls this instead of fetch() ------
    // Usage:  await App.api("/instructor/sessions/", { method: "GET" })
    //         await App.api("/auth/register/", { method: "POST", body: {...} })
    //
    // What it does for you automatically:
    //   1. Adds the API_BASE_URL prefix.
    //   2. Turns a plain JS object "body" into a JSON string.
    //   3. Attaches "Authorization: Bearer <token>" if the user is logged in.
    //   4. If the access token expired (401), it tries ONE silent refresh
    //      using the refresh token, then retries the request once.
    //   5. Throws a normal JS Error with a readable message on failure,
    //      so calling code can just wrap the call in try/catch.
    async api(path, { method = "GET", body = null, isFormData = false } = {}) {
        const headers = {};
        if (!isFormData) headers["Content-Type"] = "application/json";

        const token = App.getAccessToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;

        // DIAGNOSTIC: every request this app makes is logged to the
        // browser console (F12 -> Console tab). If something "doesn't
        // work," this is the first place to look - it tells you the
        // exact address that was called and exactly what came back.
        console.log(`[App.api] ${method} ${API_BASE_URL}${path}`, body || "");

        let response;
        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method,
                headers,
                body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
            });
        } catch (networkError) {
            // fetch() only throws for NETWORK-level failures - the
            // backend server isn't running, the address/port is wrong,
            // or a CORS policy blocked it outright. A raw
            // "TypeError: Failed to fetch" means nothing to most
            // people, so we replace it with a specific, actionable
            // message instead.
            console.error("[App.api] network error - is the backend running?", networkError);
            throw new Error(
                `Could not reach the backend at ${API_BASE_URL}. ` +
                `Make sure "python manage.py runserver" is running, and that ` +
                `you opened this page through http:// (not by double-clicking the file).`
            );
        }

        console.log(`[App.api] <- ${response.status} ${method} ${path}`);

        // Access token expired -> try to refresh it ONE time.
        if (response.status === 401 && App.getRefreshToken()) {
            const refreshed = await App._refreshAccessToken();
            if (refreshed) {
                headers["Authorization"] = `Bearer ${App.getAccessToken()}`;
                const retry = await fetch(`${API_BASE_URL}${path}`, {
                    method,
                    headers,
                    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
                });
                return App._parseResponse(retry);
            }
            // Refresh failed too - the session is really over.
            App.logout();
            return;
        }

        return App._parseResponse(response);
    },

    async _refreshAccessToken() {
        try {
            const res = await fetch(`${API_BASE_URL}/auth/login/refresh/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refresh: App.getRefreshToken() }),
            });
            if (!res.ok) return false;
            const data = await res.json();
            App.setTokens(data.access, null);
            return true;
        } catch (e) {
            return false;
        }
    },

    async _parseResponse(response) {
        // DELETE requests often return an empty body - guard against
        // trying to JSON-parse "nothing".
        const text = await response.text();
        const data = text ? JSON.parse(text) : null;

        if (!response.ok) {
            // DRF validation errors look like {"field": ["message"]} -
            // this turns that into one readable sentence for a toast/alert.
            const message = App._extractErrorMessage(data);
            throw new Error(message);
        }
        return data;
    },

    _extractErrorMessage(data) {
        if (!data) return "Something went wrong. Please try again.";
        if (typeof data.detail === "string") return data.detail;
        if (typeof data === "string") return data;
        // Grab the first error message out of a {field: [messages]} object.
        const firstKey = Object.keys(data)[0];
        const firstValue = data[firstKey];
        if (Array.isArray(firstValue)) return firstValue[0];
        return String(firstValue);
    },

    showToast(message) {
        const existing = document.querySelector(".toast");
        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.add("hidden");
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
        });
    },
};

// ============================================
// NAVIGATION FUNCTIONS  (unchanged from the original)
// ============================================

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    const mainContent = document.getElementById("mainContent");
    if (sidebar) sidebar.classList.toggle("collapsed");
    if (mainContent) mainContent.classList.toggle("expanded");
}

// Several pages still have onclick="handleLogout()" hard-coded in their
// HTML (from before app.js existed). Rather than editing every single
// page, we keep this one small wrapper around App.logout() so those
// buttons keep working without any HTML changes.
function handleLogout() {
    App.logout();
}

function showSection(section) {
    document.querySelectorAll(".content-section").forEach((el) => el.classList.remove("active"));
    const target = document.getElementById("section-" + section);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach((el) => {
        if (el.textContent.trim().toLowerCase().includes(section)) {
            el.classList.add("active");
        }
    });
}

// ============================================
// NEVER FAIL SILENTLY
// ============================================
// Before this was added, a JavaScript error anywhere on the page (a
// typo, a missing element, anything) would only show up in the
// browser's DevTools console - invisible to anyone who doesn't have
// that open, which looks exactly like "the button just doesn't do
// anything." These two listeners catch EVERY uncaught error and
// EVERY rejected promise (e.g. a failed `await App.api(...)` that
// wasn't wrapped in try/catch) and show it as a toast, so a broken
// button always tells you WHY it's broken.
window.addEventListener("error", (event) => {
    console.error("[Uncaught error]", event.error || event.message);
    if (typeof App !== "undefined") {
        App.showToast("⚠️ Something went wrong: " + (event.message || "see console (F12) for details"));
    }
});

window.addEventListener("unhandledrejection", (event) => {
    console.error("[Unhandled promise rejection]", event.reason);
    if (typeof App !== "undefined") {
        const msg = event.reason && event.reason.message ? event.reason.message : String(event.reason);
        App.showToast("⚠️ " + msg);
    }
});

// ============================================
// INITIALIZE ON PAGE LOAD
// ============================================

document.addEventListener("DOMContentLoaded", () => {
    const user = App.getUser();

    if (
        window.location.pathname.includes("login.html") ||
        window.location.pathname.includes("sign-up.html") ||
        window.location.pathname.endsWith("/") ||
        window.location.pathname.includes("index.html")
    ) {
        return;
    }

    // No access token -> the user was never logged in (or logged out).
    if (!user || !App.getAccessToken()) {
        window.location.href = "../login.html";
        return;
    }

    const userNameEl = document.getElementById("userName");
    const userAvatarEl = document.getElementById("userAvatar");
    if (userNameEl) userNameEl.textContent = user.name || "User";
    if (userAvatarEl) userAvatarEl.textContent = (user.name || "U")[0].toUpperCase();
});
