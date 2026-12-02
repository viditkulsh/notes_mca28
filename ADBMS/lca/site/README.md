# ADBMS LCA website

A static site for the 30 LCA programs (Oracle + PostgreSQL code) and the viva questions.
Plain HTML, CSS and JavaScript. No framework, no npm packages.

## How it works

```
ADBMS/lca/
├── oracle/*.sql              ← source (unchanged)
├── postgres/*.sql            ← source (unchanged)
├── viva_ques/viva_questions.md
├── vercel.json               ← tells Vercel to run the build
└── site/
    ├── questions.json        ← question text + topic for Q1–Q30 (edit wording here)
    ├── build.js              ← reads everything above, writes public/data.js
    └── public/               ← the website Vercel serves
        ├── index.html
        ├── style.css
        ├── app.js
        └── data.js           ← generated, don't edit by hand
```

The title and object name of each program (e.g. `TRG_BANK_ACC_DUP`) come from the first comment line of the Oracle file.
The viva page reads `## N. Section` headings, `### Qn — ...` groups and `**N. Question?**` lines from the markdown file.

## Update content

1. Edit a `.sql` file, `questions.json` or `viva_questions.md`.
2. Run `node ADBMS/lca/site/build.js` (or just push; Vercel runs it on every deploy).

## Preview locally

```sh
node ADBMS/lca/site/build.js
open ADBMS/lca/site/public/index.html      # works straight from the file
```

## Deploy on Vercel

1. Push the repo to GitHub.
2. In Vercel: **Add New → Project → Import** this repo.
3. Set **Root Directory** to `ADBMS/lca`. Leave everything else as it is (`vercel.json` sets the build).
4. Deploy.

Or with the CLI: `cd ADBMS/lca && vercel`.

## Pages

- `#/` lists all programs, with search (also searches inside the code) and topic filters
- `#/q/7` shows one program; `#/q/7/postgres` opens the PostgreSQL tab directly
- `#/viva` is the viva revision page, with search, a section filter, "Show all answers" and "Random question"

Press `/` on any page to jump to the search box.
