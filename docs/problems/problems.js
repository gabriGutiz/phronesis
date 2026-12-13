import {
    getProblemFilters,
    getProblemPath,
    loadProblems,
    searchProblems,
} from "../assets/js/problem-catalog.js";

const tagFilter = document.querySelector("#tag-filter");
const languageFilter = document.querySelector("#language-filter");
const problemList = document.querySelector("#problem-list");
const resultCount = document.querySelector("#problem-results-count");
const emptyState = document.querySelector("#problem-empty");
const errorMessage = document.querySelector("#problem-error");
const siteBase = new URL("../", import.meta.url);
let problems = [];

function appendOptions(select, options) {
    for (const value of options) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.append(option);
    }
}

function appendTagOptions(container, tags) {
    for (const tag of tags) {
        const item = document.createElement("li");
        const button = document.createElement("button");
        item.className = "problem-tag problem-tag-filter-item";
        button.className = "problem-tag-filter-button";
        button.type = "button";
        button.dataset.tag = tag;
        button.textContent = tag;
        button.setAttribute("aria-pressed", "false");
        item.append(button);
        container.append(item);
    }
}

function createProblemLink(problem) {
    const link = document.createElement("a");
    link.textContent = problem.name || "Untitled problem";

    const problemPath = getProblemPath(problem.id);
    if (problemPath) {
        const problemUrl = new URL("problem", siteBase);
        problemUrl.searchParams.set("id", problem.id);
        link.href = problemUrl.href;
    } else {
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
    }

    return link;
}

function renderProblem(problem) {
    const item = document.createElement("li");
    const card = document.createElement("article");
    const heading = document.createElement("h2");
    const titleLink = createProblemLink(problem);
    const metadata = document.createElement("p");
    const tags = document.createElement("ul");

    card.className = "problem-card";
    titleLink.setAttribute("aria-label", `Open problem: ${titleLink.textContent}`);
    heading.append(titleLink);

    const difficulty = problem.difficulty || "Difficulty not set";
    const languages = problem.supportsAllLanguages
        ? "All languages"
        : problem.availableLanguages.join(", ") || "Languages not specified";
    metadata.className = "problem-card-meta";
    metadata.textContent = `${difficulty} · ${languages}`;

    tags.className = "problem-tags";
    for (const tag of problem.tags) {
        if (typeof tag !== "string" || !tag.trim()) continue;
        const tagItem = document.createElement("li");
        tagItem.className = "problem-tag";
        tagItem.textContent = tag;
        tags.append(tagItem);
    }

    card.append(heading, metadata, tags);
    item.append(card);
    return item;
}

function render() {
    const selectedTags = [...tagFilter.querySelectorAll('button[aria-pressed="true"]')]
        .map((button) => button.dataset.tag);
    const filteredProblems = searchProblems(problems, {
        tags: selectedTags,
        language: languageFilter.value,
    });

    problemList.replaceChildren(
        ...filteredProblems.map((problem) => renderProblem(problem)),
    );
    resultCount.textContent = `Showing ${filteredProblems.length} of ${problems.length} problems.`;
    emptyState.hidden = filteredProblems.length !== 0;
}

tagFilter.addEventListener("click", (event) => {
    const button = event.target instanceof Element
        ? event.target.closest("button[data-tag]")
        : null;
    if (!button || !tagFilter.contains(button)) return;

    const selected = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(selected));
    button.closest(".problem-tag-filter-item").classList.toggle("is-selected", selected);
    render();
});
languageFilter.addEventListener("change", render);

try {
    problems = await loadProblems();
    const filters = getProblemFilters(problems);
    appendTagOptions(tagFilter, filters.tags);
    appendOptions(languageFilter, filters.languages);
    render();
} catch (error) {
    resultCount.textContent = "Problems could not be loaded.";
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
}
