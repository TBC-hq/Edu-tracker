const API_BASE_URL = "http://127.0.0.1:8000/api";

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

        document.querySelectorAll("form").forEach((form) => {
            form.addEventListener("submit", (e) => {
                e.preventDefault();
                alert("This page was opened as a local file and cannot submit data. Please open it through http://127.0.0.1:5500 instead - see docs/USER_GUIDE.md.");
            });
        });
    });
}

const App = {
    // reading/writing the small "who am I" snapshot 
    getUser() {
        return JSON.parse(localStorage.getItem("current_user") || "null");
    },

    setUser(user) {
        localStorage.setItem("current_user", JSON.stringify(user));
    },

    //  reading/writing the JWT login tokens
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


    async api(path, { method = "GET", body = null, isFormData = false } = {}) {
        const headers = {};
        if (!isFormData) headers["Content-Type"] = "application/json";

        const token = App.getAccessToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;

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

// NAVIGATION FUNCTIONS  (unchanged from the original)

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

// Preventing failing silently which i encountered from the 404 eroor.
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

// INITIALIZE ON PAGE LOAD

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
