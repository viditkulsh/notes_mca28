# Adding notes

Anything you add to this repository shows up on **[fugdi.vercel.app](https://fugdi.vercel.app)** on its own after it is merged. You don't need to touch any website code.

Useful things to add:

- slides, PDFs and notes the professors share
- unit notes (one page per syllabus unit)
- question banks and answers, which become self-test questions and practice papers
- lab programs
- flashcards and quizzes
- NotebookLM study guides and audio overviews

## The easy way (no git needed)

1. Open the repository on GitHub and go into the right folder, for example `Sem1` → `DCN` → `Slides`.
2. Click **Add file → Upload files** and drop your files in.
3. Write one line saying what you added, then click **Propose changes** and **Create pull request**. GitHub makes your own copy (a fork) for you automatically.

To create a new folder from the website, upload a file and type the folder name before the file name, for example `Study/unit2.quiz.md`.

If you use git, the usual way works too: fork → add files → open a pull request.

## Where files go

```
Sem1/                       one folder per semester (Sem2/, Sem3/, Sem4/ as they start)
  DCN/                      one folder per subject
    subject.json            which syllabus course this is (see the end of this page)
    Units/unit-1.md         notes for Unit 1, unit-2.md for Unit 2, …
    Slides/                 lecture slides (PDF or PPTX)
    Reference/              books, papers, handouts
    Study/                  flashcards and quizzes
    NotebookLM/             NotebookLM study guides, mind maps, audio overviews
    Question_Bank.md        important questions
    Question_Bank_Ans.md    answers (become self-test questions)
Common/                     documents for the whole course: the syllabus PDF and curriculum.json
```

- Every top-level folder inside a subject becomes a section of its Library page. Files lying directly in the subject folder are listed under "General".
- **Slides and files show up on their unit's page by themselves** when the name or folder mentions the unit: `Unit 2 Lit Review.pdf`, `Slides/Unit 1/…`, `Module - 2 - Part 1.pdf`.
- **Name files so they make sense in a list**, e.g. `Unit 2 - Normalization.pdf`, not `IMG_2041.pdf`. On the site, underscores become spaces and the extension is hidden.
- **Markdown (`.md`) is best for written notes.** It shows as a formatted page with working tables, code, Mermaid diagrams, explainers and step-by-step examples. PDF slides open in the site's slide viewer, and PPTX and DOCX files can be downloaded.
- **Keep each file under 50 MB.** GitHub refuses anything over 100 MB. Compress big PDFs first (any "compress PDF" tool works), or put the file on Google Drive and add a link instead (see below).
- **Check for personal details** before uploading: phone numbers, PRNs and other people's submissions.
- Please don't upload copyrighted material such as textbook scans.

## Unit notes

Each syllabus unit has its own page on the site (e.g. DCN → Unit 2: Data Link Layer). It shows the unit's topics from the syllabus, its questions, flashcards and slides, and the notes from **`Units/unit-N.md`** in the subject folder:

```
Sem1/DCN/Units/unit-2.md
```

- Write it like any Markdown note. A leading `# Title` is dropped, because the page already has the unit's name.
- Use `##` for the main topics: they become the page's "On this page" list.
- **From NotebookLM:** paste the study guide or briefing doc for that unit straight in.
- Keep one unit per file. Long material is easier to revise in short pages.

## Interactive explainers and worked examples

Unit pages have a **Visualise it** section of interactive explainers, for example the OSI layer explorer, Hamming code, CRC long division, sliding-window timelines, a subnet calculator, two-phase commit and Python slicing. Which ones a unit shows is set by `visuals` on that unit in `Common/curriculum.json`; `featured` on a course picks the one shown on its overview page.

You can also drop any explainer into a Markdown note:

````md
```visual
crc
```
````

These are the explainers that exist so far:

| Name | What it explains |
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

New explainers are small JavaScript files in `site/public/viz-*.js`.

**Worked numericals step by step.** Put the steps in a `steps` block. Each `##` line starts a step, and readers reveal one step at a time:

````md
```steps
## Count the ones
1011001 has four 1s, which is already even.
## Add the parity bit
Even parity → append 0 → send 10110010.
```
````

## Question banks (self-test)

Answer files become a **Questions** page (questions first, answers hidden until you open them, with "Got it" ticks and print buttons) and feed the timed **practice papers**. A file counts as a question bank when its name ends in `_Ans.md`, `answer_key.md` or `answers.md`, or when it is listed under `questionBanks` in `subject.json`.

Write the headings like this:

```md
## Unit 2 — Data Link Layer

### U2-Q1. Explain Hamming code with an example.
The answer, as long as it needs to be: paragraphs, tables, code, diagrams…

### U2-Q2. Compare Go-Back-N and Selective-Repeat ARQ.
…
```

- A **question** is a `##` or `###` heading that starts with a label and a full stop: `U2-Q1.`, `Q12.`, `T3.`, `B1.` or just `1.`.
- Everything under it, down to the next question, is the answer. Sub-headings inside an answer are fine.
- A `## Unit N …` heading ties the questions below it to that unit. Other headings (`## Part A — Theory`) just group them.
- A `## Contents` list is skipped.

## Flashcards

Make a file whose name ends in `.cards.md`, for example `Sem1/ADBMS/Study/normalization.cards.md`:

```md
# Normalization

Unit: 3

Q: What is 1NF?
A: Every column holds a single (atomic) value and there are no repeating groups.

Q: What is a partial dependency?
A: A non-key column depends on only part of a composite primary key.
2NF removes it.
```

- The first line, starting with `#`, is the title of the deck.
- An optional `Unit: 3` line puts the deck on that unit's page.
- Each card is a line starting with `Q:` followed by a line starting with `A:`. The answer can run over several lines, until the next `Q:`.
- Markdown works inside cards: **bold**, `code`, lists and code blocks.

**From NotebookLM, Anki or Quizlet:** export the flashcards as CSV and rename the file to end in `.cards.csv`, e.g. `unit3.cards.csv`. The first column is the question and the second is the answer. A header row such as `Front,Back` is skipped automatically.

On the site, people flip each card and mark it **Got it** or **Again**, then go back over the ones they missed. Cards come back for review on a schedule: a card marked "Got it" returns after 1, 3, 7 and then 14 days, and "Due today" shows the ones to look at again. Progress is saved in each person's own browser.

## Quizzes

Make a file whose name ends in `.quiz.md`, for example `Sem1/DCN/Study/osi-model.quiz.md`:

```md
# OSI model

1. Which layer is responsible for routing?
- [ ] Data link
- [x] Network
- [ ] Transport
- [ ] Session
> Routers work at layer 3, the network layer.

2. Which device works at the data link layer?
- [ ] Hub
- [x] Switch
- [ ] Router
- [ ] Repeater
```

- Start each question with a number: `1.`, `2.` and so on. The question can span several lines and can include a code block.
- List the options as `- [ ]`, and mark **exactly one** right answer with `- [x]`.
- Optionally add an explanation after the options, on lines starting with `>`. It is shown once someone answers.
- An optional `Unit: 2` line under the title puts the quiz on that unit's page.

NotebookLM can't export quizzes yet, so copy the questions into this format. Claude or ChatGPT can do the conversion if you paste the quiz and this example.

**If a flashcard or quiz file has a mistake** (a `Q:` with no `A:`, or a question with no `[x]`), the site build stops and names the file and line number. That way it gets fixed before it reaches the website.

## NotebookLM

Put NotebookLM output in the subject's `NotebookLM/` folder:

| From NotebookLM | Save it as | On the site |
| --- | --- | --- |
| Study guide, briefing doc, FAQ, timeline, report | Copy the text into a `.md` file | A formatted note |
| Mind map | Download it as an image (`.png`) | An image |
| Audio overview | Download it (`.m4a`, `.mp3` or `.wav`, under about 25 MB) | A player right on the page |
| Flashcards | Export as CSV, then rename to `something.cards.csv` | A flashcard deck |
| Quiz | Copy into a `.quiz.md` file (see above) | A quiz |

**To share a whole notebook,** make it public in NotebookLM (**Share → Anyone with the link**). Then add the link to the subject's `subject.json`:

```json
"links": [
  { "title": "DCN notebook", "url": "https://notebooklm.google.com/notebook/…", "type": "notebooklm" }
]
```

It shows as an **Open in NotebookLM** button on the subject page. Public notebooks only work from a personal Google account. They are switched off for college (Workspace for Education) accounts.

For large files such as video overviews or recordings, use the same `links` list without `"type"`, pointing to Google Drive or YouTube.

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

Before anyone adds a folder, every course from the syllabus is already listed under its semester as "No material yet" or "Starts later".

All `subject.json` fields are optional:

| Field | What it does |
| --- | --- |
| `codes` | The syllabus course code(s) this folder covers: title, credits, hours, assessment and units come from `Common/curriculum.json`. |
| `short` | Short name used in breadcrumbs and the sidebar. |
| `title` | Overrides the syllabus title (only needed for folders without a course code). |
| `faculty` | Shown under the subject name. |
| `units` | Units for a course whose syllabus units are not in `curriculum.json`: `[{ "title": "…", "topics": ["…"] }]`. A unit can also take `"match": ["Module - 2"]` to pick its slides by name. |
| `questionBanks` | Which answer files are question banks, with nicer titles: `[{ "file": "Question_Bank_Ans.md", "title": "Unit-wise question bank" }]`. |
| `labs` | `"adbms"` or `"java"`: links the subject to the hand-built lab pages. |
| `sections` | Nicer titles for folders in the Library, in the order they should appear. |
| `hide` | Files or folders to keep off the site (`bin`, `*.pages`, `drafts/old.md`). |
| `links` | Buttons to outside pages: NotebookLM, Drive folders, YouTube playlists. |

**When a new semester starts,** copy its units from the syllabus PDF into `Common/curriculum.json` (each course has a `units` list like the Semester 1 courses). Then every unit gets its own page.

## Checking your change locally (optional)

If you have Node.js installed:

```sh
node site/build.js                       # stops with a clear message if a flashcard or quiz file has a mistake
python3 -m http.server -d site/public    # then open http://localhost:8000
```
