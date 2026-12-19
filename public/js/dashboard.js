const token = sessionStorage.getItem("token");

if (!token) {
    window.location.href = "/login";
}

const state = {
    urls: [],
    editingUrlId: null,
    deletingUrlId: null
};

const elements = {
    linksContainer: document.getElementById("urlTableBody"),
    tableWrap: document.getElementById("linksTableWrap"),
    loading: document.getElementById("loadingState"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyStateTitle"),
    emptyText: document.getElementById("emptyStateText"),
    tableError: document.getElementById("tableError"),
    createForm: document.getElementById("createUrlForm"),
    createInput: document.getElementById("originalUrl"),
    message: document.getElementById("message"),
    createdLink: document.getElementById("createdLink"),
    search: document.getElementById("linkSearch"),
    editDialog: document.getElementById("editDialog"),
    editForm: document.getElementById("editUrlForm"),
    editInput: document.getElementById("editOriginalUrl"),
    deleteDialog: document.getElementById("deleteDialog"),
    deleteLabel: document.getElementById("deleteUrlLabel"),
    confirmDelete: document.getElementById("confirmDeleteBtn")
};

function showMessage(text, isError = false) {
    elements.message.textContent = text;
    elements.message.classList.toggle("is-visible", Boolean(text));
    elements.message.classList.toggle("is-error", isError);
    elements.message.classList.toggle("is-success", Boolean(text) && !isError);
}

function getShortUrl(url) {
    return new URL(`/${encodeURIComponent(url.short_code)}`, window.location.origin).href;
}

function formatNumber(value) {
    return Number(value || 0).toLocaleString();
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    }).format(date);
}

function updateStats() {
    const totalClicks = state.urls.reduce((total, url) => total + Number(url.clicks || 0), 0);
    const averageClicks = state.urls.length ? totalClicks / state.urls.length : 0;
    const linkCount = state.urls.length;

    document.getElementById("totalLinks").textContent = formatNumber(linkCount);
    document.getElementById("totalClicks").textContent = formatNumber(totalClicks);
    document.getElementById("averageClicks").textContent = formatNumber(
        Number.isInteger(averageClicks) ? averageClicks : averageClicks.toFixed(1)
    );
    document.getElementById("navLinkCount").textContent = formatNumber(linkCount);
}

function createIconButton(label, iconName, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `table-action ${className}`.trim();
    button.setAttribute("aria-label", label);
    button.title = label;

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");

    if (iconName === "copy") {
        icon.innerHTML = '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>';
    } else if (iconName === "edit") {
        icon.innerHTML = '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>';
    } else {
        icon.innerHTML = '<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5"/>';
    }

    button.append(icon);
    return button;
}

function createCell(className = "") {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    return cell;
}

function showEmptyState(title, text, isSearchResult = false) {
    elements.tableWrap.hidden = true;
    elements.emptyState.hidden = false;
    elements.emptyTitle.textContent = title;
    elements.emptyText.textContent = text;
    elements.emptyState.querySelector(".text-link").hidden = isSearchResult;
}

function renderTable() {
    elements.linksContainer.replaceChildren();

    const query = elements.search.value.trim().toLowerCase();
    const matches = state.urls.filter((url) => {
        return url.original_url.toLowerCase().includes(query)
            || url.short_code.toLowerCase().includes(query);
    });

    if (state.urls.length === 0) {
        showEmptyState("Your next link starts here", "Create a short link above and it will show up in this list.");
        return;
    }

    if (matches.length === 0) {
        showEmptyState("No links match your search", "Try another URL or short code.", true);
        return;
    }

    elements.emptyState.hidden = true;
    elements.tableWrap.hidden = false;

    matches.forEach((url) => {
        const row = document.createElement("tr");
        const destinationCell = createCell("destination-cell");
        const destination = document.createElement("a");
        destination.className = "destination-link";
        destination.href = url.original_url;
        destination.target = "_blank";
        destination.rel = "noopener noreferrer";
        destination.textContent = url.original_url;
        destination.title = url.original_url;
        destinationCell.append(destination);

        const shortCell = createCell("short-cell");
        const shortLink = document.createElement("a");
        shortLink.className = "short-link";
        shortLink.href = getShortUrl(url);
        shortLink.target = "_blank";
        shortLink.rel = "noopener noreferrer";
        shortLink.textContent = `/${url.short_code}`;
        shortCell.append(shortLink);

        const clicksCell = createCell("clicks-cell");
        clicksCell.textContent = formatNumber(url.clicks);

        const dateCell = createCell("date-cell");
        dateCell.textContent = formatDate(url.created_at);

        const actionsCell = createCell("actions-cell");
        const actions = document.createElement("div");
        actions.className = "table-actions";

        const copyButton = createIconButton("Copy short link", "copy");
        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(getShortUrl(url));
                showMessage("Short link copied to clipboard.");
            } catch {
                showMessage("Clipboard access is unavailable in this browser.", true);
            }
        });

        const editButton = createIconButton("Edit destination", "edit");
        editButton.addEventListener("click", () => openEditDialog(url));

        const deleteButton = createIconButton("Delete short link", "delete", "table-action-danger");
        deleteButton.addEventListener("click", () => openDeleteDialog(url));

        actions.append(copyButton, editButton, deleteButton);
        actionsCell.append(actions);
        row.append(destinationCell, shortCell, clicksCell, dateCell, actionsCell);
        elements.linksContainer.append(row);
    });
}

