# Contributing to ambang

ambang is a static site: HTML pages built by the tools in `tools/`, with the
specification data in `assets/spec.js` and the screening data beside it. There is
no build server and no runtime; a page is a file.

    node tools/check.mjs      # the data, its clauses and its links
    node tools/test.mjs       # the verdicts and the journey arithmetic
    node tools/build-*.mjs    # regenerate the pages from the data

Nothing is committed that the builders do not write: rebuild, then check that
`git status` is empty. The identity every commit carries, and the guard that
refuses a push carrying any other, are in `ci/`; `MAINTAINERS` names the
address and `CONTRIBUTORS` records anyone else.

<!-- patuh:conventions begin -->

## Conventions every commit and issue here follows

Generated from [conventions.json](https://github.com/irvan-putra/patuh/blob/main/conventions.json) by `tools/conventions_doc.py`. Do not edit this section by hand: patuh fails a repository whose copy has drifted.

### The commit subject

`<type>: <what changed> (#12)` - the kind of work, then the change in a few words, then the issue number it belongs to.

- Types: `bug`, `feature`, `test`, `docs`, `chore`, `refactor`.
- A commit that cannot carry the number in its subject links the issue in its body.
- The issue exists before the work starts, and the work stays on the issue it names.

### The issue body

Four lines at the top, then the detail:

```text
Type: bug
From: where this came from, with the date
Why later: what has to happen first, or Standalone: yes
Follows: #12
```

- `Type:` one of `bug`, `feature`, `test`, `docs`, `chore`, `refactor`.
- `From:` who asked and when, in his words where they exist.
- `Why later:` what has to happen first, or `Follows: #N` when it continues another issue; `Standalone: yes` when it waits on nothing.

### How a claim is supported

Every issue carries at least one of these, on its own line:

- `MEASURED: <claim> - <source>` - it was measured, and the source is named and required.
- `ARGUED: <claim>` - it rests on an argument, and the argument is in the body.
- `ASSUMED: <claim>` - it rests on an assumption.

An assumption is never the only support: an issue carried by `ASSUMED` alone is not support.

### The identity a commit carries

Every commit here is authored and committed by `irvan-putra <irvan.putra@gmail.com>`. Nothing else: an address nobody here owns is refused by the push guard and by patuh's identity check, and a commit that carries one is rewritten.

A fresh clone sets the repository's own identity before the first commit: `git config user.name irvan-putra` and `git config user.email irvan.putra@gmail.com`, in that clone, once. A machine-wide default is not an answer and is how a wrong committer gets in: on 31 December 2026 this box carried `/etc/gitconfig` with `Instinct Agent <agent@instinct.com>`, and every commit made without a repository-local identity took it, which the push guard then refused or the history had to keep. Read the author and the committer back before every push, not only after a rebase.

<!-- patuh:conventions end -->
