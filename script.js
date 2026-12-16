const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const locationInput = document.getElementById("locationInput");
const priorityInput = document.getElementById("priorityInput");
const nameInput = document.getElementById("nameInput");
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const message = document.getElementById("message");
const addBtn = document.getElementById("addBtn");
const issueList = document.getElementById("issueList");
const chart = document.getElementById("chart");
const hotspotSummary = document.getElementById("hotspotSummary");

const LOCATIONS = ["Classroom", "Toilet", "Playground", "Library", "Canteen", "Corridor"];

let issues = [];
let currentFilter = "All";
let photoData = "";

try {
    issues = JSON.parse(localStorage.getItem("schoolIssues")) || [];
} catch (e) {
    issues = [];
}

function save() {
    try {
        localStorage.setItem("schoolIssues", JSON.stringify(issues));
        return true;
    } catch (e) {
        return false;
    }
}

/* ---------- Photo handling (shrinks image so it fits in storage) ---------- */
photoInput.addEventListener("change", function () {
    const file = photoInput.files[0];
    photoData = "";
    photoPreview.style.display = "none";

    if (!file) return;

    if (file.type.indexOf("image/") !== 0) {
        message.textContent = "Please choose an image file.";
        photoInput.value = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const maxSize = 500;
            let w = img.width;
            let h = img.height;
            if (w > maxSize || h > maxSize) {
                const scale = maxSize / Math.max(w, h);
                w = Math.round(w * scale);
                h = Math.round(h * scale);
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            canvas.getContext("2d").drawImage(img, 0, 0, w, h);
            photoData = canvas.toDataURL("image/jpeg", 0.6);
            photoPreview.src = photoData;
            photoPreview.style.display = "block";
            message.textContent = "";
        };
        img.onerror = function () {
            message.textContent = "Could not read that image. Try another one.";
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
});

/* ---------- Status helpers ---------- */
function nextStatus(status) {
    if (status === "Reported") return "In Progress";
    if (status === "In Progress") return "Resolved";
    return "Reported";
}

function buttonText(status) {
    if (status === "Reported") return "Start Fixing";
    if (status === "In Progress") return "Mark Resolved";
    return "Reopen";
}

/* ---------- Hotspot chart ---------- */
function drawChart() {
    chart.innerHTML = "";

    const open = issues.filter(function (i) { return i.status !== "Resolved"; });

    if (open.length === 0) {
        hotspotSummary.textContent = "No open problems right now. 🎉";
        return;
    }

    const counts = {};
    LOCATIONS.forEach(function (l) { counts[l] = 0; });
    open.forEach(function (i) {
        counts[i.location] = (counts[i.location] || 0) + 1;
    });

    const names = Object.keys(counts).sort(function (a, b) {
        return counts[b] - counts[a];
    });

    const max = counts[names[0]];
    hotspotSummary.textContent =
        "Most problematic area: " + names[0] + " (" + max + " open " +
        (max === 1 ? "problem" : "problems") + ")";

    names.forEach(function (name) {
        const row = document.createElement("div");
        row.className = "bar-row";

        const label = document.createElement("span");
        label.className = "bar-label";
        label.textContent = name;

        const track = document.createElement("div");
        track.className = "bar-track";

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = (counts[name] / max * 100) + "%";
        track.appendChild(fill);

        const count = document.createElement("span");
        count.className = "bar-count";
        count.textContent = counts[name];

        row.appendChild(label);
        row.appendChild(track);
        row.appendChild(count);
        chart.appendChild(row);
    });
}

/* ---------- Main display ---------- */
function display() {
    issueList.innerHTML = "";

    const shown = issues.filter(function (i) {
        return currentFilter === "All" || i.status === currentFilter;
    });

    if (shown.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "No reports here. Great job, school! 🎉";
        issueList.appendChild(empty);
    }

    shown.slice().reverse().forEach(function (issue) {
        const li = document.createElement("li");
        li.className = "issue " + issue.priority;
        if (issue.status === "Resolved") li.classList.add("done");

        const badge = document.createElement("span");
        badge.className = "badge " + issue.status.replace(" ", "");
        badge.textContent = issue.status;

        const title = document.createElement("h3");
        title.textContent = issue.title;

        const cat = document.createElement("p");
        cat.textContent = "Category: " + issue.category;

        const loc = document.createElement("p");
        loc.textContent = "Location: " + issue.location + "  |  Priority: " + issue.priority;

        const who = document.createElement("p");
        who.textContent = "Reported by " + issue.reporter + " on " + issue.date;

        li.appendChild(badge);
        li.appendChild(title);
        li.appendChild(cat);
        li.appendChild(loc);
        li.appendChild(who);

        if (issue.photo) {
            const pic = document.createElement("img");
            pic.src = issue.photo;
            pic.alt = "Photo of the problem";
            li.appendChild(pic);
        }

        const actions = document.createElement("div");
        actions.className = "actions";

        const statusBtn = document.createElement("button");
        statusBtn.className = "status-btn";
        statusBtn.textContent = buttonText(issue.status);
        statusBtn.addEventListener("click", function () {
            issue.status = nextStatus(issue.status);
            save();
            display();
        });

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", function () {
            issues = issues.filter(function (i) { return i.id !== issue.id; });
            save();
            display();
        });

        actions.appendChild(statusBtn);
        actions.appendChild(delBtn);
        li.appendChild(actions);

        issueList.appendChild(li);
    });

    updateStats();
    drawChart();
}

function countStatus(s) {
    return issues.filter(function (i) { return i.status === s; }).length;
}

function updateStats() {
    document.getElementById("total").textContent = issues.length;
    document.getElementById("reported").textContent = countStatus("Reported");
    document.getElementById("progress").textContent = countStatus("In Progress");
    document.getElementById("resolved").textContent = countStatus("Resolved");
}

/* ---------- Submit a report ---------- */
addBtn.addEventListener("click", function () {
    const title = titleInput.value.trim();
    const category = categoryInput.value;
    const location = locationInput.value;

    if (title === "" || category === "" || location === "") {
        message.textContent = "Please enter the problem, category and location!";
        return;
    }

    const newIssue = {
        id: Date.now(),
        title: title,
        category: category,
        location: location,
        priority: priorityInput.value,
        reporter: nameInput.value.trim() || "Anonymous",
        date: new Date().toLocaleDateString(),
        status: "Reported",
        photo: photoData
    };

    issues.push(newIssue);

    if (!save()) {
        issues.pop();
        message.textContent = "Storage is full. Delete some old reports or use a smaller photo.";
        return;
    }

    message.textContent = "";
    display();

    titleInput.value = "";
    categoryInput.value = "";
    locationInput.value = "";
    priorityInput.value = "Medium";
    nameInput.value = "";
    photoInput.value = "";
    photoData = "";
    photoPreview.style.display = "none";
});

document.querySelectorAll(".filter").forEach(function (btn) {
    btn.addEventListener("click", function () {
        currentFilter = btn.getAttribute("data-filter");
        document.querySelectorAll(".filter").forEach(function (b) {
            b.classList.remove("active");
        });
        btn.classList.add("active");
        display();
    });
});

display();
