# NDS Report

Findings about NDS itself, for its maintainer. NDS 2.3.1, instructions v4.1.

## Status Section: the 404 template and the component doc give the image a different `alt`

- **Kind:** doc contradiction.
- **Where:** `templates/404-template.md` has `alt="404 Error"`. `layout/status-section.md`, canon `#status-image`, has `alt=""`, and its Best Practices say: "Give an illustration an empty `alt` when the title says the same thing."
- **Repro:** compare the `img` of both. The template's title, "Something went wrong", does not say 404, so either the title or the `alt` can change.
- **Used here:** the component doc, with the title "Page not found" and an empty `alt`.
