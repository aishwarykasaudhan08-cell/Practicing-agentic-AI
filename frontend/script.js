// ==========================================
// HOSTELX — HOSTEL COMPLAINT TRACKER (API)
// ==========================================

// 1. BASE URL (Swap for production URL once deployed)
const API_BASE_URL = (
    localStorage.getItem("hostelx_api_url") || "http://localhost:5000"
).replace(/\/+$/, "");

// SELECTORS
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

// ROLE STATE ('student' | 'warden')
let currentRole = "student";
let currentUserId = "student-1";

// APP STATE (sourced strictly from backend API)
let complaints = [];
let isLoadingComplaints = false;
let lastApiError = null;
let lastFocusedElement = null;
let activePage = "overview";

let notifications = [
    {
        id: Date.now(),
        title: "Welcome to HOSTELX",
        message: "Connected to the Hostel Complaint Tracker API client. Submit or track grievances from the workspace.",
        time: new Date().toISOString(),
        read: false
    }
];

const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ==========================================
// CATEGORY, STATUS & ICON HELPERS
// ==========================================

const CATEGORY_LABELS = {
    electrical: "Electrical",
    plumbing: "Plumbing",
    cleaning: "Cleanliness",
    internet: "Internet / Wi-Fi",
    other: "Other"
};

const STATUS_LABELS = {
    open: "Pending",
    in_progress: "In Progress",
    resolved: "Resolved"
};

// Strict forward-only transitions enforced by backend
const ALLOWED_NEXT_STATUS = {
    open: ["open", "in_progress"],
    in_progress: ["in_progress", "resolved"],
    resolved: ["resolved"]
};

const ICONS = {
    electrical: `<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>`,
    plumbing: `<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>`,
    cleaning: `<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/>`,
    internet: `<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" x2="12.01" y1="20" y2="20"/>`,
    other: `<path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>`,
    bell: `<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>`,
    inbox: `<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>`,
    searchX: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m13.5 8.5-5 5"/><path d="m8.5 8.5 5 5"/>`,
    alert: `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
    checkCircle: `<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`,
    info: `<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>`,
    refresh: `<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>`,
    trash: `<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>`,
    plus: `<path d="M5 12h14"/><path d="M12 5v14"/>`,
    building: `<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/><path d="M8 10h.01"/>`
};

function iconSvg(name, size = 18) {
    const body = ICONS[name] || ICONS.other;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function categoryLabel(cat) {
    return CATEGORY_LABELS[cat] || cat || "Other";
}

function categoryClass(cat) {
    return ["electrical", "plumbing", "cleaning", "internet", "other"].includes(cat)
        ? `cat-${cat}`
        : "cat-other";
}

function categoryIcon(category, size = 18) {
    return iconSvg(CATEGORY_LABELS[category] ? category : "other", size);
}

function statusLabel(status) {
    return STATUS_LABELS[status] || status || "Pending";
}

function statusClass(status) {
    if (status === "in_progress") return "in-progress";
    if (status === "resolved") return "resolved";
    return "pending";
}

function hostelLabel(hostel = "") {
    const val = String(hostel).trim();
    if (!val) return "—";
    // Preserve readable label for legacy single-letter block values (A–D)
    return /^[A-Z]$/i.test(val) ? `Block ${val.toUpperCase()}` : val;
}

// ==========================================
// API CLIENT (Envelope: { success, data } / { success: false, message })
// ==========================================

function getAuthHeaders() {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem("hostelx_jwt");
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    } else {
        headers["x-user-id"] = currentUserId;
        headers["x-user-role"] = currentRole;
    }
    return headers;
}

async function apiRequest(path, options = {}) {
    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...(options.headers || {})
        }
    });

    let body = null;
    try {
        body = await res.json();
    } catch {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return null;
    }

    if (!res.ok || (body && body.success === false)) {
        throw new Error((body && body.message) || `Request failed (${res.status})`);
    }

    return body && "data" in body ? body.data : body;
}

function setApiBadge(state, label) {
    const badge = $("#apiBadge");
    if (!badge) return;
    badge.classList.remove("status-live", "status-degraded", "status-offline", "status-checking");
    badge.classList.add(`status-${state}`);
    badge.textContent = label;
}

async function checkApiHealth() {
    setApiBadge("checking", "CHECKING");
    try {
        const health = await apiRequest("/api/health");
        const ok = health && health.status === "ok";
        if (ok) {
            setApiBadge("live", health.database === "connected" ? "LIVE · DB OK" : "LIVE");
        } else {
            setApiBadge("degraded", "DEGRADED");
        }
        return ok;
    } catch {
        setApiBadge("offline", "OFFLINE");
        return false;
    }
}

async function loadComplaints() {
    const params = new URLSearchParams();
    const status = $("#statusFilter")?.value || "";
    const category = $("#categoryFilter")?.value || "";
    const block = $("#blockFilter")?.value || "";

    if (status) params.set("status", status);
    if (category) params.set("category", category);
    if (block) params.set("hostel_block", block);

    const qs = params.toString();
    isLoadingComplaints = true;
    lastApiError = null;
    renderLoadingSkeletons();
    updateClearFiltersVisibility();

    try {
        const data = await apiRequest(`/api/complaints${qs ? `?${qs}` : ""}`);
        complaints = Array.isArray(data) ? data : [];
        lastApiError = null;
        toggleOfflineBanner(false);
    } catch (err) {
        complaints = [];
        lastApiError = err.message || "Could not reach backend API.";
        toggleOfflineBanner(true, lastApiError);
        showToast(lastApiError, "error");
    } finally {
        isLoadingComplaints = false;
        refreshDashboard();
    }
}

function toggleOfflineBanner(show, detail = "") {
    const banner = $("#apiOfflineBanner");
    const text = $("#apiOfflineText");
    if (!banner) return;
    banner.hidden = !show;
    if (show && text) {
        text.textContent = detail
            ? `Unable to reach ${API_BASE_URL} (${detail}). Start the backend server and retry.`
            : `Could not connect to the HOSTELX server at ${API_BASE_URL}.`;
    }
}

// ==========================================
// UTILITIES
// ==========================================

function safe(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function shortId(id = "") {
    return String(id).length > 8 ? String(id).slice(0, 8) : String(id);
}

function formatDate(date) {
    if (!date) return "—";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleString([], {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function animateCounter(el, target, suffix = "") {
    if (!el) return;
    const end = Number(target) || 0;
    if (prefersReducedMotion()) {
        el.textContent = `${end}${suffix}`;
        return;
    }

    const start = Number(el.dataset.value || 0);
    el.dataset.value = String(end);
    if (start === end) {
        el.textContent = `${end}${suffix}`;
        return;
    }

    const duration = 380;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + (end - start) * eased);
        el.textContent = `${current}${suffix}`;
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }
    requestAnimationFrame(step);
}

function showToast(message, type = "info") {
    const toast = $("#toast");
    if (!toast) return;

    const iconName = type === "success" ? "checkCircle" : type === "error" ? "alert" : "info";
    const iconColor = type === "success" ? "var(--success-ink)" : type === "error" ? "var(--danger-ink)" : "var(--accent-ink)";

    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span style="color:${iconColor};display:flex;">${iconSvg(iconName, 17)}</span><span>${safe(message)}</span>`;
    toast.classList.add("show");

    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3400);
}

