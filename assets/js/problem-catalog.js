const problemIndexUrl = new URL("../../public/index.json", import.meta.url);
const allLanguagesNote = "empty list means all";

export function getProblemDirectoryUrl(problemId) {
    return `/public/problems/${encodeURIComponent(problemId)}`;
}

export function getProblemPath(folderId) {
    if (
        typeof folderId !== "string" ||
        !folderId.trim() ||
        folderId.trim() !== folderId ||
        folderId === "." ||
        folderId === ".." ||
        /[\\/]/.test(folderId)
    ) {
        return null;
    }

    return `./problems/${encodeURIComponent(folderId)}`;
}

function normalizeProblem(problem) {
    const rawLanguages = Array.isArray(problem.availableLanguages)
        ? problem.availableLanguages
        : [];
    const supportsAllLanguages =
        rawLanguages.length === 0 ||
        rawLanguages.some(
            (language) =>
                typeof language === "string" &&
                language.trim().toLowerCase() === allLanguagesNote,
        );

    return {
        ...problem,
        tags: Array.isArray(problem.tags) ? problem.tags : [],
        availableLanguages: rawLanguages.filter(
            (language) =>
                typeof language === "string" &&
                language.trim() !== "" &&
                language.trim().toLowerCase() !== allLanguagesNote,
        ),
        supportsAllLanguages,
    };
}

export async function loadProblems() {
    const response = await fetch(problemIndexUrl);

    if (!response.ok) {
        throw new Error(`Could not load problems (${response.status}).`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error("The problem index must contain a list of problems.");
    }

    return data
        .filter((problem) => problem && typeof problem === "object")
        .map(normalizeProblem);
}

export function getProblemFilters(problems) {
    const tags = new Set();
    const languages = new Set();
    const difficulties = new Set();

    for (const problem of problems) {
        for (const tag of problem.tags) {
            if (typeof tag === "string" && tag.trim()) {
                tags.add(tag.trim());
            }
        }

        for (const language of problem.availableLanguages) {
            languages.add(language.trim());
        }

        if (typeof problem.difficulty === "string" && problem.difficulty.trim()) {
            difficulties.add(problem.difficulty.trim());
        }
    }

    const sortValues = (values) =>
        [...values].sort((left, right) =>
            left.localeCompare(right, undefined, { sensitivity: "base" }),
        );

    return {
        tags: sortValues(tags),
        languages: sortValues(languages),
        difficulties: sortValues(difficulties),
    };
}

export function searchProblems(problems, { tags = [], language = "", difficulty = "", query = "" } = {}) {
    const normalizedTags = new Set(
        (Array.isArray(tags) ? tags : [])
            .filter((tag) => typeof tag === "string")
            .map((tag) => tag.trim().toLowerCase())
            .filter(Boolean),
    );
    const normalizedLanguage = language.trim().toLowerCase();
    const normalizedDifficulty =
        typeof difficulty === "string" ? difficulty.trim().toLowerCase() : "";
    const normalizedQuery = typeof query === "string" ? query.trim().toLowerCase() : "";

    return problems.filter((problem) => {
        const searchableText = [
            problem.name,
            ...problem.tags,
            ...problem.availableLanguages,
            problem.supportsAllLanguages ? "all languages" : "",
        ]
            .filter((value) => typeof value === "string")
            .join(" ")
            .toLowerCase();
        const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
        const matchesTag =
            normalizedTags.size === 0 ||
            problem.tags.some(
                (problemTag) =>
                    typeof problemTag === "string" &&
                    normalizedTags.has(problemTag.trim().toLowerCase()),
            );
        const matchesLanguage =
            !normalizedLanguage ||
            problem.supportsAllLanguages ||
            problem.availableLanguages.some(
                (problemLanguage) =>
                    problemLanguage.trim().toLowerCase() === normalizedLanguage,
            );

        const matchesDifficulty =
            !normalizedDifficulty ||
            (typeof problem.difficulty === "string" &&
                problem.difficulty.trim().toLowerCase() === normalizedDifficulty);

        return matchesQuery && matchesTag && matchesLanguage && matchesDifficulty;
    });
}
