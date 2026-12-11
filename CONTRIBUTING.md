# Adding notes

Anything you add to this repository shows up on **[fugdi.vercel.app](https://fugdi.vercel.app)** on its own after it is merged. You don't need to touch any website code.

Useful things to add:

- slides, PDFs and notes the professors share
- unit notes (one page per syllabus unit)
- question banks and answers
- lab programs
- NotebookLM study guides and audio overviews

## The easy way (no git needed)

1. Open the repository on GitHub and go into the right folder, for example `Sem1` → `DCN` → `Slides`.
2. Click **Add file → Upload files** and drop your files in.
3. Write one line saying what you added, then click **Propose changes** and **Create pull request**. GitHub makes your own copy (a fork) for you automatically.

To create a new folder from the website, upload a file and type the folder name before the file name, for example `Units/unit-3.md`.

If you use git, the usual way works too: fork → add files → open a pull request.

## Where files go

```
Sem1/                       one folder per semester (Sem2/, Sem3/, Sem4/ as they start)
  DCN/                      one folder per subject
    subject.json            which syllabus course this is (see the end of this page)
    Units/unit-1.md         notes for Unit 1, unit-2.md for Unit 2, …
    Slides/                 lecture slides (PDF or PPTX)
    Reference/              books, papers, handouts
    NotebookLM/             NotebookLM study guides, mind maps, audio overviews
    Question_Bank.md        important questions (or a Question_Banks/ folder, like DCN)
    Question_Bank_Ans.md    answers
Sem1/semester.json          the semester's title and upcoming dates (see below)
Common/                     documents for the whole course: the syllabus PDF and curriculum.json
```

- Every top-level folder inside a subject becomes a group in the subject's file list. Files lying directly in the subject folder are listed under "General".
- **Slides and files also show up on their unit's page** when the name or folder mentions the unit: `Unit 2 Lit Review.pdf`, `Slides/Unit 1/…`, `Module - 2 - Part 1.pdf`.
- **Name files so they make sense in a list**, e.g. `Unit 2 - Normalization.pdf`, not `IMG_2041.pdf`. On the site, underscores become spaces and the extension is hidden.
- **Question banks:** put "Question bank", "Answer key", "Answers" or "_Ans" in the file name. Those files are collected on the site's **Question banks** page. Inside them, a heading that starts with `Unit N` (`## Unit 2 — Data Link Layer`) is linked from that unit's page.
- **Dates come from git.** The site shows when each file was last changed, and the home page lists what was added recently. You don't need to write dates anywhere.
- **Markdown (`.md`) is best for written notes.** It shows as a formatted page with tables, code and Mermaid diagrams. PDFs open in the browser; PPTX and DOCX files download.
- **Keep each file under 50 MB.** GitHub refuses anything over 100 MB. Compress big PDFs first (any "compress PDF" tool works), or put the file on Google Drive and add a link instead (see below).
- **Check for personal details** before uploading: phone numbers, PRNs and other people's submissions.
- Please don't upload copyrighted material such as textbook scans.

## Unit notes

Each syllabus unit has its own page on the site (e.g. DCN → Unit 2: Data Link Layer). It shows the unit's topics from the syllabus, the notes from **`Units/unit-N.md`** in the subject folder, and the files for that unit:

```
Sem1/DCN/Units/unit-2.md
```

- Write it like any Markdown note. A leading `# Title` is dropped, because the page already has the unit's name.
- Use `##` for the main topics: they become the page's "On this page" list.
- **From NotebookLM:** paste the study guide or briefing doc for that unit straight in.
- Keep one unit per file.

### Diagrams and worked examples

A note can include an interactive diagram with a `visual` block:

````md
```visual
crc
```
````

These diagrams exist so far:

| Name | What it shows |
| --- | --- |
| `osi` | OSI vs TCP/IP layers, data units, protocols and devices |
| `capacity` | Nyquist and Shannon capacity |
| `parity` | VRC and LRC |
| `hamming` | Hamming code |
| `crc` | CRC long division |
| `checksum` | One's-complement checksum |
| `arq` | Stop-and-Wait, Go-Back-N and Selective Repeat |
| `aloha` | Pure and slotted ALOHA |
| `subnet` | IPv4 subnetting |
| `handshake` | TCP connection set-up and close |
| `partitioning` | I/O parallelism |
| `twopc` | Two-phase commit |
| `exceptions` | try/catch/finally flow |
| `threads` | Thread life cycle |
| `slicing` | Python list slicing |
| `aliasing` | Names, objects and mutability |
| `research` | The research process |

They live in `site/public/viz-*.js`.

A worked numerical can go in a `steps` block. Each `##` line starts a numbered step:

````md
```steps
## Count the ones
1011001 has four 1s, which is already even.
## Add the parity bit
Even parity → append 0 → send 10110010.
```
````

`Sem1/DCN/Units/unit-2.md` uses both.

## NotebookLM

Put NotebookLM output in the subject's `NotebookLM/` folder:

| From NotebookLM | Save it as | On the site |
| --- | --- | --- |
| Study guide, briefing doc, FAQ, timeline, report | Copy the text into a `.md` file | A formatted note |
| Mind map | Download it as an image (`.png`) | An image |
| Audio overview | Download it (`.m4a`, `.mp3` or `.wav`, under about 25 MB) | A player right on the page |

**To share a whole notebook,** make it public in NotebookLM (**Share → Anyone with the link**). Then add the link to the subject's `subject.json`:

```json
"links": [
  { "title": "DCN notebook", "url": "https://notebooklm.google.com/notebook/…", "type": "notebooklm" }
]
```

It shows as a link on the subject page. Public notebooks only work from a personal Google account. They are switched off for college (Workspace for Education) accounts.

For large files such as video overviews or recordings, use the same `links` list without `"type"`, pointing to Google Drive or YouTube.

## Upcoming dates

Exams and deadlines go in the semester's `semester.json`. They show under **Coming up** on the home page until the day has passed:

```json
{
  "title": "Semester 1",
  "notices": [
    { "date": "2026-12-19", "time": "10:30 AM – 12:00 PM", "code": "MCA40140", "text": "End-sem exam: Data Communication and Security" },
    { "date": "2027-01-05", "text": "Python assignment 3 due", "url": "https://forms.gle/…" }
  ]
}
```

Dates are written `YYYY-MM-DD`. `time`, `code` and `url` are optional: `code` (a course code from the syllabus) links the entry to that course and shows it on the course's page too; `url` links somewhere else instead. Always confirm dates against the official announcement.

## A new subject or semester

Create the folder, e.g. `Sem2/Advanced_Java/`, add a `subject.json` that names its course code from the syllabus, and add files:

```json
{
  "short": "Adv Java",
  "codes": ["MCA40200", "MCA40230"],
  "faculty": "Prof. …"
}
```

That's all. The course title, credits, weekly hours and assessment marks come from the syllabus (`Common/curriculum.json`), so they don't need typing again. A subject that covers a theory course and its lab lists both codes.

Before anyone adds a folder, every course from the syllabus is already listed under its semester.

All `subject.json` fields are optional:

| Field | What it does |
| --- | --- |
| `codes` | The syllabus course code(s) this folder covers: title, credits, hours, assessment and units come from `Common/curriculum.json`. |
| `short` | Short name used in breadcrumbs. |
| `title` | Overrides the syllabus title (only needed for folders without a course code). |
| `faculty` | Shown on the subject page. |
| `units` | Units for a course whose syllabus units are not in `curriculum.json`: `[{ "title": "…", "topics": ["…"] }]`. A unit can also take `"match": ["Module - 2"]` to pick its files by name. |
| `labs` | `"adbms"` or `"java"`: links the subject to its lab pages (programs and viva questions). |
| `sections` | Nicer titles for folders in the file list, in the order they should appear. |
| `hide` | Files or folders to keep off the site (`bin`, `*.pages`, `drafts/old.md`). |
| `moved` | Old links to a renamed or moved file keep working: `{ "Question_Bank_Ans.md": "Question_Banks/Question_Bank_Ans.md" }`. A file moved without being renamed is found automatically. |
| `links` | Links to outside pages: NotebookLM, Drive folders, YouTube playlists. |

**When a new semester starts,** copy its units from the syllabus PDF into `Common/curriculum.json` (each course has a `units` list like the Semester 1 courses). Then every unit gets its own page.

## Checking your change locally (optional)

If you have Node.js installed:

```sh
node site/build.js                       # builds the site into site/public
python3 -m http.server -d site/public    # then open http://localhost:8000
```