function renderLoadingSkeletons() {
    const skeletonHtml = `
        <div class="skeleton-stack" aria-label="Loading complaints" role="status">
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
            <div class="skeleton-row"></div>
        </div>
    `;
    const recent = $("#recentList");
    const table = $("#complaintTable");
    const resultsCount = $("#resultsCount");
    if (recent) recent.innerHTML = skeletonHtml;
    if (table) table.innerHTML = skeletonHtml;
    if (resultsCount) resultsCount.textContent = "Loading complaints...";
}

// ==========================================
// RESPONSIVE SIDEBAR & DRAWER
// ==========================================

function isMobileViewport() {
    return window.innerWidth <= 767;
}

function isTabletViewport() {
    return window.innerWidth >= 768 && window.innerWidth <= 1024;
}

function closeSidebar() {
    const sidebar = $("#sidebar");
    const backdrop = $("#sidebarBackdrop");
    const toggle = $("#menuToggle");
    sidebar?.classList.remove("open", "expanded");
    backdrop?.classList.remove("visible");
    document.body.classList.remove("drawer-open");
    toggle?.setAttribute("aria-expanded", "false");
}

function toggleSidebar() {
    const sidebar = $("#sidebar");
    const backdrop = $("#sidebarBackdrop");
    const toggle = $("#menuToggle");
    if (!sidebar) return;

    if (isMobileViewport()) {
        const opening = !sidebar.classList.contains("open");
        sidebar.classList.toggle("open", opening);
        backdrop?.classList.toggle("visible", opening);
        document.body.classList.toggle("drawer-open", opening);
        toggle?.setAttribute("aria-expanded", String(opening));
    } else if (isTabletViewport()) {
        const expanding = !sidebar.classList.contains("expanded");
        sidebar.classList.toggle("expanded", expanding);
        backdrop?.classList.toggle("visible", expanding);
        toggle?.setAttribute("aria-expanded", String(expanding));
    }
}

$("#menuToggle")?.addEventListener("click", toggleSidebar);
$("#sidebarClose")?.addEventListener("click", closeSidebar);
$("#sidebarBackdrop")?.addEventListener("click", closeSidebar);

window.addEventListener("resize", () => {
    if (window.innerWidth > 1024) {
        closeSidebar();
    }
});

// ==========================================
// NOTIFICATIONS (Session activity feed)
// ==========================================

function addNotification(title, message) {
    notifications.unshift({
        id: Date.now() + Math.random(),
        title,
        message,
        time: new Date().toISOString(),
        read: false
    });
    updateNotificationCount();
}

function updateNotificationCount() {
    const unread = notifications.filter(n => !n.read).length;
    const badge = $("#notificationCount");
    const summary = $("#unreadSummary");
    const dot = $("#topNotifDot");

    if (badge) {
        badge.textContent = unread;
        badge.classList.toggle("has-unread", unread > 0);
    }
    if (summary) {
        summary.textContent = `${unread} unread`;
    }
    if (dot) {
        dot.classList.toggle("visible", unread > 0);
    }
}

function renderNotifications() {
    const container = $("#notificationList");
    if (!container) return;

    if (notifications.length === 0) {
        container.innerHTML = `
            <div class="state-box">
                <div class="state-icon">${iconSvg("bell", 22)}</div>
                <h4>No notifications yet</h4>
                <p>Updates about your submitted complaints and status changes will appear here.</p>
            </div>
        `;
        updateNotificationCount();
        return;
    }

    container.innerHTML = notifications.map(n => `
        <div class="notification ${n.read ? "" : "unread"}" data-notif-id="${safe(n.id)}" role="button" tabindex="0" aria-label="${safe(n.title)}${n.read ? "" : " (unread)"}">
            <div class="notification-icon">${iconSvg("bell", 18)}</div>
            <div class="notification-body">
                <div class="notification-top">
                    <strong>${safe(n.title)}</strong>
                    ${n.read ? "" : `<span class="unread-indicator" aria-label="Unread"></span>`}
                </div>
                <p>${safe(n.message)}</p>
                <small>${formatDate(n.time)}</small>
            </div>
        </div>
    `).join("");

    updateNotificationCount();
}

