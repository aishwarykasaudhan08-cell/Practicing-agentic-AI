// ==========================================
// HOSTELX - HOSTEL COMPLAINT TRACKER (API)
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

// IN-MEMORY STATE (sourced from backend API)
let complaints = [];
let notifications = [
    {
        id: Date.now(),
        title: "Welcome to HOSTELX",
        message: "Connected to the Hostel Complaint Tracker API client.",
        time: new Date().toISOString(),
        read: false
    }
];

// ==========================================
// CATEGORY & STATUS HELPERS (Exact backend enums)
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

function categoryLabel(cat) {
    return CATEGORY_LABELS[cat] || cat || "Other";
}

function statusLabel(status) {
    return STATUS_LABELS[status] || status || "Pending";
}

function statusClass(status) {
    if (status === "in_progress") return "in-progress";
    if (status === "resolved") return "resolved";
    return "pending";
}

function categoryIcon(category) {
    const icons = {
        electrical: "ϟ",
        plumbing: "⌁",
        cleaning: "✧",
        internet: "⌘",
        other: "◇"
    };
    return icons[category] || "◇";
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

async function checkApiHealth() {
    const badge = $("#apiBadge");
    if (!badge) return;
    try {
        const health = await apiRequest("/api/health");
        const ok = health && health.status === "ok";
        badge.textContent = ok
            ? `LIVE${health.database === "connected" ? " · DB OK" : ""}`
            : "DEGRADED";
    } catch {
        badge.textContent = "OFFLINE";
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
    try {
        const data = await apiRequest(`/api/complaints${qs ? `?${qs}` : ""}`);
        complaints = Array.isArray(data) ? data : [];
    } catch (err) {
        complaints = [];
        showToast(err.message || "Could not reach backend API.");
    }
    refreshDashboard();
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
    return new Date(date).toLocaleString([], {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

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
    $("#notificationCount").textContent = unread;
}

function renderNotifications() {
    const container = $("#notificationList");
    if (notifications.length === 0) {
        container.innerHTML = `<div class="empty">No notifications available.</div>`;
        return;
    }
    container.innerHTML = notifications.map(n => `
        <div class="notification ${n.read ? "" : "unread"}">
            <div class="notification-icon">♧</div>
            <div>
                <strong>${safe(n.title)}</strong>
                <p>${safe(n.message)}</p>
                <small>${formatDate(n.time)}</small>
            </div>
        </div>
    `).join("");
    updateNotificationCount();
}

$("#markRead").addEventListener("click", () => {
    notifications.forEach(n => n.read = true);
    renderNotifications();
    showToast("All notifications marked as read.");
});

// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(page) {
    if (page === "analytics" && currentRole !== "warden") {
        showToast("Switch to Warden Mode to access analytics.");
        return;
    }

    $$(".page").forEach(section => {
        section.classList.toggle("active", section.id === page);
    });

    $$(".nav-link").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    const names = {
        overview: "Overview",
        new: "Raise Complaint",
        complaints: "All Complaints",
        notifications: "Notifications",
        analytics: "Analytics"
    };
    $("#breadcrumb").textContent = names[page] || "Overview";

    if (page === "notifications") renderNotifications();
    if (page === "complaints") renderComplaints();
    if (page === "analytics") renderAnalytics();

    window.scrollTo({ top: 0, behavior: "smooth" });
}

$$(".nav-link").forEach(btn => {
    btn.addEventListener("click", () => showPage(btn.dataset.page));
});

$$("[data-go]").forEach(btn => {
    btn.addEventListener("click", () => showPage(btn.dataset.go));
});

// ==========================================
// STUDENT / WARDEN ROLE SWITCH
// ==========================================

$("#roleSwitch").addEventListener("click", async () => {
    const isWarden = currentRole !== "warden";
    currentRole = isWarden ? "warden" : "student";
    currentUserId = isWarden ? "warden-1" : "student-1";

    document.body.classList.toggle("admin-mode", isWarden);

    if (isWarden) {
        $("#profileName").textContent = "Hostel Warden";
        $("#profileRole").textContent = "Warden · All Blocks";
        $("#welcomeName").textContent = "Warden";
        $("#avatar").textContent = "W";
        $("#topAvatar").textContent = "W";
        $("#topName").textContent = "Warden";
        $("#roleSwitch").textContent = "⇄ Switch to Student Mode";
        showToast("Warden mode enabled (x-user-role: warden).");
    } else {
        $("#profileName").textContent = "Ayush Pal";
        $("#profileRole").textContent = "Student · student-1";
        $("#welcomeName").textContent = "Ayush";
        $("#avatar").textContent = "A";
        $("#topAvatar").textContent = "A";
        $("#topName").textContent = "Ayush";
        $("#roleSwitch").textContent = "⇄ Switch to Warden Mode";
        showToast("Student mode enabled (x-user-role: student).");
    }

    await loadComplaints();
    showPage("overview");
});

// ==========================================
// DASHBOARD STATISTICS
// ==========================================

function renderStatistics() {
    const data = complaints;
    const total = data.length;
    const pending = data.filter(c => c.status === "open").length;
    const progress = data.filter(c => c.status === "in_progress").length;
    const resolved = data.filter(c => c.status === "resolved").length;

    $("#totalCount").textContent = total;
    $("#pendingCount").textContent = pending;
    $("#progressCount").textContent = progress;
    $("#resolvedCount").textContent = resolved;
    $("#chartTotal").textContent = total;
    $("#legendPending").textContent = pending;
    $("#legendProgress").textContent = progress;
    $("#legendResolved").textContent = resolved;

    const pendingAngle = total ? (pending / total) * 360 : 0;
    const progressAngle = total ? ((pending + progress) / total) * 360 : 0;

    $("#donut").style.background = total
        ? `conic-gradient(
            var(--orange) 0deg ${pendingAngle}deg,
            var(--purple) ${pendingAngle}deg ${progressAngle}deg,
            var(--green) ${progressAngle}deg 360deg
        )`
        : "var(--border)";

    renderRecentComplaints();
}

function renderRecentComplaints() {
    const list = complaints
        .slice()
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 4);

    const container = $("#recentList");
    if (!list.length) {
        container.innerHTML = `<div class="empty">No complaints found. Raise one or start the backend API.</div>`;
        return;
    }

    container.innerHTML = list.map(c => `
        <div class="complaint-item" data-id="${safe(c.id)}">
            <div class="complaint-icon">${categoryIcon(c.category)}</div>
            <div class="complaint-info">
                <strong>${safe(c.title)}</strong>
                <small>${safe(shortId(c.id))} · ${safe(categoryLabel(c.category))} · Block ${safe(c.hostel_block)}-${safe(c.room_number)} · ${formatDate(c.created_at)}</small>
            </div>
            <span class="status status-${statusClass(c.status)}">${safe(statusLabel(c.status))}</span>
        </div>
    `).join("");
}

// ==========================================
// CREATE COMPLAINT (POST /api/complaints)
// ==========================================

$("#complaintForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = $("#title").value.trim();
    const description = $("#description").value.trim();
    const category = $("#category").value;
    const hostel_block = $("#hostel_block").value.trim();
    const room_number = $("#room_number").value.trim();

    if (!title || !category || !hostel_block || !room_number) {
        showToast("Please complete all required fields.");
        return;
    }

    if (description.length < 5 || description.length > 500) {
        showToast("Description must be between 5 and 500 characters.");
        return;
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
            `ID ${shortId(created.id)} (${created.title}) created.`
        );

        this.reset();
        $("#hostel_block").value = "B";
        $("#room_number").value = "204";

        await loadComplaints();
        showPage("complaints");
        showToast(`Complaint submitted! ID: ${shortId(created.id)}`);
    } catch (err) {
        showToast(err.message || "Failed to submit complaint.");
    }
});

