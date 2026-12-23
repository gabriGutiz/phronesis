export function createFilterSelect(root, { onChange = () => {} } = {}) {
    const trigger = root.querySelector(".filter-select-trigger");
    const valueLabel = root.querySelector(".filter-select-value");
    const menu = root.querySelector(".filter-select-menu");
    const allLabel = root.dataset.allLabel || null;
    const placeholder = root.dataset.placeholder || valueLabel.textContent.trim();
    const ownerDocument = root.ownerDocument || document;
    const select = { root, close };
    let currentValue = "";

    function normalizeOptions(options) {
        return (options || []).map((option) => {
            if (typeof option === "string") return { value: option, label: option, disabled: false };
            return {
                value: option.value ?? "",
                label: option.label ?? option.value ?? "",
                disabled: option.disabled === true,
            };
        });
    }

    function displayLabelFor(value) {
        if (value === "") return allLabel || placeholder;
        const option = [...menu.querySelectorAll('[role="option"]')].find(
            (item) => item.dataset.value === value && item.dataset.disabled !== "true",
        );
        return option?.dataset.label || value;
    }

    function updateValueLabel() {
        valueLabel.textContent = displayLabelFor(currentValue);
    }

    function setSelectedState() {
        for (const option of menu.querySelectorAll('[role="option"]')) {
            option.setAttribute("aria-selected", String(option.dataset.value === currentValue));
        }
    }

    function close() {
        if (menu.hidden) return;
        menu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        root.classList.remove("is-open");
    }

    function choose(value, { focusTrigger = true } = {}) {
        const option = [...menu.querySelectorAll('[role="option"]')].find(
            (item) => item.dataset.value === value,
        );
        if (option?.dataset.disabled === "true") return;
        currentValue = value;
        updateValueLabel();
        setSelectedState();
        close();
        if (focusTrigger && !trigger.disabled) trigger.focus();
        onChange(value);
    }

    function enabledOptions() {
        return [...menu.querySelectorAll('[role="option"]')].filter(
            (option) => option.dataset.disabled !== "true",
        );
    }

    function open(moveFocus = true) {
        if (trigger.disabled || menu.children.length === 0) return;
        for (const other of getSelects()) {
            if (other.root !== root) other.close();
        }
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        root.classList.add("is-open");
        if (moveFocus) {
            const options = enabledOptions();
            const selected =
                options.find((option) => option.getAttribute("aria-selected") === "true") ??
                options[0];
            if (selected) selected.focus();
        }
    }

    trigger.addEventListener("click", () => {
        if (trigger.disabled) return;
        if (menu.hidden) open(false);
        else close();
    });

    trigger.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            open(true);
        } else if (event.key === "Escape") {
            close();
        } else if (event.key === "Tab") {
            close();
        }
    });

    menu.addEventListener("click", (event) => {
        const option = event.target instanceof Element
            ? event.target.closest('[role="option"]')
            : null;
        if (!option || !menu.contains(option)) return;
        choose(option.dataset.value ?? "");
    });

    menu.addEventListener("keydown", (event) => {
        const options = enabledOptions();
        const menuRoot = menu.getRootNode();
        const activeElement = menuRoot instanceof ShadowRoot
            ? menuRoot.activeElement
            : document.activeElement;
        const currentIndex = options.indexOf(activeElement);
        const focusAt = (index) => {
            const option = options[(index + options.length) % options.length];
            if (option) option.focus();
        };

        if (event.key === "ArrowDown") {
            event.preventDefault();
            focusAt(currentIndex + 1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            focusAt(currentIndex - 1);
        } else if (event.key === "Home") {
            event.preventDefault();
            focusAt(0);
        } else if (event.key === "End") {
            event.preventDefault();
            focusAt(options.length - 1);
        } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            const option = activeElement;
            if (option instanceof HTMLElement && option.getAttribute("role") === "option") {
                choose(option.dataset.value ?? "");
            }
        } else if (event.key === "Escape") {
            event.preventDefault();
            close();
            trigger.focus();
        } else if (event.key === "Tab") {
            close();
        }
    });

    ownerDocument.addEventListener("pointerdown", (event) => {
        if (!event.composedPath().includes(root)) close();
    });

    select.close = close;
    Object.defineProperty(select, "value", { get: () => currentValue });
    select.setDisabled = (disabled) => {
        trigger.disabled = Boolean(disabled);
        root.classList.toggle("is-disabled", Boolean(disabled));
        if (disabled) close();
    };
    select.setValue = (value) => {
        currentValue = value ?? "";
        updateValueLabel();
        setSelectedState();
    };
    select.setOptions = (options) => {
        const entries = normalizeOptions(options);
        if (allLabel) entries.unshift({ value: "", label: allLabel, disabled: false });
        const activeValue = entries.some((entry) => entry.value === currentValue)
            ? currentValue
            : "";
        const fragment = document.createDocumentFragment();
        for (const [index, entry] of entries.entries()) {
            const option = document.createElement("li");
            option.className = "filter-select-option";
            option.id = `${menu.id}-option-${index}`;
            option.dataset.value = entry.value;
            option.dataset.label = entry.label;
            option.dataset.disabled = String(entry.disabled);
            option.setAttribute("role", "option");
            option.setAttribute("aria-selected", "false");
            if (entry.disabled) {
                option.classList.add("is-disabled");
                option.setAttribute("aria-disabled", "true");
            }
            option.tabIndex = -1;
            option.textContent = entry.label;
            fragment.append(option);
        }
        menu.replaceChildren(fragment);
        currentValue = activeValue;
        updateValueLabel();
        setSelectedState();
    };

    getSelects().push(select);
    return select;
}

function getSelects() {
    return (globalThis.__phronesisFilterSelects ??= []);
}
