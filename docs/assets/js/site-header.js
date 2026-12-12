const siteBase = new URL("../../", import.meta.url);

const pages = [
    ["Home", ""],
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
        </div>
      </header>
    `;

        if (window.Alpine) {
            window.Alpine.initTree(this);
        }
    }
}

customElements.define("site-header", SiteHeader);
