# MCA Labs website (fugdi.vercel.app)

A static site for revising lab work:

- **ADBMS:** the 30 LCA programs and the 10 lab practicals, each in Oracle and PostgreSQL, plus the viva questions.
- **Java:** the 10 practical assignments (134 questions), with programs, notes and theory answers, plus the viva questions.

It is plain HTML, CSS and JavaScript, with no framework and no npm packages.

## How it works

The content stays in each subject's folder. `site/` only holds the code that turns it into the website.

```
mitwpu-mca28/
├── vercel.json                   ← tells Vercel to run the build (Root Directory = repo root)
├── ADBMS/
│   ├── prac_adbms/
│   │   ├── q1.sql … q10.sql      ← practicals P1–P10, PostgreSQL
│   │   └── oracle/q1.sql … q10.sql
│   └── lca/
│       ├── oracle/*.sql, postgres/*.sql
│       ├── questions.json        ← question text + topic for Q1–Q30 and P1–P10 (edit wording here)
│       └── viva_ques/viva_questions.md
├── JAVA/lca/
│   ├── MIT WPU Java Programming Practical Assignments.pages   ← the original document
│   ├── assignments/A01.md … A10.md                           ← what the site reads (edit these)
│   ├── images/                                               ← figures used in the questions
│   └── viva_ques/viva_questions.md                           ← Java viva questions
└── site/
    ├── build.js                  ← reads everything above, writes public/data.js and public/java/
    └── public/                   ← the website Vercel serves
        ├── index.html, style.css, app.js
        ├── data.js               ← generated, don't edit by hand
        └── java/                 ← generated copies of JAVA/lca/images
```

**ADBMS.** The title and object name of each LCA program (e.g. `TRG_BANK_ACC_DUP`) come from the first comment line of its Oracle file. The PostgreSQL practical files have no such header, so practicals take their name and title from `questions.json` (`practicals`). The viva page reads three things from the Markdown: `## N. Section` headings, `### Qn — ...` groups and `**N. Question?**` lines.

**Java.** The Markdown files were converted once from the `.pages` document. Since then they are the source: if a program changes, edit the `.md` file, not the `.pages` file. Each file follows this format, and the build stops with a clear message if a file doesn't:

````md
# Assignment 5: Interface and Package
Assignment Date: 28th Sep 2026 | Submission Date: 6th Oct 2026

Optional note shown under the assignment heading.

## Package Q1
Question text. Lines in a row stay on separate lines. Printed patterns go in a ```text block.
Tables (| a | b |) and figures (![Figure](../images/A09_Q04.png)) are allowed too.

### Program (2 files)
#### staffpack/Staff.java
```java
…
```
#### A5P2.java
```java
…
```

> **Note:** Compile: `javac -d . staffpack/Staff.java A5P2.java`
````

- **Question headings:** `## Q12`, `## Q9 (a)`, `## Interface Q1` or `## Package Q2`. They become the URL ids `12`, `9a`, `i1` and `p2`.
- **Sections:** `### Program` (or `### Program (N files)`), `### Answer`, `### Diagram`, `### Example Program` and `### Sample Output`.
- **Inside a section:** paragraphs, `- ` lists, `#### Sub-heading`, tables, `> ` notes and code blocks.
- **Code blocks:** every ```` ```java ```` block shows as a code card with Copy and Download buttons.
  - For a program split into files, put `#### path/File.java` right above each block; that path is shown as the file name.
  - Otherwise the file name comes from `public class X` (`X.java`).

**Java viva.** `JAVA/lca/viva_ques/viva_questions.md` uses the same format as the ADBMS viva file: `## N. Section`, then `**N. Question?**` with the answer below it (or on the same line). In "Questions on Each Program", each group is headed `### A3 Q12 — Title`; join several programs with ` · ` (`### A1 Q13 · A2 Q7 — Palindrome number`). Those questions are also shown on each program's page. In section notes and answers, `A3 Q12` becomes a link to that question and `A3` a link to the assignment. The build stops if one of them names a question that doesn't exist.

## Update content

1. Edit a `.sql` file, `ADBMS/lca/questions.json`, either `viva_questions.md`, or a `JAVA/lca/assignments/A*.md` file.
2. Run `node site/build.js`, or just push: Vercel runs it on every deploy.

## Preview locally

```sh
node site/build.js
open site/public/index.html      # works straight from the file
```

## Deploy on Vercel

The Vercel project builds from the **repository root**: `vercel.json` sits there and runs `node site/build.js`, then serves `site/public`.

- New project: **Add New → Project → Import** this repo. Leave **Root Directory** empty and everything else as it is.
- Existing project that used `ADBMS/lca`: open **Settings → Build & Deployment → Root Directory** and clear it. Do this *before* pushing. Otherwise Vercel deploys `ADBMS/lca` as a plain folder, and the site shows a 404.
- With the CLI, run `vercel` from the repo root.

## Pages

- `#/`: pick a subject.
- **ADBMS:**
  - `#/adbms` lists the LCA programs, with search (it also searches inside the code) and topic filters.
  - `#/q/7` shows one program; `#/q/7/postgres` opens the PostgreSQL tab directly.
  - `#/prac` lists the practicals the same way. `#/p/3` shows one; `#/p/3/oracle` opens the Oracle tab directly.
  - `#/viva` is the viva revision page, with search, a section filter, "Show all answers" and "Random question".
- **Java:**
  - `#/java` lists all 134 questions grouped by assignment, with search (also inside the code).
  - `#/java/3` shows only assignment 3.
  - `#/java/3/12` shows one question, and `#/java/5/p1` shows Assignment 5, Package Q1.
  - `#/java/viva` is the Java viva revision page, with the same search, section filter, "Show all answers" and "Random question".

Press `/` on any page to jump to the search box.
