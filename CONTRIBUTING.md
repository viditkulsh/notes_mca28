# Adding notes

Anything you add to this repository shows up on **[fugdi.vercel.app](https://fugdi.vercel.app)** on its own after it is merged. You don't need to touch any website code.

Useful things to add:

- slides, PDFs and notes the professors share
- question banks and answers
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
    Slides/                 lecture slides (PDF or PPTX)
    Reference/              books, papers, handouts
    Study/                  flashcards and quizzes
    NotebookLM/             NotebookLM study guides, mind maps, audio overviews
    Question_Bank.md        important questions
    Question_Bank_Ans.md    answers
Common/                     documents for the whole course (e.g. the syllabus)
```

- Every top-level folder inside a subject becomes a section on its page. Files lying directly in the subject folder are listed under "General".
- **Name files so they make sense in a list**, e.g. `Unit 2 - Normalization.pdf`, not `IMG_2041.pdf`. On the site, underscores become spaces and the extension is hidden.
- **Markdown (`.md`) is best for written notes.** It shows as a formatted page with working tables, code and Mermaid diagrams. PDFs open in the browser, and PPTX and DOCX files can be downloaded.
- **Keep each file under 50 MB.** GitHub refuses anything over 100 MB. Compress big PDFs first (any "compress PDF" tool works), or put the file on Google Drive and add a link instead (see below).
- **Check for personal details** before uploading: phone numbers, PRNs and other people's submissions.
- Please don't upload copyrighted material such as textbook scans.

## Flashcards

Make a file whose name ends in `.cards.md`, for example `Sem1/ADBMS/Study/normalization.cards.md`:

```md
# Normalization

Q: What is 1NF?
A: Every column holds a single (atomic) value and there are no repeating groups.

Q: What is a partial dependency?
A: A non-key column depends on only part of a composite primary key.
2NF removes it.
```

- The first line, starting with `#`, is the title of the deck.
- Each card is a line starting with `Q:` followed by a line starting with `A:`. The answer can run over several lines, until the next `Q:`.
- Markdown works inside cards: **bold**, `code`, lists and code blocks.

**From NotebookLM, Anki or Quizlet:** export the flashcards as CSV and rename the file to end in `.cards.csv`, e.g. `unit3.cards.csv`. The first column is the question and the second is the answer. A header row such as `Front,Back` is skipped automatically.

On the site, people flip each card and mark it **Got it** or **Again**. Then they can go back over just the ones they missed. Progress is saved in each person's own browser.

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

Create the folder, e.g. `Sem2/Cloud_Computing/`, and add files. That's all: the semester tab and the subject card appear on their own.

Optionally, add a `subject.json` in the folder to set how it looks:

```json
{
  "title": "Cloud Computing",
  "short": "Cloud",
  "code": "",
  "faculty": "Prof. …",
  "order": 1,
  "sections": { "Slides": "Lecture slides", "Study": "Flashcards & quizzes" },
  "hide": ["scratch", "*.tmp"],
  "links": []
}
```

| Field | What it does |
| --- | --- |
| `title`, `short` | Full name, and the short name used on cards and in breadcrumbs. |
| `code`, `faculty` | Shown under the subject name. |
| `order` | Position on the semester page (lower comes first). |
| `sections` | Nicer titles for folders, in the order they should appear. |
| `hide` | Files or folders to keep off the site (`bin`, `*.pages`, `drafts/old.md`). |
| `links` | Buttons to outside pages: NotebookLM, Drive folders, YouTube playlists. |

To rename a semester, put `{ "title": "Semester 2" }` in a `semester.json` inside the `SemN/` folder.

## Checking your change locally (optional)

If you have Node.js installed:

```sh
node site/build.js                       # stops with a clear message if a flashcard or quiz file has a mistake
python3 -m http.server -d site/public    # then open http://localhost:8000
```
