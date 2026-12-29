/**
 * Progressive enhancement for site interactions.
 * All external text is inserted as text, never interpreted as HTML.
 */
document.addEventListener("DOMContentLoaded", () => {
    initializeTooltips();
    initializeAnchorNavigation();
    initializeCommunicationCoach();
});

/** Initialize Bootstrap tooltips only when the Bootstrap bundle is available. */
function initializeTooltips() {
    if (!window.bootstrap || typeof window.bootstrap.Tooltip !== "function") {
        return;
    }

    document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((element) => {
        window.bootstrap.Tooltip.getOrCreateInstance(element);
    });
}

/** Enhance fragment links without breaking keyboard or reduced-motion preferences. */
function initializeAnchorNavigation() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", (event) => {
            const fragment = anchor.getAttribute("href");
            if (!fragment || fragment.length < 2) {
                return;
            }

            let targetId;
            try {
                targetId = decodeURIComponent(fragment.slice(1));
            } catch {
                return; // Malformed percent-encoding: leave native behavior alone.
            }
            const target = document.getElementById(targetId);
            if (!target) {
                return;
            }

            event.preventDefault();
            target.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "auto"
                    : "smooth",
                block: "start"
            });
        });
    });
}

/**
 * Connect the practice form to the same bounded, CSRF-protected endpoint as chat.
 * This tool provides educational communication prompts, not clinical assessment.
 */
function initializeCommunicationCoach() {
    const form = document.getElementById("communication-coach-form");
    const messageInput = document.getElementById("communication-challenge");
    const consentCheckbox = document.getElementById("communication-coach-consent");
    const feedback = document.getElementById("communication-feedback");
    const submitButton = document.getElementById("communication-coach-submit");

    if (!form || !messageInput || !consentCheckbox || !feedback || !submitButton) {
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const challenge = messageInput.value.trim();
        if (!challenge) {
            feedback.textContent = "Please describe a communication challenge first.";
            feedback.dataset.state = "error";
            messageInput.focus();
            return;
        }

        if (challenge.length > 1_700) {
            feedback.textContent = "Please keep your description under 1,700 characters.";
            feedback.dataset.state = "error";
            return;
        }

        if (!consentCheckbox.checked) {
            feedback.textContent = "Please review the provider disclosure and consent before sending.";
            feedback.dataset.state = "error";
            consentCheckbox.focus();
            return;
        }

        const aiConfig = window.aiConfig;
        if (!aiConfig || !aiConfig.enabled || !aiConfig.chatEndpoint) {
            feedback.textContent = "The automated practice coach is not available right now. You can still use the exercises on this page.";
            feedback.dataset.state = "error";
            return;
        }

        const requestMessage = [
            "Offer a brief, non-clinical communication practice suggestion for this situation.",
            "Do not diagnose, assess risk, claim to provide therapy, or present one answer as universally correct.",
            "Offer one or two empathetic, practical options and encourage professional support where appropriate.",
            "Situation:",
            challenge
        ].join("\n");

        submitButton.disabled = true;
        feedback.dataset.state = "loading";
        feedback.textContent = "Thinking through a practical next step…";

        try {
            const response = await fetch(aiConfig.chatEndpoint, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": getDjangoCSRFToken()
                },
                body: JSON.stringify({ message: requestMessage, consent: true }),
                signal: AbortSignal.timeout(30_000)
            });

            const result = await response.json().catch(() => null);
            if (!response.ok || !result?.success || typeof result.response !== "string") {
                throw new Error("The communication coach request was unsuccessful.");
            }

            feedback.textContent = result.response;
            feedback.dataset.state = "success";
        } catch (_error) {
            // Never log personal descriptions or send them to analytics.
            feedback.textContent = "The coach could not respond just now. Please try again later.";
            feedback.dataset.state = "error";
        } finally {
            submitButton.disabled = false;
        }
    });
}

/** Read the same-origin CSRF cookie generated by Django's CSRF middleware. */
function getDjangoCSRFToken() {
    const prefix = "csrftoken=";
    const csrfCookie = document.cookie
        .split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith(prefix));

    if (csrfCookie) {
        try {
            return decodeURIComponent(csrfCookie.slice(prefix.length));
        } catch {
            return csrfCookie.slice(prefix.length);
        }
    }

    return document.querySelector("[name=csrfmiddlewaretoken]")?.value || "";
}
