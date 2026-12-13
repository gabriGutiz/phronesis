const siteBase = new URL("../../", import.meta.url);

const pages = [
    ["Home", ""],
    ["Problems", "problems/"],
    ["Playground", "playground/"],
    ["About", "about/"],
    ["Who am I?", "who-am-i/"],
];

class SiteHeader extends HTMLElement {
    connectedCallback() {
        const links = pages
            .map(
                ([label, path]) =>
                    `<a href="${new URL(path, siteBase).href}" @click="menuOpen = false">${label}</a>`,
            )
            .join("");

        this.innerHTML = `
      <header class="site-header" x-data="{ menuOpen: false }">
        <div class="site-header-inner">
          <a class="site-brand" href="${siteBase.href}" @click="menuOpen = false">Phronesis</a>
          <div class="site-header-tools">
            <button
              class="menu-toggle"
              type="button"
              aria-controls="primary-navigation"
              :aria-expanded="menuOpen"
              @click="menuOpen = !menuOpen"
            >Menu</button>
            <nav
              class="site-nav"
              id="primary-navigation"
              aria-label="Main navigation"
              x-show="menuOpen"
              @resize.window="menuOpen = false"
            >
              ${links}
            </nav>
            <button
              class="theme-toggle"
              type="button"
              data-theme-toggle
              aria-pressed="${document.documentElement.dataset.theme === "dark"}"
              aria-label="${document.documentElement.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}"
              title="${document.documentElement.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}"
            >
              <svg class="theme-icon theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
              </svg>
              <svg class="theme-icon theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            </button>
          </div>
        </div>
      </header>
    `;

        window.syncPhronesisThemeButtons?.();

        if (window.Alpine) {
            window.Alpine.initTree(this);
        }
    }
}

customElements.define("site-header", SiteHeader);