async function apiRequest(url, options = {}) {
    const headers = {
        ...options.headers,
        Authorization: `Bearer ${token}`
    };

    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
        sessionStorage.removeItem("token");
        window.location.href = "/login";
        return null;
    }

    return response;
}

async function loadUrls() {
    elements.loading.hidden = false;
    elements.tableError.hidden = true;
    elements.emptyState.hidden = true;
    elements.tableWrap.hidden = true;

    try {
        const response = await apiRequest("/api/urls");
        if (!response) return;

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || "Could not load your links.");
        }

        state.urls = Array.isArray(data.urls) ? data.urls : [];
        updateStats();
        renderTable();
    } catch (error) {
        elements.tableError.textContent = error.message || "Could not load your links. Please try again.";
        elements.tableError.hidden = false;
    } finally {
        elements.loading.hidden = true;
    }
}

function showCreatedLink(url) {
    elements.createdLink.replaceChildren();
    elements.createdLink.hidden = false;

    const label = document.createElement("span");
    label.textContent = "Your new link";

    const link = document.createElement("a");
    link.href = getShortUrl(url);
    link.textContent = link.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "created-link-copy";
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(link.href);
            copyButton.textContent = "Copied";
        } catch {
            showMessage("Clipboard access is unavailable in this browser.", true);
        }
    });

    elements.createdLink.append(label, link, copyButton);
}

function openEditDialog(url) {
    state.editingUrlId = url.url_id;
    elements.editInput.value = url.original_url;
    elements.editDialog.showModal();
    elements.editInput.focus();
}

function openDeleteDialog(url) {
    state.deletingUrlId = url.url_id;
    elements.deleteLabel.textContent = url.original_url;
    elements.deleteDialog.showModal();
}

function closeDialog(dialogId) {
    document.getElementById(dialogId).close();
}

function setAccountDetails() {
    let email = "Signed-in account";
    try {
        const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const claims = JSON.parse(atob(payload));
        if (typeof claims.email === "string" && claims.email) {
            email = claims.email;
        }
    } catch {
        sessionStorage.removeItem("token");
        window.location.href = "/login";
        return;
    }

    document.getElementById("sidebarEmail").textContent = email;
    document.getElementById("topbarEmail").textContent = email;
    document.getElementById("accountEmail").textContent = email;

    const initials = email.slice(0, 1).toUpperCase();
    document.getElementById("sidebarInitials").textContent = initials;
    document.getElementById("topbarInitials").textContent = initials;
}

