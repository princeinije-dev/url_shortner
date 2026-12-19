const menuToggle = document.getElementById("siteMenuToggle");
const siteNavigation = document.getElementById("siteNavigation");
const shortenForm = document.getElementById("quickShortenForm");
const resultPanel = document.getElementById("quickShortenResult");

if (menuToggle && siteNavigation) {
    menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
        siteNavigation.classList.toggle("is-open", !isOpen);
    });

    siteNavigation.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open navigation");
            siteNavigation.classList.remove("is-open");
        });
    });
}

function showResultMessage(text, isError = false) {
    resultPanel.replaceChildren();
    resultPanel.hidden = false;
    resultPanel.classList.toggle("is-error", isError);
    resultPanel.textContent = text;
}

function renderShortLink(shortUrl) {
    resultPanel.replaceChildren();
    resultPanel.hidden = false;
    resultPanel.classList.remove("is-error");

    const copy = document.createElement("span");
    copy.className = "quick-result-label";
    copy.textContent = "Your short link";

    const link = document.createElement("a");
    link.href = shortUrl;
    link.textContent = shortUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "quick-result-copy";
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(shortUrl);
            copyButton.textContent = "Copied";
        } catch {
            copyButton.textContent = "Select link";
            link.focus();
        }
    });

    resultPanel.append(copy, link, copyButton);
}

if (shortenForm) {
    shortenForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const input = document.getElementById("quickUrl");
        const submitButton = shortenForm.querySelector('button[type="submit"]');
        const originalLabel = submitButton.innerHTML;
        let destination;

        try {
            destination = new URL(input.value.trim());
        } catch {
            showResultMessage("Enter a valid URL starting with http:// or https://.", true);
            input.focus();
            return;
        }

        if (!["http:", "https:"].includes(destination.protocol)) {
            showResultMessage("Enter a valid URL starting with http:// or https://.", true);
            input.focus();
            return;
        }

        const token = sessionStorage.getItem("token");
        if (!token) {
            sessionStorage.setItem("pendingOriginalUrl", destination.href);
            window.location.href = "/register";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Creating link...";
        showResultMessage("Creating your short link…");

        try {
            const response = await fetch("/api/urls", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ originalUrl: destination.href })
            });

            if (response.status === 401) {
                sessionStorage.removeItem("token");
                sessionStorage.setItem("pendingOriginalUrl", destination.href);
                window.location.href = "/login";
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                showResultMessage(data.message || "We couldn't shorten that link. Please try again.", true);
                return;
            }

            const shortUrl = new URL(`/${encodeURIComponent(data.url.short_code)}`, window.location.origin).href;
            renderShortLink(shortUrl);
        } catch {
            showResultMessage("Unable to connect right now. Please try again.", true);
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = originalLabel;
        }
    });
}
