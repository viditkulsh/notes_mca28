# ADBMS LCA website

A static site for the 30 LCA programs and the 10 lab practicals (Oracle + PostgreSQL code for both) and the viva questions.
Plain HTML, CSS and JavaScript. No framework, no npm packages.

## How it works

```
ADBMS/
├── prac_adbms/
│   ├── q1.sql … q10.sql          ← practicals P1–P10, PostgreSQL (source, unchanged)
│   └── oracle/q1.sql … q10.sql   ← the same practicals in Oracle PL/SQL
└── lca/
    ├── oracle/*.sql              ← source (unchanged)
    ├── postgres/*.sql            ← source (unchanged)
    ├── viva_ques/viva_questions.md
    ├── vercel.json               ← tells Vercel to run the build
    └── site/
        ├── questions.json        ← question text + topic for Q1–Q30 and P1–P10 (edit wording here)
        ├── build.js              ← reads everything above, writes public/data.js
        └── public/               ← the website Vercel serves
            ├── index.html
            ├── style.css
            ├── app.js
            └── data.js           ← generated, don't edit by hand
```

The title and object name of each LCA program (e.g. `TRG_BANK_ACC_DUP`) come from the first comment line of the Oracle file.
Practicals take their name and title from `questions.json` (`practicals`) instead, because the PostgreSQL files have no such header.
The viva page reads `## N. Section` headings, `### Qn — ...` groups and `**N. Question?**` lines from the markdown file.

## Update content

1. Edit a `.sql` file (in `lca/` or `prac_adbms/`), `questions.json` or `viva_questions.md`.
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
   Keep **Include files outside the root directory in the Build Step** switched on (the default): the build reads the practicals from `ADBMS/prac_adbms`.
4. Deploy.

With the CLI, deploy from the repo root (with Root Directory set to `ADBMS/lca` as above), not from inside `ADBMS/lca`.
Running `vercel` inside `ADBMS/lca` uploads only that folder, so `prac_adbms` is missing and the build stops with "Missing ../prac_adbms/q1.sql".

## Pages

- `#/` lists the LCA programs, with search (also searches inside the code) and topic filters
- `#/q/7` shows one program; `#/q/7/postgres` opens the PostgreSQL tab directly
- `#/prac` lists the practicals the same way; `#/p/3` shows one, `#/p/3/oracle` opens the Oracle tab directly
- `#/viva` is the viva revision page, with search, a section filter, "Show all answers" and "Random question"

Press `/` on any page to jump to the search box.
