# phronesis

A client-side only free learn-by-doing coding platform.

> In ancient Greek philosophy, [phronesis](https://en.wikipedia.org/wiki/Phronesis) (φρόνησις) refers to the type of wisdom or intelligence concerned with practical action.

The site content is in the folder [docs/](./docs), *Github does not allow using any folder to serve the site besides root and docs*.

The playground language adapters are in `docs/playground/executors/`. Each adapter exports `loadRuntime()` and `execute(code)`. Python3 uses Pyodide; Python (unversioned) and the other languages currently show an unavailable message until their runtimes are added.
