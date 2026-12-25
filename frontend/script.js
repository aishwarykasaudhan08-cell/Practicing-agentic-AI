
// ==========================================
// HOSTELX - HOSTEL COMPLAINT TRACKER
// ==========================================

// SELECTORS
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const STORAGE_KEY = "hostelx_complaints";
const NOTIFICATION_KEY = "hostelx_notifications";

let isAdmin = false;
let imageData = "";

// LOAD DATA FROM LOCAL STORAGE
function loadData(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
        return fallback;
    }
}

let complaints = loadData(STORAGE_KEY, []);
let notifications = loadData(NOTIFICATION_KEY, []);

// SAVE DATA
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(notifications));
}

// HTML SAFETY
function safe(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// GENERATE UNIQUE COMPLAINT ID
function generateID() {
    return "HX-" + Date.now().toString().slice(-8);
}

// DATE FORMAT
function formatDate(date) {
    return new Date(date).toLocaleString([], {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// TOAST MESSAGE
function showToast(message) {
    const toast = $("#toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// ==========================================
// INITIAL DEMO DATA
// ==========================================

function initializeData() {

    if (complaints.length > 0) return;

    const now = Date.now();

    complaints = [
        {
            id: "HX-1042381",
            title: "Water leakage in washroom",
            category: "Plumbing",
            priority: "High",
            block: "Block B",
            room: "B-204",
            description: "Continuous water leakage near the washbasin.",
            status: "In Progress",
            assigned: "Maintenance Team",
            created: new Date(now - 86400000).toISOString(),
            student: "Ayush Pal",
            image: "",
            feedback: ""
        },
        {
            id: "HX-1042382",
            title: "Wi-Fi not working",
            category: "Internet / Wi-Fi",
            priority: "Normal",
            block: "Block B",
            room: "B-204",
            description: "Wi-Fi connection keeps disconnecting.",
            status: "Pending",
            assigned: "IT Support",
            created: new Date(now - 36000000).toISOString(),
            student: "Ayush Pal",
            image: "",
            feedback: ""
        },
        {
            id: "HX-1042383",
            title: "Corridor lights not working",
            category: "Electrical",
            priority: "Normal",
            block: "Block A",
            room: "A-112",
            description: "Two corridor lights need replacement.",
            status: "Resolved",
            assigned: "Electrical Team",
            created: new Date(now - 86400000 * 3).toISOString(),
            student: "Demo Student",
            image: "",
            feedback: ""
        },
        {
            id: "HX-1042384",
            title: "Mess area cleaning",
            category: "Cleanliness",
            priority: "Urgent",
            block: "Block C",
            room: "C-305",
            description: "Cleaning required in the dining area.",
            status: "Pending",
            assigned: "Housekeeping",
            created: new Date(now - 7200000).toISOString(),
            student: "Demo Student",
            image: "",
            feedback: ""
        }
    ];

    notifications = [
        {
            id: Date.now(),
            title: "Welcome to HOSTELX",
            message: "Your hostel complaint dashboard is ready.",
            time: new Date().toISOString(),
            read: false
        }
    ];

    saveData();
}

// ==========================================
// NOTIFICATIONS
// ==========================================

function addNotification(title, message) {

    notifications.unshift({
        id: Date.now() + Math.random(),
        title: title,
        message: message,
        time: new Date().toISOString(),
        read: false
    });

    saveData();
    updateNotificationCount();
}

function updateNotificationCount() {

    const unread = notifications.filter(n => !n.read).length;

    $("#notificationCount").textContent = unread;
}

function renderNotifications() {

    const container = $("#notificationList");

    if (notifications.length === 0) {
        container.innerHTML =
            `<div class="empty">No notifications available.</div>`;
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

// MARK NOTIFICATIONS AS READ
$("#markRead").addEventListener("click", () => {

    notifications.forEach(n => n.read = true);

    saveData();
    renderNotifications();

    showToast("All notifications marked as read.");
});

// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(page) {

    if (page === "analytics" && !isAdmin) {
        showToast("Switch to Admin Demo to access analytics.");
        return;
    }

    $$(".page").forEach(section => {
        section.classList.toggle(
            "active",
            section.id === page
        );
    });

    $$(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    const names = {
        overview: "Overview",
        new: "Raise Complaint",
        complaints: "All Complaints",
        notifications: "Notifications",
        analytics: "Analytics"
    };

    $("#breadcrumb").textContent = names[page] || "Overview";

    if (page === "notifications") {
        renderNotifications();
    }

    if (page === "complaints") {
        renderComplaints();
    }

    if (page === "analytics") {
        renderAnalytics();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// SIDEBAR NAVIGATION
$$(".nav-link").forEach(button => {

    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });

});

// DASHBOARD BUTTONS
$$("[data-go]").forEach(button => {

    button.addEventListener("click", () => {
        showPage(button.dataset.go);
    });

});

// ==========================================
// STUDENT / ADMIN SWITCH
// ==========================================

$("#roleSwitch").addEventListener("click", () => {

    isAdmin = !isAdmin;

    document.body.classList.toggle("admin-mode", isAdmin);

    if (isAdmin) {

        $("#profileName").textContent = "Hostel Administrator";
        $("#profileRole").textContent = "Admin · Hostel Office";

        $("#welcomeName").textContent = "Administrator";

        $("#avatar").textContent = "H";
        $("#topAvatar").textContent = "H";
        $("#topName").textContent = "Admin";

        $("#roleSwitch").textContent =
            "⇄ Switch to Student Demo";

        showToast("Admin demo enabled.");

    } else {

        $("#profileName").textContent = "Ayush Pal";
        $("#profileRole").textContent = "Student · B-204";

        $("#welcomeName").textContent = "Ayush";

        $("#avatar").textContent = "A";
        $("#topAvatar").textContent = "A";
        $("#topName").textContent = "Ayush";

        $("#roleSwitch").textContent =
            "⇄ Switch to Admin Demo";

        showToast("Student demo enabled.");
    }

    refreshDashboard();
    showPage("overview");

});

// ==========================================
// STUDENT DATA VISIBILITY
// ==========================================

function getVisibleComplaints() {

    if (isAdmin) {
        return complaints;
    }

    return complaints.filter(c =>
        c.room === "B-204" ||
        c.student === "Ayush Pal"
    );
}

// ==========================================
// DASHBOARD STATISTICS
// ==========================================

function renderStatistics() {

    const data = getVisibleComplaints();

    const total = data.length;

    const pending = data.filter(c =>
        c.status === "Pending"
    ).length;

    const progress = data.filter(c =>
        c.status === "In Progress"
    ).length;

    const resolved = data.filter(c =>
        c.status === "Resolved"
    ).length;

    $("#totalCount").textContent = total;
    $("#pendingCount").textContent = pending;
    $("#progressCount").textContent = progress;
    $("#resolvedCount").textContent = resolved;

    $("#chartTotal").textContent = total;

    $("#legendPending").textContent = pending;
    $("#legendProgress").textContent = progress;
    $("#legendResolved").textContent = resolved;

    // DYNAMIC DONUT CHART

    const pendingAngle = total ? pending / total * 360 : 0;

    const progressAngle = total
        ? (pending + progress) / total * 360
        : 0;

    $("#donut").style.background = `
        conic-gradient(
            var(--orange) 0deg ${pendingAngle}deg,
            var(--purple) ${pendingAngle}deg ${progressAngle}deg,
            var(--green) ${progressAngle}deg 360deg
        )
    `;

    renderRecentComplaints();
}

// ==========================================
// RECENT COMPLAINTS
// ==========================================

function categoryIcon(category) {

    const icons = {
        Electrical: "ϟ",
        Plumbing: "⌁",
        Cleanliness: "✧",
        "Internet / Wi-Fi": "⌁",
        Furniture: "▣",
        "Food / Mess": "◉",
        "Room / Facilities": "⌂",
        Other: "◇"
    };

    return icons[category] || "◇";
}

function statusClass(status) {
    return status.toLowerCase().replaceAll(" ", "-");
}

function renderRecentComplaints() {

    const list = getVisibleComplaints()
        .slice()
        .sort((a, b) =>
            new Date(b.created) - new Date(a.created)
        )
        .slice(0, 4);

    const container = $("#recentList");

    if (!list.length) {
        container.innerHTML =
            `<div class="empty">No complaints submitted yet.</div>`;
        return;
    }

    container.innerHTML = list.map(c => `

        <div class="complaint-item" data-id="${safe(c.id)}">

            <div class="complaint-icon">
                ${categoryIcon(c.category)}
            </div>

            <div class="complaint-info">

                <strong>${safe(c.title)}</strong>

                <small>
                    ${safe(c.id)} · ${safe(c.category)}
                    · ${formatDate(c.created)}
                </small>

            </div>

            <span class="status status-${statusClass(c.status)}">
                ${safe(c.status)}
            </span>

        </div>

    `).join("");
}

// ==========================================
// SUBMIT COMPLAINT
// ==========================================

$("#complaintForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const title = $("#title").value.trim();
    const description = $("#description").value.trim();

    if (!title || !description) {
        showToast("Please complete all required fields.");
        return;
    }

    const newComplaint = {

        id: generateID(),

        title: title,

        category: $("#category").value,

        priority: $("#priority").value,

        block: $("#block").value.trim(),

        room: $("#room").value.trim(),

        description: description,

        status: "Pending",

        assigned: "Awaiting assignment",

        created: new Date().toISOString(),

        student: "Ayush Pal",

        image: imageData,

        feedback: ""
    };

    complaints.unshift(newComplaint);

    saveData();

    addNotification(
        "Complaint Submitted",
        `${newComplaint.id} has been submitted successfully.`
    );

    this.reset();

    $("#block").value = "Block B";
    $("#room").value = "B-204";

    imageData = "";

    $("#imagePreview").style.display = "none";

    refreshDashboard();

    showPage("complaints");

    showToast(
        "Complaint submitted! ID: " + newComplaint.id
    );

});

// ==========================================
// IMAGE UPLOAD AND PREVIEW
// ==========================================

$("#image").addEventListener("change", function(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        showToast("Please select an image file.");

        this.value = "";
        return;
    }

    if (file.size > 2 * 1024 * 1024) {

        showToast("Image size must be below 2 MB.");

        this.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        imageData = reader.result;

        $("#imagePreview").src = imageData;

        $("#imagePreview").style.display = "block";
    };

    reader.readAsDataURL(file);

});

// ==========================================
// CLEAR FORM
// ==========================================

$("#clearForm").addEventListener("click", () => {

    imageData = "";

    $("#imagePreview").style.display = "none";

});

// ==========================================
// COMPLAINT TRACKING TABLE
// ==========================================

function renderComplaints() {

    const search = $("#search").value.toLowerCase();

    const status = $("#statusFilter").value;

    const category = $("#categoryFilter").value;

    let data = getVisibleComplaints();

    data = data.filter(c => {

        const matchSearch = [
            c.id,
            c.title,
            c.room,
            c.category
        ].join(" ").toLowerCase().includes(search);

        const matchStatus =
            status === "All" || c.status === status;

        const matchCategory =
            category === "All" || c.category === category;

        return matchSearch && matchStatus && matchCategory;

    });

    data.sort((a, b) =>
        new Date(b.created) - new Date(a.created)
    );

    const container = $("#complaintTable");

    if (!data.length) {

        container.innerHTML =
            `<div class="empty">No matching complaints found.</div>`;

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
                    <th>PRIORITY</th>
                    <th>STATUS</th>
                    <th>ROOM</th>
                </tr>
            </thead>

            <tbody>

                ${data.map(c => `

                    <tr data-id="${safe(c.id)}">

                        <td>
                            <strong>${safe(c.title)}</strong>
                            <small>${safe(c.id)}</small>
                        </td>

                        <td>${safe(c.category)}</td>

                        <td>${formatDate(c.created)}</td>

                        <td>
                            <span class="priority-${safe(c.priority)}">
                                ${safe(c.priority)}
                            </span>
                        </td>

                        <td>
                            <span class="status status-${statusClass(c.status)}">
                                ${safe(c.status)}
                            </span>
                        </td>

                        <td>${safe(c.room)}</td>

                    </tr>

                `).join("")}

            </tbody>

        </table>

        </div>
    `;
}

// SEARCH AND FILTERS
$("#search").addEventListener("input", renderComplaints);

$("#statusFilter").addEventListener("change", renderComplaints);

$("#categoryFilter").addEventListener("change", renderComplaints);

// ==========================================
// COMPLAINT DETAILS MODAL
// ==========================================

function openComplaintDetails(id) {

    const complaint = complaints.find(c => c.id === id);

    if (!complaint) return;

    const c = complaint;

    $("#modalContent").innerHTML = `

        <p class="eyebrow">
            COMPLAINT DETAILS / ${safe(c.id)}
        </p>

        <h2>${safe(c.title)}</h2>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;">

            <span class="status status-${statusClass(c.status)}">
                ${safe(c.status)}
            </span>

            <span class="status">
                ${safe(c.priority)} Priority
            </span>

            <span class="status">
                ${safe(c.category)}
            </span>

        </div>

        <div class="detail-block">
            <small>DESCRIPTION</small>
            <p>${safe(c.description)}</p>
        </div>

        <div class="detail-block">
            <small>LOCATION</small>
            <p>${safe(c.block)} · Room ${safe(c.room)}</p>
        </div>

        <div class="detail-block">
            <small>ASSIGNED TEAM</small>
            <p>${safe(c.assigned)}</p>
        </div>

        <div class="detail-block">
            <small>SUBMITTED</small>
            <p>${formatDate(c.created)}</p>
        </div>

        ${c.image ? `
            <img
                src="${c.image}"
                class="detail-image"
                alt="Complaint attachment"
            >
        ` : ""}

        ${isAdmin ? `

            <div class="detail-actions">

                <select id="adminStatus">

                    <option ${c.status === "Pending" ? "selected" : ""}>
                        Pending
                    </option>

                    <option ${c.status === "In Progress" ? "selected" : ""}>
                        In Progress
                    </option>

                    <option ${c.status === "Resolved" ? "selected" : ""}>
                        Resolved
                    </option>

                </select>

                <select id="adminAssign">

                    ${[
                        "Maintenance Team",
                        "Electrical Team",
                        "Plumbing Team",
                        "IT Support",
                        "Housekeeping",
                        "Hostel Office"
                    ].map(team => `
                        <option ${c.assigned === team ? "selected" : ""}>
                            ${team}
                        </option>
                    `).join("")}

                </select>

                <button class="primary-btn" id="saveUpdate">
                    Save Update
                </button>

            </div>

        ` : ""}

        ${!isAdmin && c.status === "Resolved" && !c.feedback ? `

            <div class="detail-actions">

                <select id="feedback">

                    <option value="">Rate Resolution</option>
                    <option>Excellent</option>
                    <option>Good</option>
                    <option>Average</option>
                    <option>Needs Improvement</option>

                </select>

                <button class="primary-btn" id="sendFeedback">
                    Submit Feedback
                </button>

            </div>

        ` : ""}

        ${c.feedback ? `

            <div class="detail-block">
                <small>STUDENT FEEDBACK</small>
                <p>${safe(c.feedback)}</p>
            </div>

        ` : ""}

    `;

    $("#modal").classList.add("open");

    // ADMIN UPDATE
    $("#saveUpdate")?.addEventListener("click", () => {

        const oldStatus = c.status;
        const oldTeam = c.assigned;

        c.status = $("#adminStatus").value;
        c.assigned = $("#adminAssign").value;

        saveData();

        if (oldStatus !== c.status) {

            addNotification(
                "Complaint Status Updated",
                `${c.id} is now ${c.status}.`
            );

        }

        if (oldTeam !== c.assigned) {

            addNotification(
                "Complaint Assigned",
                `${c.id} assigned to ${c.assigned}.`
            );

        }

        $("#modal").classList.remove("open");

        refreshDashboard();

        showToast("Complaint updated successfully.");

    });

    // STUDENT FEEDBACK
    $("#sendFeedback")?.addEventListener("click", () => {

        const feedback = $("#feedback").value;

        if (!feedback) {
            showToast("Please select a rating.");
            return;
        }

        c.feedback = feedback;

        saveData();

        $("#modal").classList.remove("open");

        refreshDashboard();

        showToast("Thank you for your feedback!");

    });

}

// OPEN DETAILS WHEN A COMPLAINT IS CLICKED
document.addEventListener("click", event => {

    const item = event.target.closest("[data-id]");

    if (item) {
        openComplaintDetails(item.dataset.id);
    }

});

// CLOSE MODAL
$("#closeModal").addEventListener("click", () => {
    $("#modal").classList.remove("open");
});

$("#modal").addEventListener("click", event => {

    if (event.target.id === "modal") {
        $("#modal").classList.remove("open");
    }

});

// ==========================================
// ADMIN ANALYTICS
// ==========================================

function renderAnalytics() {

    const total = complaints.length;

    const resolved = complaints.filter(c =>
        c.status === "Resolved"
    ).length;

    const urgent = complaints.filter(c =>
        c.priority === "Urgent" &&
        c.status !== "Resolved"
    ).length;

    const categories = [...new Set(
        complaints.map(c => c.category)
    )];

    $("#aTotal").textContent = total;

    $("#aRate").textContent =
        (total ? Math.round(resolved / total * 100) : 0) + "%";

    $("#aUrgent").textContent = urgent;

    $("#aCategories").textContent = categories.length;

    const counts = categories.map(category => ({

        category,

        count: complaints.filter(c =>
            c.category === category
        ).length

    })).sort((a, b) => b.count - a.count);

    $("#categoryBars").innerHTML = counts.length
        ? counts.map(item => `

            <div class="bar-row">

                <span>${safe(item.category)}</span>

                <div class="bar-track">

                    <div
                        class="bar-fill"
                        style="width:${item.count / Math.max(total, 1) * 100}%"
                    ></div>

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

        [
            "Complaint ID",
            "Title",
            "Category",
            "Priority",
            "Block",
            "Room",
            "Status",
            "Assigned Team",
            "Created Date"
        ],

        ...complaints.map(c => [

            c.id,
            c.title,
            c.category,
            c.priority,
            c.block,
            c.room,
            c.status,
            c.assigned,
            c.created

        ])

    ];

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value ?? "").replaceAll('"', '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(
        [csv],
        { type: "text/csv" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "hostelx-complaints.csv";

    link.click();

    URL.revokeObjectURL(url);

    showToast("CSV file exported successfully.");

});

// ==========================================
// REFRESH DASHBOARD
// ==========================================

function refreshDashboard() {

    renderStatistics();

    renderComplaints();

    renderNotifications();

    renderAnalytics();

}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

function init() {

    initializeData();

    $("#today").textContent =
        new Date().toLocaleDateString([], {
            weekday: "short",
            month: "short",
            day: "numeric"
        });

    refreshDashboard();

    $("#notificationButton").addEventListener("click", () => {
        showPage("notifications");
    });

}

init();