// ==========================================
// COMPLAINT TRACKING TABLE
// ==========================================

function renderComplaints() {
    const search = ($("#search")?.value || "").toLowerCase();

    const data = complaints
        .filter(c => {
            if (!search) return true;
            return [
                c.id,
                c.title,
                c.room_number,
                c.hostel_block,
                categoryLabel(c.category),
                c.student_id
            ].join(" ").toLowerCase().includes(search);
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const container = $("#complaintTable");
    if (!data.length) {
        container.innerHTML = `<div class="empty">No matching complaints found.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>COMPLAINT</th>
                        <th>CATEGORY</th>
                        <th>DATE</th>
                        <th>BLOCK</th>
                        <th>STATUS</th>
                        <th>ROOM</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(c => `
                        <tr data-id="${safe(c.id)}">
                            <td>
                                <strong>${safe(c.title)}</strong>
                                <small>${safe(shortId(c.id))}</small>
                            </td>
                            <td>${safe(categoryLabel(c.category))}</td>
                            <td>${formatDate(c.created_at)}</td>
                            <td>Block ${safe(c.hostel_block)}</td>
                            <td>
                                <span class="status status-${statusClass(c.status)}">
                                    ${safe(statusLabel(c.status))}
                                </span>
                            </td>
                            <td>${safe(c.room_number)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

$("#search").addEventListener("input", renderComplaints);
$("#statusFilter").addEventListener("change", loadComplaints);
$("#categoryFilter").addEventListener("change", loadComplaints);
$("#blockFilter")?.addEventListener("change", loadComplaints);

// ==========================================
// COMPLAINT DETAILS MODAL (GET / PATCH / DELETE)
// ==========================================

async function openComplaintDetails(id) {
    let c = complaints.find(item => item.id === id);
    try {
        const fresh = await apiRequest(`/api/complaints/${encodeURIComponent(id)}`);
        if (fresh) c = fresh;
    } catch (err) {
        if (!c) {
            showToast(err.message || "Could not load complaint details.");
            return;
        }
    }

    const isWarden = currentRole === "warden";
    const canDelete = isWarden || (c.student_id === currentUserId && c.status === "open");
    const allowedStatuses = ALLOWED_NEXT_STATUS[c.status] || [c.status];

    $("#modalContent").innerHTML = `
        <p class="eyebrow">COMPLAINT DETAILS / ${safe(shortId(c.id))}</p>
        <h2>${safe(c.title)}</h2>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;">
            <span class="status status-${statusClass(c.status)}">${safe(statusLabel(c.status))}</span>
            <span class="status">${safe(categoryLabel(c.category))}</span>
            <span class="status">Block ${safe(c.hostel_block)} · Room ${safe(c.room_number)}</span>
        </div>

        <div class="detail-block">
            <small>UUID</small>
            <p style="font-size:11px;word-break:break-all;">${safe(c.id)}</p>
        </div>

        <div class="detail-block">
            <small>DESCRIPTION</small>
            <p>${safe(c.description)}</p>
        </div>

        <div class="detail-block">
            <small>STUDENT ID</small>
            <p>${safe(c.student_id)}</p>
        </div>

        <div class="detail-block">
            <small>SUBMITTED</small>
            <p>${formatDate(c.created_at)}</p>
        </div>

        <div class="detail-block">
            <small>WARDEN NOTE</small>
            <p>${safe(c.warden_note || "No warden note yet.")}</p>
        </div>

        ${isWarden ? `
            <div class="detail-actions" style="flex-direction:column;align-items:stretch;">
                <select id="wardenStatus">
                    ${allowedStatuses.map(st => `
                        <option value="${st}" ${c.status === st ? "selected" : ""}>
                            ${safe(statusLabel(st))}
                        </option>
                    `).join("")}
                </select>
                <textarea id="wardenNote" rows="3" placeholder="Add warden note (e.g. Electrician assigned)">${safe(c.warden_note || "")}</textarea>
                <button class="primary-btn" id="saveUpdate">Save Update</button>
            </div>
        ` : ""}

        ${canDelete ? `
            <div style="margin-top:14px;display:flex;justify-content:flex-end;">
                <button class="secondary-btn" id="deleteComplaintBtn">Delete Complaint</button>
            </div>
        ` : ""}
    `;

    $("#modal").classList.add("open");

    // WARDEN PATCH UPDATE
    $("#saveUpdate")?.addEventListener("click", async () => {
        const nextStatus = $("#wardenStatus").value;
        const nextNote = $("#wardenNote").value.trim();

        try {
            const updated = await apiRequest(`/api/complaints/${encodeURIComponent(c.id)}`, {
                method: "PATCH",
                body: JSON.stringify({
                    status: nextStatus,
                    warden_note: nextNote
                })
            });

            addNotification(
                "Complaint Updated",
                `${shortId(updated.id)} is now ${statusLabel(updated.status)}.`
            );

            $("#modal").classList.remove("open");
            await loadComplaints();
            showToast("Complaint updated successfully.");
        } catch (err) {
            showToast(err.message || "Update failed.");
        }
    });

    // DELETE COMPLAINT
    $("#deleteComplaintBtn")?.addEventListener("click", async () => {
        if (!confirm("Delete this complaint permanently?")) return;
        try {
            await apiRequest(`/api/complaints/${encodeURIComponent(c.id)}`, {
                method: "DELETE"
            });
            addNotification("Complaint Deleted", `Removed ${shortId(c.id)}.`);
            $("#modal").classList.remove("open");
            await loadComplaints();
            showToast("Complaint deleted.");
        } catch (err) {
            showToast(err.message || "Could not delete complaint.");
        }
    });
}

document.addEventListener("click", event => {
    const item = event.target.closest("[data-id]");
    if (item) openComplaintDetails(item.dataset.id);
});

$("#closeModal").addEventListener("click", () => {
    $("#modal").classList.remove("open");
});

$("#modal").addEventListener("click", event => {
    if (event.target.id === "modal") $("#modal").classList.remove("open");
});

// ==========================================
// WARDEN ANALYTICS
// ==========================================

function renderAnalytics() {
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === "resolved").length;
    const openCount = complaints.filter(c => c.status === "open").length;
    const categories = [...new Set(complaints.map(c => c.category))];

    $("#aTotal").textContent = total;
    $("#aRate").textContent = (total ? Math.round((resolved / total) * 100) : 0) + "%";
    $("#aUrgent").textContent = openCount;
    $("#aCategories").textContent = categories.length;

    const counts = categories.map(cat => ({
        category: cat,
        count: complaints.filter(c => c.category === cat).length
    })).sort((a, b) => b.count - a.count);

    $("#categoryBars").innerHTML = counts.length
        ? counts.map(item => `
            <div class="bar-row">
                <span>${safe(categoryLabel(item.category))}</span>
                <div class="bar-track">
                    <div class="bar-fill" style="width:${(item.count / Math.max(total, 1)) * 100}%"></div>
                </div>
                <strong>${item.count}</strong>
            </div>
        `).join("")
        : `<div class="empty">No category data available.</div>`;
}

// ==========================================
// CSV EXPORT
// ==========================================

$("#exportCsv").addEventListener("click", () => {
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

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hostelx-complaints.csv";
    link.click();
    URL.revokeObjectURL(url);

    showToast("CSV file exported successfully.");
});

// ==========================================
// REFRESH & INIT
// ==========================================

function refreshDashboard() {
    renderStatistics();
    renderComplaints();
    renderNotifications();
    renderAnalytics();
}

async function init() {
    $("#today").textContent = new Date().toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric"
    });

    $("#notificationButton").addEventListener("click", () => {
        showPage("notifications");
    });

    await checkApiHealth();
    await loadComplaints();
}

init();
