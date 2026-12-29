/** Stamp the current year into every [data-current-year] hook. */
const currentYear = String(new Date().getFullYear());

document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = currentYear;

    if (element.tagName === "TIME") {
        element.setAttribute("datetime", currentYear);
    }
});
