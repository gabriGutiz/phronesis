const loaders = {
    cpp: () => import("./cpp.js"),
    java: () => import("./java.js"),
    python3: () => import("./python3.js"),
    python: () => import("./python.js"),
    javascript: () => import("./javascript.js"),
    typescript: () => import("./typescript.js"),
    csharp: () => import("./csharp.js"),
    c: () => import("./c.js"),
    go: () => import("./go.js"),
    kotlin: () => import("./kotlin.js"),
    swift: () => import("./swift.js"),
    rust: () => import("./rust.js"),
    ruby: () => import("./ruby.js"),
    php: () => import("./php.js"),
    dart: () => import("./dart.js"),
    scala: () => import("./scala.js"),
    elixir: () => import("./elixir.js"),
    erlang: () => import("./erlang.js"),
    racket: () => import("./racket.js"),
};

export const languages = [
    { id: "cpp", label: "C++" },
    { id: "java", label: "Java" },
    { id: "python3", label: "Python3" },
    { id: "python", label: "Python" },
    { id: "javascript", label: "JavaScript" },
    { id: "typescript", label: "TypeScript" },
    { id: "csharp", label: "C#" },
    { id: "c", label: "C" },
    { id: "go", label: "Go" },
    { id: "kotlin", label: "Kotlin" },
    { id: "swift", label: "Swift" },
    { id: "rust", label: "Rust" },
    { id: "ruby", label: "Ruby" },
    { id: "php", label: "PHP" },
    { id: "dart", label: "Dart" },
    { id: "scala", label: "Scala" },
    { id: "elixir", label: "Elixir" },
    { id: "erlang", label: "Erlang" },
    { id: "racket", label: "Racket" },
];

export async function loadExecutor(languageId) {
    const load = loaders[languageId];
    if (!load) {
        throw new Error(`Unknown language: ${languageId}`);
    }

    return load();
}