function setMobileNavOpen(isOpen) {
    const sidebar = document.getElementById("dashboardSidebar");
    const toggle = document.getElementById("mobileNavToggle");
    const backdrop = document.getElementById("sidebarBackdrop");

    sidebar.classList.toggle("is-open", isOpen);
    backdrop.classList.toggle("is-visible", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    document.body.classList.toggle("nav-open", isOpen);
}

function signOut() {
    sessionStorage.removeItem("token");
    window.location.href = "/login";
}

elements.createForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const originalUrl = elements.createInput.value.trim();
    let destination;

    try {
        destination = new URL(originalUrl);
    } catch {
        showMessage("Enter a valid URL starting with http:// or https://.", true);
        return;
    }

    if (!["http:", "https:"].includes(destination.protocol)) {
        showMessage("Enter a valid URL starting with http:// or https://.", true);
        return;
    }

    const submitButton = elements.createForm.querySelector('button[type="submit"]');
    const submitLabel = submitButton.querySelector("span");
    const originalLabel = submitLabel.textContent;
    submitButton.disabled = true;
    submitLabel.textContent = "Creating link...";
    showMessage("");
    elements.createdLink.hidden = true;

    try {
        const response = await apiRequest("/api/urls", {
            method: "POST",
            body: JSON.stringify({ originalUrl: destination.href })
        });

        if (!response) return;

        const data = await response.json();
        if (!response.ok) {
            showMessage(data.message || "Could not create your short link.", true);
            return;
        }

        if (!data.url || !data.url.short_code) {
            showMessage("The server response did not include a short link.", true);
            return;
        }

        showMessage("Your short link is ready.");
        showCreatedLink(data.url);
        elements.createForm.reset();
        await loadUrls();
    } catch {
        showMessage("Unable to create your link right now. Please try again.", true);
    } finally {
        submitButton.disabled = false;
        submitLabel.textContent = originalLabel;
    }
});

elements.search.addEventListener("input", renderTable);
document.getElementById("refreshLinks").addEventListener("click", loadUrls);
document.getElementById("logoutBtn").addEventListener("click", signOut);
document.getElementById("settingsLogoutBtn").addEventListener("click", signOut);

document.getElementById("mobileNavToggle").addEventListener("click", () => {
    const isOpen = document.getElementById("mobileNavToggle").getAttribute("aria-expanded") === "true";
    setMobileNavOpen(!isOpen);
});
document.getElementById("sidebarBackdrop").addEventListener("click", () => setMobileNavOpen(false));
document.querySelectorAll(".dashboard-nav-link").forEach((link) => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".dashboard-nav-link").forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
        setMobileNavOpen(false);
    });
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMobileNavOpen(false);
});

document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => closeDialog(button.dataset.closeDialog));
});

elements.editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!elements.editForm.reportValidity()) return;

    let destination;
    try {
        destination = new URL(elements.editInput.value.trim());
    } catch {
        showMessage("Enter a valid URL starting with http:// or https://.", true);
        return;
    }

    if (!["http:", "https:"].includes(destination.protocol)) {
        showMessage("Enter a valid URL starting with http:// or https://.", true);
        return;
    }

    const submitButton = elements.editForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        const response = await apiRequest(`/api/urls/${encodeURIComponent(state.editingUrlId)}`, {
            method: "PUT",
            body: JSON.stringify({ originalUrl: destination.href })
        });
        if (!response) return;

        const data = await response.json();
        if (!response.ok) {
            showMessage(data.message || "Could not update the link.", true);
            return;
        }

        state.urls = state.urls.map((url) => url.url_id === state.editingUrlId ? data.url : url);
        elements.editDialog.close();
        renderTable();
        showMessage("Destination updated.");
    } catch {
        showMessage("Unable to update the link right now. Please try again.", true);
    } finally {
        submitButton.disabled = false;
    }
});

elements.confirmDelete.addEventListener("click", async () => {
    elements.confirmDelete.disabled = true;

    try {
        const response = await apiRequest(`/api/urls/${encodeURIComponent(state.deletingUrlId)}`, {
            method: "DELETE"
        });
        if (!response) return;

        const data = await response.json();
        if (!response.ok) {
            showMessage(data.message || "Could not delete the link.", true);
            return;
        }

        state.urls = state.urls.filter((url) => url.url_id !== state.deletingUrlId);
        elements.deleteDialog.close();
        updateStats();
        renderTable();
        showMessage("Link deleted.");
    } catch {
        showMessage("Unable to delete the link right now. Please try again.", true);
    } finally {
        elements.confirmDelete.disabled = false;
    }
});

setAccountDetails();
const pendingUrl = sessionStorage.getItem("pendingOriginalUrl");
if (pendingUrl) {
    try {
        const parsedUrl = new URL(pendingUrl);
        if (["http:", "https:"].includes(parsedUrl.protocol)) {
            elements.createInput.value = parsedUrl.href;
            showMessage("Your link is ready to shorten.");
            sessionStorage.removeItem("pendingOriginalUrl");
        }
    } catch {
        sessionStorage.removeItem("pendingOriginalUrl");
    }
}

loadUrls();