$("#markRead")?.addEventListener("click", () => {
    const hadUnread = notifications.some(n => !n.read);
    notifications.forEach(n => { n.read = true; });
    renderNotifications();
    showToast(hadUnread ? "All notifications marked as read." : "All notifications are already read.", "success");
});

document.addEventListener("click", event => {
    const notifEl = event.target.closest("[data-notif-id]");
    if (!notifEl) return;
    const target = notifications.find(n => String(n.id) === notifEl.dataset.notifId);
    if (target && !target.read) {
        target.read = true;
        renderNotifications();
    }
});

// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(page) {
    if (page === "analytics" && currentRole !== "warden") {
        showToast("Switch to Warden Mode to access analytics.", "info");
        return;
    }

    activePage = page;

    $$(".page").forEach(section => {
        section.classList.toggle("active", section.id === page);
    });

    $$(".nav-link").forEach(button => {
        const isCurrent = button.dataset.page === page;
        button.classList.toggle("active", isCurrent);
        if (isCurrent) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    const names = {
        overview: "Overview",
        new: "Raise Complaint",
        complaints: "All Complaints",
        notifications: "Notifications",
        analytics: "Analytics"
    };
    const breadcrumb = $("#breadcrumb");
    if (breadcrumb) breadcrumb.textContent = names[page] || "Overview";

    closeSidebar();
    syncRoleNotices();

    if (page === "notifications") renderNotifications();
    if (page === "complaints") renderComplaints();
    if (page === "analytics") renderAnalytics();

    const activeHeading = document.querySelector(`#${page} .rb-blur-text`);
    if (activeHeading) runBlurText(activeHeading);

    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

$$(".nav-link").forEach(btn => {
    btn.addEventListener("click", () => showPage(btn.dataset.page));
});

$$("[data-go]").forEach(btn => {
    btn.addEventListener("click", event => {
        if (btn.tagName === "A") event.preventDefault();
        showPage(btn.dataset.go);
    });
});

// ==========================================
// STUDENT / WARDEN ROLE SWITCH
// ==========================================

function syncRoleNotices() {
    const notice = $("#wardenSubmitNotice");
    if (notice) {
        notice.hidden = currentRole !== "warden";
    }
}

async function applyRoleSwitch(isWarden) {
    currentRole = isWarden ? "warden" : "student";
    currentUserId = isWarden ? "warden-1" : "student-1";

    document.body.classList.toggle("admin-mode", isWarden);

    if (isWarden) {
        $("#profileName").textContent = "Hostel Warden";
        $("#profileRole").textContent = "Warden · All blocks";
        if ($("#welcomeName")) $("#welcomeName").textContent = "Warden";
        if ($("#welcomeSub")) $("#welcomeSub").textContent = "Warden console · All hostels";
        $("#avatar").textContent = "W";
        $("#topAvatar").textContent = "W";
        $("#topName").textContent = "Warden";
        $("#rolePill").textContent = "Warden";
        $("#roleSwitchLabel").textContent = "Switch to Student Mode";
        showToast("Switched to Warden Mode.", "success");
    } else {
        $("#profileName").textContent = "Ayush Pal";
        $("#profileRole").textContent = "Student · student-1";
        if ($("#welcomeName")) $("#welcomeName").textContent = "Ayush";
        if ($("#welcomeSub")) $("#welcomeSub").textContent = "Student dashboard · Raman Bhawan";
        $("#avatar").textContent = "A";
        $("#topAvatar").textContent = "A";
        $("#topName").textContent = "Ayush";
        $("#rolePill").textContent = "Student";
        $("#roleSwitchLabel").textContent = "Switch to Warden Mode";
        showToast("Switched to Student Mode.", "info");
    }

    syncRoleNotices();
    closeSidebar();
    await loadComplaints();

    if (activePage === "analytics" && !isWarden) {
        showPage("overview");
    } else {
        showPage(activePage);
    }
}

$("#roleSwitch")?.addEventListener("click", () => {
    applyRoleSwitch(currentRole !== "warden");
});

$("#switchToStudentQuick")?.addEventListener("click", () => {
    applyRoleSwitch(false);
});

// ==========================================
// DASHBOARD STATISTICS & DONUT CHART
// ==========================================

function renderStatistics() {
    const data = complaints;
    const total = data.length;
    const pending = data.filter(c => c.status === "open").length;
    const progress = data.filter(c => c.status === "in_progress").length;
    const resolved = data.filter(c => c.status === "resolved").length;

    animateCounter($("#totalCount"), total);
    animateCounter($("#pendingCount"), pending);
    animateCounter($("#progressCount"), progress);
    animateCounter($("#resolvedCount"), resolved);
    animateCounter($("#chartTotal"), total);

    $("#legendPending").textContent = pending;
    $("#legendProgress").textContent = progress;
    $("#legendResolved").textContent = resolved;

    const pct = count => (total ? Math.round((count / total) * 100) : 0);
    $("#legendPendingPct").textContent = `${pct(pending)}%`;
    $("#legendProgressPct").textContent = `${pct(progress)}%`;
    $("#legendResolvedPct").textContent = `${pct(resolved)}%`;

    const pendingAngle = total ? (pending / total) * 360 : 0;
    const progressAngle = total ? ((pending + progress) / total) * 360 : 0;

    const donut = $("#donut");
    if (donut) {
        donut.style.background = total
            ? `conic-gradient(
                var(--warning) 0deg ${pendingAngle}deg,
                var(--accent) ${pendingAngle}deg ${progressAngle}deg,
                var(--success) ${progressAngle}deg 360deg
            )`
            : "var(--donut-track)";
        donut.setAttribute(
            "aria-label",
            `Status distribution: ${pending} pending, ${progress} in progress, ${resolved} resolved out of ${total} total complaints`
        );
    }

    renderRecentComplaints();
}

function renderRecentComplaints() {
    const container = $("#recentList");
    if (!container) return;

    if (lastApiError) {
        container.innerHTML = `
            <div class="state-box">
                <div class="state-icon is-error">${iconSvg("alert", 22)}</div>
                <h4>Could not load complaints</h4>
                <p>${safe(lastApiError)}</p>
                <div class="btn-row">
                    <button type="button" class="secondary-btn btn-sm" data-action="retry-api">${iconSvg("refresh", 14)}<span>Retry Connection</span></button>
                </div>
            </div>
        `;
        return;
    }

    const list = complaints
        .slice()
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5);

    if (!list.length) {
        container.innerHTML = `
            <div class="state-box">
                <div class="state-icon">${iconSvg("inbox", 22)}</div>
                <h4>No complaints yet</h4>
                <p>Everything looks clear! When you submit a hostel complaint, it will show up right here.</p>
                ${currentRole === "student" ? `
                    <div class="btn-row">
                        <button type="button" class="primary-btn btn-sm" data-action="go-new">${iconSvg("plus", 14)}<span>Raise a Complaint</span></button>
                    </div>
                ` : ""}
            </div>
        `;
        return;
    }

    container.innerHTML = list.map(c => `
        <button type="button" class="complaint-item" data-id="${safe(c.id)}">
            <div class="complaint-icon ${categoryClass(c.category)}">${categoryIcon(c.category, 18)}</div>
            <div class="complaint-info">
                <strong>${safe(c.title)}</strong>
                <div class="complaint-meta">
                    <span>#${safe(shortId(c.id))}</span>
                    <span class="meta-sep">•</span>
                    <span>${safe(categoryLabel(c.category))}</span>
                    <span class="meta-sep">•</span>
                    <span>${safe(hostelLabel(c.hostel_block))} · Room ${safe(c.room_number)}</span>
                    <span class="meta-sep">•</span>
                    <span>${formatDate(c.created_at)}</span>
                </div>
            </div>
            <span class="status status-${statusClass(c.status)}">
                <span class="status-dot" aria-hidden="true"></span>
                ${safe(statusLabel(c.status))}
            </span>
        </button>
    `).join("");
}

// ==========================================
// CREATE COMPLAINT FORM (POST /api/complaints)
// ==========================================

function setFieldError(fieldId, errorId, message) {
    const input = $(`#${fieldId}`);
    const errorEl = $(`#${errorId}`);
    const wrapper = input?.closest(".form-field");
    if (errorEl) errorEl.textContent = message || "";
    if (wrapper) wrapper.classList.toggle("has-error", Boolean(message));
}

function clearFormErrors() {
    setFieldError("title", "titleError", "");
    setFieldError("category", "categoryError", "");
    setFieldError("hostel_block", "blockError", "");
    setFieldError("room_number", "roomError", "");
    setFieldError("description", "descriptionError", "");
}

function showFormFeedback(message, type = "error") {
    const el = $("#formFeedback");
    if (!el) return;
    el.hidden = false;
    el.className = `form-feedback is-${type}`;
    el.innerHTML = `${iconSvg(type === "success" ? "checkCircle" : "alert", 17)}<span>${safe(message)}</span>`;
}

function hideFormFeedback() {
    const el = $("#formFeedback");
    if (el) el.hidden = true;
}

function updateCharCounter() {
    const desc = $("#description");
    const counter = $("#charCounter");
    if (!desc || !counter) return;

    const len = desc.value.length;
    counter.textContent = `${len} / 500`;
    counter.classList.remove("is-valid", "is-warn", "is-error");

    if (len === 0) return;
    if (len < 5) {
        counter.classList.add("is-error");
    } else if (len >= 460) {
        counter.classList.add("is-warn");
    } else {
        counter.classList.add("is-valid");
    }
}

$("#description")?.addEventListener("input", () => {
    updateCharCounter();
    setFieldError("description", "descriptionError", "");
});

$("#title")?.addEventListener("input", () => setFieldError("title", "titleError", ""));
$("#category")?.addEventListener("change", () => setFieldError("category", "categoryError", ""));
$("#hostel_block")?.addEventListener("change", () => setFieldError("hostel_block", "blockError", ""));
$("#room_number")?.addEventListener("input", () => setFieldError("room_number", "roomError", ""));

$("#complaintForm")?.addEventListener("reset", () => {
    clearFormErrors();
    hideFormFeedback();
    setTimeout(() => {
        if ($("#hostel_block")) $("#hostel_block").value = "Raman Bhawan";
        if ($("#room_number")) $("#room_number").value = "204";
        updateCharCounter();
    }, 0);
});

$("#complaintForm")?.addEventListener("submit", async function(event) {
    event.preventDefault();
    clearFormErrors();
    hideFormFeedback();

    const title = $("#title").value.trim();
    const description = $("#description").value.trim();
    const category = $("#category").value;
    const hostel_block = $("#hostel_block").value.trim();
    const room_number = $("#room_number").value.trim();

    let hasError = false;

    if (!title) {
        setFieldError("title", "titleError", "Please enter a complaint title.");
        hasError = true;
    }
    if (!category) {
        setFieldError("category", "categoryError", "Please select a category.");
        hasError = true;
    }
    if (!hostel_block) {
        setFieldError("hostel_block", "blockError", "Please choose a hostel.");
        hasError = true;
    }
    if (!room_number) {
        setFieldError("room_number", "roomError", "Please enter your room number.");
        hasError = true;
    }
    if (description.length < 5 || description.length > 500) {
        setFieldError("description", "descriptionError", "Description must be between 5 and 500 characters.");
        hasError = true;
    }

    if (hasError) {
        showFormFeedback("Please fix the highlighted fields before submitting.", "error");
        return;
    }

    const submitBtn = $("#submitComplaintBtn");
    const submitLabel = submitBtn?.querySelector(".btn-label");
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add("is-loading");
        if (submitLabel) submitLabel.textContent = "Submitting...";
    }

    try {
        const created = await apiRequest("/api/complaints", {
            method: "POST",
            body: JSON.stringify({
                title,
                description,
                category,
                hostel_block,
                room_number
            })
        });

        addNotification(
            "Complaint Submitted",
            `ID ${shortId(created.id)} (${created.title}) created in ${hostelLabel(created.hostel_block)}, Room ${created.room_number}.`
        );

        this.reset();
        $("#hostel_block").value = "Raman Bhawan";
        $("#room_number").value = "204";
        updateCharCounter();

        await loadComplaints();
        showPage("complaints");
        showToast(`Complaint submitted! ID: ${shortId(created.id)}`, "success");
    } catch (err) {
        const msg = err.message || "Failed to submit complaint.";
        showFormFeedback(msg, "error");
        showToast(msg, "error");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove("is-loading");
            if (submitLabel) submitLabel.textContent = "Submit Complaint";
        }
    }
});

