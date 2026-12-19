const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

function showMessage(text, isError = true) {
    if (!message) return;

    message.textContent = text;
    message.classList.toggle("is-error", isError);
    message.classList.toggle("is-success", !isError);
}

document.querySelectorAll("[data-password-toggle]").forEach((toggle) => {
    toggle.addEventListener("click", () => {
        const input = document.getElementById(toggle.dataset.passwordToggle);
        const showPassword = input.type === "password";

        input.type = showPassword ? "text" : "password";
        toggle.textContent = showPassword ? "Hide" : "Show";
        toggle.setAttribute("aria-label", `${showPassword ? "Hide" : "Show"} password`);
    });
});

if (registerForm) {
    const password = document.getElementById("password");
    const confirmPassword = document.getElementById("confirmPassword");

    const validatePasswordMatch = () => {
        const mismatch = confirmPassword.value && password.value !== confirmPassword.value;
        confirmPassword.setCustomValidity(mismatch ? "Your passwords do not match." : "");
    };

    password.addEventListener("input", validatePasswordMatch);
    confirmPassword.addEventListener("input", validatePasswordMatch);

    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        validatePasswordMatch();

        if (!registerForm.reportValidity()) return;

        const submitButton = registerForm.querySelector('button[type="submit"]');
        const submitLabel = submitButton.querySelector("span");
        const originalLabel = submitLabel.textContent;
        submitButton.disabled = true;
        submitLabel.textContent = "Creating account...";
        showMessage("");

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: document.getElementById("username").value.trim(),
                    email: document.getElementById("email").value.trim(),
                    password: password.value
                })
            });
            const data = await response.json();

            if (!response.ok) {
                showMessage(data.message || "We couldn't create your account. Please try again.");
                return;
            }

            showMessage("Your account is ready. Taking you to sign in…", false);
            window.setTimeout(() => {
                window.location.href = "/login";
            }, 500);
        } catch {
            showMessage("Unable to connect right now. Please try again.");
        } finally {
            submitButton.disabled = false;
            submitLabel.textContent = originalLabel;
        }
    });
}

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!loginForm.reportValidity()) return;

        const submitButton = loginForm.querySelector('button[type="submit"]');
        const submitLabel = submitButton.querySelector("span");
        const originalLabel = submitLabel.textContent;
        submitButton.disabled = true;
        submitLabel.textContent = "Signing in...";
        showMessage("");

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: document.getElementById("email").value.trim(),
                    password: document.getElementById("password").value
                })
            });
            const data = await response.json();

            if (!response.ok) {
                showMessage(data.message || "We couldn't sign you in. Check your details and try again.");
                return;
            }

            sessionStorage.setItem("token", data.token);
            window.location.href = "/dashboard";
        } catch {
            showMessage("Unable to connect right now. Please try again.");
        } finally {
            submitButton.disabled = false;
            submitLabel.textContent = originalLabel;
        }
    });
}
