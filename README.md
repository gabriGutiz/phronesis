# phronesis

A client-side only free learn-by-doing coding platform.

> In ancient Greek philosophy, [phronesis](https://en.wikipedia.org/wiki/Phronesis) (φρόνησις) refers to the type of wisdom or intelligence concerned with practical action.

The site content is in the folder [docs/](./docs), *Github does not allow using any folder to serve the site besides root and docs*.

The playground language adapters are in `docs/playground/executors/`. Each adapter exports `loadRuntime()` and `execute(code)`. Python3 uses Pyodide; Python (unversioned) and the other languages currently show an unavailable message until their runtimes are added.

## ToDos

- [x] Remember users preferences on editor (theme and keybindings and language) - local storage
- [x] Remember user theme - local storage
- [x] Add Problems page for ./docs/public/problems
- [x] Make problem view full screen
- [x] Fix test-1.py bug and transform print to json
- [ ] Add github link button on header
- [ ] Save index.json to localStorage
- [ ] Button colors in dark mode is too bright
- [ ] Run and validate buttons on problem page must be only icons (on hover show action)
- [ ] Theme and keybindings are not changeable in problem page
- [ ] On playground page, make code area a little smaller
- [ ] On playground page, make run button to be an icon and on top of code editor

- [ ] Add chapters with multiple problems about a topic - like: write you own string.h in C.
- [ ] Add search by tags - how client side will know existing tags
- [ ] Think of better way to append user code to default
- [ ] Implement clues
- [ ] Add more languages
- [ ] Migrate code from docs/ to root