// ==========================================
// COMPLAINT TRACKING (TABLE + MOBILE CARDS)
// ==========================================

function hasActiveFilters() {
    return Boolean(
        ($("#search")?.value || "").trim() ||
        $("#statusFilter")?.value ||
        $("#categoryFilter")?.value ||
        $("#blockFilter")?.value
    );
}

function updateClearFiltersVisibility() {
    const clearBtn = $("#clearFilters");
    if (clearBtn) {
        clearBtn.hidden = !hasActiveFilters();
    }
}

async function clearAllFilters() {
    const needApiReload = Boolean(
        $("#statusFilter")?.value ||
        $("#categoryFilter")?.value ||
        $("#blockFilter")?.value
    );
    if ($("#search")) $("#search").value = "";
    if ($("#statusFilter")) $("#statusFilter").value = "";
    if ($("#categoryFilter")) $("#categoryFilter").value = "";
    if ($("#blockFilter")) $("#blockFilter").value = "";
    updateClearFiltersVisibility();

    if (needApiReload) {
        await loadComplaints();
    } else {
        renderComplaints();
    }
}

function renderComplaints() {
    const container = $("#complaintTable");
    const resultsCount = $("#resultsCount");
    if (!container) return;

    updateClearFiltersVisibility();

    if (lastApiError) {
        if (resultsCount) resultsCount.textContent = "Unable to load complaints";
        container.innerHTML = `
            <div class="state-box">
                <div class="state-icon is-error">${iconSvg("alert", 22)}</div>
                <h4>Failed to load complaints</h4>
                <p>${safe(lastApiError)}</p>
                <div class="btn-row">
                    <button type="button" class="secondary-btn btn-sm" data-action="retry-api">${iconSvg("refresh", 14)}<span>Try Again</span></button>
                </div>
            </div>
        `;
        return;
    }

    const search = ($("#search")?.value || "").trim().toLowerCase();

    const data = complaints
        .filter(c => {
            if (!search) return true;
            return [
                c.id,
                c.title,
                c.room_number,
                c.hostel_block,
                hostelLabel(c.hostel_block),
                categoryLabel(c.category),
                statusLabel(c.status),
                c.student_id
            ].join(" ").toLowerCase().includes(search);
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    if (resultsCount) {
        if (complaints.length === 0) {
            resultsCount.textContent = "0 complaints found";
        } else if (search) {
            resultsCount.textContent = `Showing ${data.length} of ${complaints.length} results for "${search}"`;
        } else {
            resultsCount.textContent = `Showing ${data.length} ${data.length === 1 ? "complaint" : "complaints"}`;
        }
    }

    if (!data.length) {
        if (hasActiveFilters()) {
            container.innerHTML = `
                <div class="state-box">
                    <div class="state-icon">${iconSvg("searchX", 22)}</div>
                    <h4>No matching complaints</h4>
                    <p>No complaints matched your current search or filter criteria. Try adjusting or clearing filters.</p>
                    <div class="btn-row">
                        <button type="button" class="secondary-btn btn-sm" data-action="clear-filters">Clear All Filters</button>
                    </div>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="state-box">
                    <div class="state-icon">${iconSvg("inbox", 22)}</div>
                    <h4>No complaints submitted yet</h4>
                    <p>When hostel complaints are raised, they will appear here for live tracking and management.</p>
                    ${currentRole === "student" ? `
                        <div class="btn-row">
                            <button type="button" class="primary-btn btn-sm" data-action="go-new">${iconSvg("plus", 14)}<span>Raise Complaint</span></button>
                        </div>
                    ` : ""}
                </div>
            `;
        }
        return;
    }

    // Desktop Table View
    const desktopHtml = `
        <div class="desktop-table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Hostel</th>
                        <th>Room</th>
                        <th>Date</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(c => `
                        <tr data-id="${safe(c.id)}" tabindex="0" aria-label="View complaint ${safe(c.title)}">
                            <td><span class="id-chip">#${safe(shortId(c.id))}</span></td>
                            <td><span class="cell-title" title="${safe(c.title)}">${safe(c.title)}</span></td>
                            <td>
                                <span class="category-cell">
                                    <span class="cat-mini-icon ${categoryClass(c.category)}">${categoryIcon(c.category, 13)}</span>
                                    ${safe(categoryLabel(c.category))}
                                </span>
                            </td>
                            <td>${safe(hostelLabel(c.hostel_block))}</td>
                            <td>${safe(c.room_number)}</td>
                            <td>${formatDate(c.created_at)}</td>
                            <td>
                                <span class="status status-${statusClass(c.status)}">
                                    <span class="status-dot" aria-hidden="true"></span>
                                    ${safe(statusLabel(c.status))}
                                </span>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;

    // Mobile Card View (no horizontal scroll)
    const mobileHtml = `
        <div class="mobile-cards-list">
            ${data.map(c => `
                <button type="button" class="complaint-card-mobile" data-id="${safe(c.id)}">
                    <div class="mobile-card-top">
                        <span class="id-chip">#${safe(shortId(c.id))}</span>
                        <span class="status status-${statusClass(c.status)}">
                            <span class="status-dot" aria-hidden="true"></span>
                            ${safe(statusLabel(c.status))}
                        </span>
                    </div>
                    <div class="mobile-card-title">${safe(c.title)}</div>
                    <div class="mobile-card-grid">
                        <div class="mobile-card-field">
                            <span>Category</span>
                            <strong>${safe(categoryLabel(c.category))}</strong>
                        </div>
                        <div class="mobile-card-field">
                            <span>Location</span>
                            <strong>${safe(hostelLabel(c.hostel_block))} · ${safe(c.room_number)}</strong>
                        </div>
                        <div class="mobile-card-field" style="grid-column: 1 / -1;">
                            <span>Submitted</span>
                            <strong>${formatDate(c.created_at)}</strong>
                        </div>
                    </div>
                </button>
            `).join("")}
        </div>
    `;

    container.innerHTML = desktopHtml + mobileHtml;
}

$("#search")?.addEventListener("input", renderComplaints);
$("#statusFilter")?.addEventListener("change", loadComplaints);
$("#categoryFilter")?.addEventListener("change", loadComplaints);
$("#blockFilter")?.addEventListener("change", loadComplaints);
$("#clearFilters")?.addEventListener("click", clearAllFilters);
$("#retryConnectionBtn")?.addEventListener("click", async () => {
    await checkApiHealth();
    await loadComplaints();
});

// ==========================================
// COMPLAINT DETAILS MODAL (GET / PATCH / DELETE)
// ==========================================

function closeModal() {
    const modal = $("#modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
    }
}

async function openComplaintDetails(id) {
    lastFocusedElement = document.activeElement;
    let c = complaints.find(item => item.id === id);

    try {
        const fresh = await apiRequest(`/api/complaints/${encodeURIComponent(id)}`);
        if (fresh) c = fresh;
    } catch (err) {
        if (!c) {
            showToast(err.message || "Could not load complaint details.", "error");
            return;
        }
    }

    const isWarden = currentRole === "warden";
    const canDelete = isWarden || (c.student_id === currentUserId && c.status === "open");
    const allowedStatuses = ALLOWED_NEXT_STATUS[c.status] || [c.status];
    const isFinalStatus = c.status === "resolved";

    $("#modalContent").innerHTML = `
        <p class="page-kicker">Complaint #${safe(shortId(c.id))}</p>
        <h2 id="modalTitle">${safe(c.title)}</h2>

        <div class="modal-badges">
            <span class="status status-${statusClass(c.status)}">
                <span class="status-dot" aria-hidden="true"></span>
                ${safe(statusLabel(c.status))}
            </span>
            <span class="status">${safe(categoryLabel(c.category))}</span>
            <span class="status">${safe(hostelLabel(c.hostel_block))} · Room ${safe(c.room_number)}</span>
        </div>

        <div class="detail-grid">
            <div class="detail-block">
                <small>Student ID</small>
                <p>${safe(c.student_id)}</p>
            </div>
            <div class="detail-block">
                <small>Submitted</small>
                <p>${formatDate(c.created_at)}</p>
            </div>
        </div>

        <div class="detail-block">
            <small>Complaint UUID</small>
            <p class="mono-text">${safe(c.id)}</p>
        </div>

        <div class="detail-block">
            <small>Description</small>
            <p>${safe(c.description)}</p>
        </div>

        <div class="detail-block">
            <small>Warden Note</small>
            <p>${safe(c.warden_note || "No warden note added yet.")}</p>
        </div>

        ${isWarden ? `
            <div class="detail-actions">
                <h4>Warden Management</h4>
                <label for="wardenStatus">
                    Status ${isFinalStatus ? "(Final — resolved)" : "(Forward-only transition)"}
                    <div class="select-wrap">
                        <select id="wardenStatus" ${isFinalStatus ? "disabled" : ""}>
                            ${allowedStatuses.map(st => `
                                <option value="${st}" ${c.status === st ? "selected" : ""}>
                                    ${safe(statusLabel(st))}
                                </option>
                            `).join("")}
                        </select>
                        <svg class="select-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                    </div>
                </label>

                <label for="wardenNote">
                    Warden Note
                    <textarea id="wardenNote" rows="3" placeholder="Add resolution update or assigned staff note...">${safe(c.warden_note || "")}</textarea>
                </label>

                <button type="button" class="primary-btn" id="saveUpdate">
                    <span class="btn-spinner" aria-hidden="true"></span>
                    <span class="btn-label">Save Update</span>
                </button>
            </div>
        ` : ""}

        ${canDelete ? `
            <div class="modal-footer-actions" id="deleteFooterArea">
                <button type="button" class="danger-btn btn-sm" id="deleteComplaintBtn">
                    ${iconSvg("trash", 14)}
                    <span>Delete Complaint</span>
                </button>
            </div>
        ` : ""}
    `;

    const modal = $("#modal");
    modal.hidden = false;
    document.body.classList.add("modal-open");
    $("#closeModal")?.focus();

    // WARDEN PATCH UPDATE
    $("#saveUpdate")?.addEventListener("click", async () => {
        const nextStatus = $("#wardenStatus").value;
        const nextNote = $("#wardenNote").value.trim();
        const saveBtn = $("#saveUpdate");

        // Build payload safely: omit `status` if unchanged so backend's strict
        // forward-only transition validator allows note-only updates.
        const payload = {};
        if (nextStatus !== c.status) {
            payload.status = nextStatus;
        }
        if (nextNote !== (c.warden_note || "").trim() || Object.keys(payload).length === 0) {
            payload.warden_note = nextNote;
        }

        saveBtn.disabled = true;
        saveBtn.classList.add("is-loading");

        try {
            const updated = await apiRequest(`/api/complaints/${encodeURIComponent(c.id)}`, {
                method: "PATCH",
                body: JSON.stringify(payload)
            });

            addNotification(
                "Complaint Updated",
                nextStatus !== c.status
                    ? `#${shortId(updated.id)} status changed to ${statusLabel(updated.status)}.`
                    : `Warden note updated on complaint #${shortId(updated.id)}.`
            );

            closeModal();
            await loadComplaints();
            showToast("Complaint updated successfully.", "success");
        } catch (err) {
            showToast(err.message || "Update failed.", "error");
        } finally {
            saveBtn.disabled = false;
            saveBtn.classList.remove("is-loading");
        }
    });

    // INLINE DELETE CONFIRMATION
    $("#deleteComplaintBtn")?.addEventListener("click", () => {
        const area = $("#deleteFooterArea");
        if (!area) return;
        area.innerHTML = `
            <div class="confirm-bar">
                <span>Delete this complaint permanently?</span>
                <div class="confirm-bar-btns">
                    <button type="button" class="secondary-btn btn-sm" id="cancelDeleteBtn">Cancel</button>
                    <button type="button" class="danger-btn btn-sm" id="confirmDeleteBtn">Confirm Delete</button>
                </div>
            </div>
        `;

        $("#cancelDeleteBtn")?.addEventListener("click", () => {
            openComplaintDetails(c.id);
        });

        $("#confirmDeleteBtn")?.addEventListener("click", async () => {
            const btn = $("#confirmDeleteBtn");
            btn.disabled = true;
            btn.textContent = "Deleting...";
            try {
                await apiRequest(`/api/complaints/${encodeURIComponent(c.id)}`, {
                    method: "DELETE"
                });
                addNotification("Complaint Deleted", `Removed complaint #${shortId(c.id)}.`);
                closeModal();
                await loadComplaints();
                showToast("Complaint deleted.", "success");
            } catch (err) {
                showToast(err.message || "Could not delete complaint.", "error");
                btn.disabled = false;
                btn.textContent = "Confirm Delete";
            }
        });
    });
}

// Delegated click & keyboard handlers
document.addEventListener("click", event => {
    const actionBtn = event.target.closest("[data-action]");
    if (actionBtn) {
        const action = actionBtn.dataset.action;
        if (action === "retry-api") {
            checkApiHealth().then(() => loadComplaints());
        } else if (action === "go-new") {
            showPage("new");
        } else if (action === "clear-filters") {
            clearAllFilters();
        }
        return;
    }

    const item = event.target.closest("[data-id]");
    if (item) {
        openComplaintDetails(item.dataset.id);
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        if (!$("#modal")?.hidden) {
            closeModal();
        } else {
            closeSidebar();
        }
        return;
    }

    if (event.key === "Enter" || event.key === " ") {
        const row = event.target.closest("tr[data-id]");
        if (row) {
            event.preventDefault();
            openComplaintDetails(row.dataset.id);
        }
        const notif = event.target.closest(".notification[data-notif-id]");
        if (notif) {
            event.preventDefault();
            notif.click();
        }
    }
});

$("#closeModal")?.addEventListener("click", closeModal);
$("#modal")?.addEventListener("click", event => {
    if (event.target.id === "modal") closeModal();
});

// ==========================================
// WARDEN ANALYTICS (100% real API data)
// ==========================================

function renderBarList(items, total, emptyTitle, emptyDesc) {
    if (!items.length || total === 0) {
        return `
            <div class="state-box">
                <div class="state-icon">${iconSvg("inbox", 20)}</div>
                <h4>${safe(emptyTitle)}</h4>
                <p>${safe(emptyDesc)}</p>
            </div>
        `;
    }

    return items.map(item => {
        const pct = Math.round((item.count / Math.max(total, 1)) * 100);
        return `
            <div class="bar-item">
                <div class="bar-meta">
                    <span class="bar-label">
                        ${item.icon ? `<span class="cat-mini-icon ${item.iconClass || ""}">${item.icon}</span>` : ""}
                        ${safe(item.label)}
                    </span>
                    <span class="bar-value"><strong>${item.count}</strong> · ${pct}%</span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill ${item.fillClass || ""}" style="width:${pct}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

function renderAnalytics() {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === "open").length;
    const progress = complaints.filter(c => c.status === "in_progress").length;
    const resolved = complaints.filter(c => c.status === "resolved").length;
    const categories = [...new Set(complaints.map(c => c.category))];

    animateCounter($("#aTotal"), total);
    animateCounter($("#aRate"), total ? Math.round((resolved / total) * 100) : 0, "%");
    animateCounter($("#aUrgent"), pending);
    animateCounter($("#aCategories"), categories.length);

    // Category distribution
    const catItems = categories
        .map(cat => ({
            label: categoryLabel(cat),
            count: complaints.filter(c => c.category === cat).length,
            icon: categoryIcon(cat, 13),
            iconClass: categoryClass(cat)
        }))
        .sort((a, b) => b.count - a.count);

    const categoryBars = $("#categoryBars");
    if (categoryBars) {
        categoryBars.innerHTML = renderBarList(
            catItems,
            total,
            "No category data yet",
            "Category analytics will appear once complaints are loaded from the backend."
        );
    }

    // Status distribution
    const statusItems = [
        { label: "Pending", count: pending, fillClass: "bar-fill-warning" },
        { label: "In Progress", count: progress, fillClass: "bar-fill-info" },
        { label: "Resolved", count: resolved, fillClass: "bar-fill-success" }
    ];

    const statusBars = $("#analyticsStatusBars");
    if (statusBars) {
        statusBars.innerHTML = renderBarList(
            total ? statusItems : [],
            total,
            "No status data yet",
            "Status distribution will display once complaints exist."
        );
    }

    // Hostel distribution
    const blocks = [...new Set(complaints.map(c => c.hostel_block))].sort();
    const blockItems = blocks.map(block => ({
        label: hostelLabel(block),
        count: complaints.filter(c => c.hostel_block === block).length,
        icon: iconSvg("building", 13),
        fillClass: "bar-fill-cyan"
    }));

    const blockBars = $("#blockBars");
    if (blockBars) {
        blockBars.innerHTML = renderBarList(
            blockItems,
            total,
            "No hostel data yet",
            "Per-hostel volume will display once complaints are available."
        );
    }
}

// ==========================================
// CSV EXPORT
// ==========================================

$("#exportCsv")?.addEventListener("click", () => {
    if (!complaints.length) {
        showToast("No complaints available to export.", "info");
        return;
    }

    const rows = [
        ["id", "title", "category", "hostel_block", "room_number", "status", "student_id", "warden_note", "created_at"],
        ...complaints.map(c => [
            c.id,
            c.title,
            c.category,
            c.hostel_block,
            c.room_number,
            c.status,
            c.student_id,
            c.warden_note,
            c.created_at
        ])
    ];

    const csv = rows.map(row =>
        row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hostelx-complaints.csv";
    link.click();
    URL.revokeObjectURL(url);

    showToast("CSV file exported successfully.", "success");
});

// ==========================================
// THEME SWITCHER (Light & Dark Mode)
// ==========================================

function getCurrentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function applyTheme(theme, persist = true) {
    const resolved = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", resolved);

    if (persist) {
        try {
            localStorage.setItem("hostelx_theme", resolved);
        } catch {
            // ignore storage errors
        }
    }

    const nextLabel = resolved === "light" ? "Dark" : "Light";
    const sidebarLabel = $("#sidebarThemeLabel");
    if (sidebarLabel) sidebarLabel.textContent = nextLabel;

    const topBtn = $("#themeToggle");
    if (topBtn) {
        topBtn.setAttribute("aria-label", `Switch to ${nextLabel.toLowerCase()} mode`);
        topBtn.setAttribute("title", `Switch to ${nextLabel.toLowerCase()} mode`);
    }

    const sideBtn = $("#sidebarThemeToggle");
    if (sideBtn) {
        sideBtn.setAttribute("aria-label", `Switch to ${nextLabel.toLowerCase()} mode`);
    }
}

function toggleTheme() {
    const next = getCurrentTheme() === "dark" ? "light" : "dark";
    applyTheme(next, true);
}

// ==========================================
// REACT BITS-INSPIRED MICRO-INTERACTIONS
// (Zero-build vanilla ports of src/components/)
// ==========================================

function initSpotlightCards() {
    if (prefersReducedMotion()) return;

    $$(".rb-spotlight").forEach(card => {
        if (card.dataset.spotlightBound === "1") return;
        card.dataset.spotlightBound = "1";

        card.addEventListener("pointermove", event => {
            if (event.pointerType === "touch") return;
            const rect = card.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            card.style.setProperty("--mx", `${x.toFixed(1)}px`);
            card.style.setProperty("--my", `${y.toFixed(1)}px`);
            card.style.setProperty("--spot-opacity", "1");
        });

        card.addEventListener("pointerleave", () => {
            card.style.setProperty("--spot-opacity", "0");
        });
    });
}

function runBlurText(el) {
    if (!el || prefersReducedMotion()) return;

    // Preserve dynamic #welcomeName span so role switching keeps updating it
    const nameSpan = el.querySelector("#welcomeName");
    if (nameSpan) {
        const currentName = nameSpan.textContent;
        el.innerHTML = `<span class="rb-word" style="--wd:0ms">Good</span> <span class="rb-word" style="--wd:45ms">day,</span> <span class="rb-word" style="--wd:90ms" id="welcomeName">${safe(currentName)}</span>`;
        return;
    }

    const raw = el.dataset.rbText || el.textContent.trim();
    el.dataset.rbText = raw;
    const words = raw.split(/\s+/);
    el.innerHTML = words
        .map((w, i) => `<span class="rb-word" style="--wd:${i * 45}ms">${safe(w)}</span>`)
        .join(" ");
}

// ==========================================
// REFRESH & INIT
// ==========================================

function refreshDashboard() {
    renderStatistics();
    renderComplaints();
    renderNotifications();
    renderAnalytics();
    initSpotlightCards();
}

async function init() {
    const todayEl = $("#today");
    if (todayEl) {
        todayEl.textContent = new Date().toLocaleDateString([], {
            weekday: "short",
            month: "short",
            day: "numeric"
        });
    }

    applyTheme(getCurrentTheme(), false);
    $("#themeToggle")?.addEventListener("click", toggleTheme);
    $("#sidebarThemeToggle")?.addEventListener("click", toggleTheme);

    $("#notificationButton")?.addEventListener("click", () => {
        showPage("notifications");
    });

    initSpotlightCards();
    runBlurText($("#overviewHeading"));

    updateCharCounter();
    syncRoleNotices();
    renderNotifications();

    await checkApiHealth();
    await loadComplaints();
}

init();
