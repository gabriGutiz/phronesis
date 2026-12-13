# phronesis

A client-side only free learn-by-doing coding platform.

> In ancient Greek philosophy, [phronesis](https://en.wikipedia.org/wiki/Phronesis) (φρόνησις) refers to the type of wisdom or intelligence concerned with practical action.

The site content is in the folder [docs/](./docs), *Github does not allow using any folder to serve the site besides root and docs*.

The playground language adapters are in `docs/playground/executors/`. Each adapter exports `loadRuntime()` and `execute(code)`. Python3 uses Pyodide; Python (unversioned) and the other languages currently show an unavailable message until their runtimes are added.

## ToDos

- [x] Remember users preferences on editor (theme and keybindings and language) - local storage
- [x] Remember user theme - local storage
- [x] Add Problems page for ./docs/public/problems
- [ ] Add chapters with multiple problems about a topic - like: write you own string.h in C.
- [ ] Add search by tags - how client side will know existing tags
- [ ] Implement clues
- [ ] Fix test-1.py bug and transform print to json
- [ ] Add more languages
- [ ] Save index.json to localStorage
- [ ] Add github link button on header
- [ ] Make problem view full screen
- [ ] Think of better way to append user code to default
