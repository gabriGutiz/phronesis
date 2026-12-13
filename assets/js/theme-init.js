(() => {
    const storageKey = "phronesis-theme";
    let theme;

    try {
        theme = localStorage.getItem(storageKey);
    } catch {
        theme = null;
    }

    if (theme !== "light" && theme !== "dark") {
        theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    }

    function syncThemeButtons() {
        const isDark = document.documentElement.dataset.theme === "dark";
        for (const button of document.querySelectorAll("[data-theme-toggle]")) {
            button.setAttribute("aria-pressed", String(isDark));
            const label = isDark ? "Switch to light mode" : "Switch to dark mode";
            button.setAttribute("aria-label", label);
            button.setAttribute("title", label);
        }
    }

    document.documentElement.dataset.theme = theme;
    window.syncPhronesisThemeButtons = syncThemeButtons;

    window.setPhronesisTheme = (nextTheme) => {
        const resolvedTheme = nextTheme === "dark" ? "dark" : "light";
        document.documentElement.dataset.theme = resolvedTheme;

        try {
            localStorage.setItem(storageKey, resolvedTheme);
        } catch {
            // The theme still applies for this page if storage is unavailable.
        }

        syncThemeButtons();
        document.dispatchEvent(
            new CustomEvent("phronesis-theme-change", {
                detail: { theme: resolvedTheme },
            }),
        );
    };

    document.addEventListener("click", (event) => {
        const button = event.target.closest("[data-theme-toggle]");
        if (button) {
            window.setPhronesisTheme(
                document.documentElement.dataset.theme === "dark" ? "light" : "dark",
            );
        }
    });
})();
