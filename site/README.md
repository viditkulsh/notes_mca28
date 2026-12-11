# MCA Notes website (fugdi.vercel.app)

A plain library of the class material, semester by semester. Twilight black by default, with a light mode.

- **Semesters and subjects:** semesters and courses come from `Common/curriculum.json` (codes, credits, hours, assessment marks, units), transcribed from the syllabus PDF. Courses without a folder yet are still listed.
- **Home:** a semester's upcoming dates (`semester.json` `notices`), quick links (question banks, ADBMS lab, Java lab), its courses, what was added recently and the course documents.
- **Syllabus page:** one semester at a time, in two panes: its courses on the left, the chosen course's units on the right (each links to its unit page), so a semester fits on one screen.
- **Question banks page:** every file whose name says "Question bank", "Answer key", "Answers" or "_Ans", grouped by subject.
- **Subject page:** the course details, its units, its lab pages and every file, grouped by folder, with a filter. Files show when they last changed (from git).
- **Unit page:** the syllabus topics, the notes from `Units/unit-N.md`, the files for that unit, and links to the `Unit N` sections of the subject's question banks.
- **Reading:** Markdown notes with tables, code, Mermaid and working "Contents" links, plus an "On this page" list. Long notes are read one part at a time. Programs are highlighted with Copy / Download, images show inline and audio plays inline. PDFs open in the browser; slides and documents download (or open in Microsoft's online viewer).
- **Diagrams in notes:** a ```` ```visual <name> ```` block shows an interactive diagram (`viz-core.js`, `viz-dcn.js`, `viz-more.js`), and a ```` ```steps ```` block shows a worked example as numbered steps.
- **Search:** ⌘K / Ctrl+K (or `/`) searches note headings, units, lab programs, viva questions and file names (`public/search.json`).
- **Lab pages:**
  - **ADBMS:** the 30 LCA programs and the 10 lab practicals, each in Oracle and PostgreSQL, plus the viva questions.
  - **Java:** the 10 practical assignments (134 questions), with programs, notes and theory answers, plus the viva questions.

It is plain HTML, CSS and JavaScript, with no framework and no npm packages. Note pages load `marked` and `DOMPurify` (and `mermaid` when a note has a diagram) from jsDelivr, pinned with integrity hashes.

How to add notes and NotebookLM material: [CONTRIBUTING.md](../CONTRIBUTING.md).

## How it works

The content stays in the semester and subject folders. `site/` only holds the code that turns it into the website.

```
mitwpu-mca28/
├── vercel.json                   ← tells Vercel to run the build (Root Directory = repo root)
├── Common/                       ← course-wide files, listed on the home page
│   └── curriculum.json           ← the syllabus: semesters, courses, credits, assessment schemes, units, electives
├── Sem1/
│   ├── semester.json             ← optional: { "title": "Semester 1", "note": "…" }
│   ├── <Subject>/subject.json    ← course codes, short name, faculty, labs, sections, hide, links
│   └── <Subject>/Units/          ← unit-1.md, unit-2.md … (shown on the unit pages)
├── Sem1/ADBMS/
│   ├── prac_adbms/
│   │   ├── q1.sql … q10.sql      ← practicals P1–P10, PostgreSQL
│   │   └── oracle/q1.sql … q10.sql
│   └── lca/
│       ├── oracle/*.sql, postgres/*.sql
│       ├── questions.json        ← question text + topic for Q1–Q30 and P1–P10 (edit wording here)
│       └── viva_ques/viva_questions.md
├── Sem1/JAVA/lca/
│   ├── MIT WPU Java Programming Practical Assignments.pages   ← the original document
│   ├── assignments/A01.md … A10.md                           ← what the site reads (edit these)
│   ├── images/                                               ← figures used in the questions
│   └── viva_ques/viva_questions.md                           ← Java viva questions
└── site/
    ├── build.js                  ← parses the lab content above, calls notes.js, writes data.js, search.json and java/
    ├── notes.js                  ← indexes Sem*/ and Common/ with the syllabus, copies the files,
    │                               collects the search index
    └── public/                   ← the website Vercel serves
        ├── index.html, style.css
        ├── mdutil.js             ← heading ids and note parts, shared by notes.js and the browser
        ├── browse.js             ← semester pages and subject pages (units, lab links, files)
        ├── viz-core.js           ← diagram helpers (steppers, bit cells) and the ```visual / ```steps blocks
        ├── viz-dcn.js            ← OSI, capacity, parity, Hamming, CRC, checksum, ARQ, ALOHA, subnet, TCP handshake
        ├── viz-more.js           ← partitioning, 2PC, exceptions, threads, slicing, aliasing, research process
        ├── reader.js             ← unit pages, notes (parts, "On this page"), file viewer
        ├── search.js             ← the ⌘K search overlay
        ├── app.js                ← shared helpers, ADBMS / Java lab pages, theme toggle, router
        ├── data.js               ← generated (gitignored): window.LCA, window.JAVA, window.NOTES
        ├── search.json           ← generated (gitignored): the search index, loaded when search opens
        ├── files/                ← generated (gitignored): copies of every listed file, same paths as in the repo
        └── java/                 ← generated (gitignored): copies of Sem1/JAVA/lca/images
```

Only the hand-written HTML, CSS and JS files in `public/` are committed; everything else there is rebuilt on every Vercel deploy.

**Class notes (`notes.js`).** Every `SemN/` folder is a semester and every folder inside it is a subject; `subject.json` is optional. Top-level folders of a subject become its sections (root files go under "General"), ordered by `sections` in `subject.json`, then alphabetically. Not listed: dotfiles, `*.class`, `*.pyc`, `node_modules`, anything git ignores, and the subject's `hide` patterns (gitignore-style: `bin` and `*.pages` match at any depth, `lca/*.pages` is anchored, a folder hides everything in it). `links` entries need a `title` and an http(s) `url`; `"type": "notebooklm"` makes it the "Open in NotebookLM" button. `labs: "adbms"` / `"java"` links the subject to the hand-built lab pages below. Files over 25 MB get a warning in the build log.

**Syllabus and units.** A subject's `codes` link it to courses in `curriculum.json`. Its units come from the first course that has `units` (or from `subject.json` `units`). Files whose path mentions `Unit N` or `Module N` are listed on unit N's page, and headings starting with `Unit N` in the subject's other notes are linked from it.

**Dates.** `notes.js` reads the git history once (`git log --name-status -M`) to find when each file was added and last changed; renames keep the original date. Vercel clones only recent commits, so the build first runs `git fetch --unshallow`; if that fails, files that only appear in the oldest fetched commit get no date. The build log says how many files have dates.

**Moved files.** `subject.json` `moved` maps old paths to new ones, and a file opened by an old path that has a unique file of the same name in the subject is opened there, so shared links survive a tidy-up.

**Notes in parts.** Notes over 25,000 characters are split at the highest heading level that has at least two sections. Heading ids follow GitHub's rules. Both are computed by `mdutil.js`, which the build and the browser share, so search links (`?h=<id>`) land on the right part and heading.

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

**Java viva.** `Sem1/JAVA/lca/viva_ques/viva_questions.md` uses the same format as the ADBMS viva file: `## N. Section`, then `**N. Question?**` with the answer below it (or on the same line). In "Questions on Each Program", each group is headed `### A3 Q12 — Title`; join several programs with ` · ` (`### A1 Q13 · A2 Q7 — Palindrome number`). Those questions are also shown on each program's page. In section notes and answers, `A3 Q12` becomes a link to that question and `A3` a link to the assignment. The build stops if one of them names a question that doesn't exist.

## Update content

1. Add or edit files under `Sem*/` or `Common/`: notes, slides, a `.sql` file, `Sem1/ADBMS/lca/questions.json`, a `viva_questions.md`, or a `Sem1/JAVA/lca/assignments/A*.md` file.
2. Run `node site/build.js`, or just push: Vercel runs it on every deploy.

## Preview locally

```sh
node site/build.js
python3 -m http.server -d site/public 8000      # open http://localhost:8000
```

Notes and programs are fetched, so use a local server; opening `index.html` straight from the file only shows the lists.

## Deploy on Vercel

The Vercel project builds from the **repository root**: `vercel.json` sits there and runs `node site/build.js`, then serves `site/public`.

- New project: **Add New → Project → Import** this repo. Leave **Root Directory** empty and everything else as it is.
- Existing project that used `ADBMS/lca`: open **Settings → Build & Deployment → Root Directory** and clear it. Do this *before* pushing. Otherwise Vercel deploys `ADBMS/lca` as a plain folder, and the site shows a 404.
- With the CLI, run `vercel` from the repo root.

## Pages

- **Class notes:**
  - `#/` shows the current semester (upcoming dates, quick links, courses, recently added, course documents); `#/sem2` shows another semester, including ones that have not started.
  - `#/curriculum` is the programme syllabus (`#/curriculum/sem2` for another semester, `?c=java` to open a course); `#/banks` lists every question bank.
  - `#/sem1/dcn` is a subject: course details, units, lab pages and all its files (with a filter). `#/sem1/dcn/library` scrolls straight to the files, and `?q=lca/assignments` pre-fills the filter.
  - `#/sem1/dcn/unit/2` is one unit.
  - `#/sem1/dcn/f/<path inside the subject>` shows one note, program, image, audio or video. For notes, `?part=2` picks a part and `?h=<heading-id>` scrolls to a heading.
  - Older links (`#/progress`, `…/questions`, `…/paper`, `…/study`, `…/cards/viva`, moved files) still lead somewhere sensible.
  - Opened straight from the folder (`file://`), the page explains how to start a local server, since notes and search can't load that way.
- **ADBMS:**
  - `#/adbms` lists the LCA programs, with search (it also searches inside the code) and topic filters.
  - `#/q/7` shows one program; `#/q/7/postgres` opens the PostgreSQL tab directly.
  - `#/prac` lists the practicals the same way. `#/p/3` shows one; `#/p/3/oracle` opens the Oracle tab directly.
  - `#/viva` lists the viva questions, with search, a section filter and "Show all answers"; `#/viva?i=12` opens question 12.
- **Java:**
  - `#/java` lists all 134 questions grouped by assignment, with search (also inside the code).
  - `#/java/3` shows only assignment 3.
  - `#/java/3/12` shows one question, and `#/java/5/p1` shows Assignment 5, Package Q1.
  - `#/java/viva` lists the Java viva questions the same way.

Press ⌘K / Ctrl+K anywhere to search everything. On a page with its own search box (lists, viva, files), `/` jumps to that box; elsewhere it opens the site search.
