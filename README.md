# The Forge website

Plain HTML, CSS and JavaScript on GitHub Pages, with a Supabase project for the data. No build step: edit a file, commit, and the site updates.

| Page | For |
|---|---|
| `index.html` | Everyone |
| `apply.html` | Students. Opens and closes from the board page. Add `?preview` to see the form while it is closed |
| `team.html` | Accepted teams: four-letter code plus the email from the application |
| `board.html` | The board, at `/board` |

- `js/core.js` holds the Supabase address and its publishable key. That key is meant to be public. The database rules decide who sees what.
- Teams and visitors never touch the database directly. They go through the `forge` edge function in Supabase.
- Everything else (dates, links, applications, codes, the new year) is done on the board page, without code.
