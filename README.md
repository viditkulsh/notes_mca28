# MITWPU MCA '28 — Student Notes

![Repository views](https://hits.sh/github.com/viditkulsh/mitwpu-mca28.svg?label=Repository%20views&color=blue)

Unofficial, student-maintained notes for the MCA (2026–28 batch) at MIT World Peace University.

Everything here is also on the website **[fugdi.vercel.app](https://fugdi.vercel.app)**, a plain library of the class material: pick a semester, then a subject, and you get its units, notes, slides, lab programs and every file, plus search across all of it. The site is rebuilt from this repository ([site/](site/)) every time something is pushed. Want to add notes? See **[CONTRIBUTING.md](CONTRIBUTING.md)**.

These are **not** official course materials — they're personal notes, practice programs, and important questions collected by students while going through the course. Use them as a supplement to your own study, and expect the occasional mistake.

## What's inside

Each semester has its own folder (`Sem1/`, then `Sem2/` … `Sem4/` as they start), with one folder per subject inside it.

### Semester 1

| Folder | Subject | Contents |
| --- | --- | --- |
| [Sem1/ADBMS/](Sem1/ADBMS/) | Advanced DBMS | [Question bank](Sem1/ADBMS/Question_Bank.md) (unit-wise and by lecture date) with [answers](Sem1/ADBMS/Question_Bank_Ans.md), [important links](Sem1/ADBMS/Important_Links.md) and exam dates, syllabus PDFs, lecture [slides](Sem1/ADBMS/Slides/), SQL lab practicals (stored procedures, triggers, indexing) in [prac_adbms/](Sem1/ADBMS/prac_adbms/), the LCA lab-test solutions and viva questions in [lca/](Sem1/ADBMS/lca/), and theory SQL in [theo_adbms/](Sem1/ADBMS/theo_adbms/) |
| [Sem1/DCN/](Sem1/DCN/) | Data Communication & Networking | Unit-wise [question bank](Sem1/DCN/Question_Banks/Question_Bank.md) with [answers](Sem1/DCN/Question_Banks/Question_Bank_Ans.md), the end-term [question bank](Sem1/DCN/Question_Banks/End-term_Question_Bank.md) and [answer key](Sem1/DCN/Question_Banks/End-term_Answer_Key.md), the exam [syllabus](Sem1/DCN/Syllabus.md), [unit notes](Sem1/DCN/Units/), and the Module 1–2 lecture [slides](Sem1/DCN/Slides/) |
| [Sem1/JAVA/](Sem1/JAVA/) | Java | [Question bank](Sem1/JAVA/Question_Bank.md) with [answers](Sem1/JAVA/Question_Bank_Ans.md), theory [notes](Sem1/JAVA/src/theory/notes.md), the practical assignments 1–10 with programs in [lca/assignments/](Sem1/JAVA/lca/assignments/) and [viva questions](Sem1/JAVA/lca/viva_ques/viva_questions.md), and source under `src/` — `theory/` for concept demos (arrays, loops, utilities) and `practical/` for lab programs, one folder per lab |
| [Sem1/Python/](Sem1/Python/) | Python | [Question bank](Sem1/Python/Question_Bank.md) with [answers](Sem1/Python/Question_Bank_Ans.md), the mid-term [paper pattern](Sem1/Python/Paper_pattern.pdf), unit-wise lecture [slides](Sem1/Python/Slides/), and programs covering data types, strings, lists, dictionaries, conditionals, and functions |
| [Sem1/Research_Methodology/](Sem1/Research_Methodology/) | Research Methodology | [Reference links](Sem1/Research_Methodology/Important_Links.md), lecture [slides](Sem1/Research_Methodology/Slides/), and [reading material](Sem1/Research_Methodology/Reference/) on paper structure and the research gap framework |
| [Sem1/peace/](Sem1/peace/) | Scientific Studies of Mind, Matter, Spirit and Consciousness (PCE10040) | [Submission links and deadlines](Sem1/peace/dates.md) for CCA assignments, plus the CCA brief and study material PDFs |

The overall course structure (all four semesters) is in [Common/MCA 2026-28 Syllabus and structure (stamped copy).pdf](Common/MCA%202026-28%20Syllabus%20and%20structure%20(stamped%20copy).pdf). The code for the website is in [site/](site/) (see its [README](site/README.md)).

## Repository layout

```
mitwpu-mca28/
├── Common/                        # the 4-semester syllabus PDF and curriculum.json (codes, credits, units)
├── Sem1/
│   ├── semester.json              # the semester's title on the website
│   ├── ADBMS/
│   │   ├── subject.json           # course codes, section titles, files to hide
│   │   ├── Units/                 # unit-1.md, unit-2.md … notes shown on each unit's page
│   │   ├── Question_Bank.md       # important questions — unit-wise, then by lecture date
│   │   ├── Question_Bank_Ans.md   # structured answers to the question bank
│   │   ├── Important_Links.md     # shared sheets, drive folders and exam dates
│   │   ├── Slides/                # lecture slides
│   │   ├── lca/                   # LCA lab-test solutions, questions.json, viva questions
│   │   ├── prac_adbms/            # SQL labs (q1–q10.sql, trigger.sql) + local Supabase setup
│   │   └── theo_adbms/            # SQL written during theory lectures
│   ├── DCN/
│   │   ├── Question_Banks/        # unit-wise and end-term question banks with answers
│   │   ├── Syllabus.md            # exam syllabus
│   │   ├── Units/                 # unit notes (unit-2.md: worked numericals)
│   │   └── Slides/                # Module 1–2 lecture slides
│   ├── JAVA/
│   │   ├── Question_Bank.md       # Unit 1 question bank (theory, MCQs, practicals)
│   │   ├── Question_Bank_Ans.md   # structured answers to the question bank
│   │   ├── lca/                   # practical assignments 1–10 (A01–A10.md) and viva questions
│   │   └── src/
│   │       ├── theory/            # concept demos and notes.md
│   │       └── practical/         # lab1/–lab3/ (one q<n>.java per question)
│   ├── Python/
│   │   ├── Question_Bank.md       # important questions with CO and Bloom's level
│   │   ├── Question_Bank_Ans.md   # structured answers to the question bank
│   │   ├── Slides/                # lecture slides, one folder per unit
│   │   ├── basics/                # data types, strings, tuples, dictionaries
│   │   ├── func_prgm/             # function exercises (questions.txt + q1–q19.py)
│   │   └── lec/                   # questions solved in class, by date
│   ├── Research_Methodology/
│   │   ├── Important_Links.md     # reference links
│   │   ├── Slides/                # lecture slides
│   │   └── Reference/             # books, a sample review paper, research gap workbook
│   └── peace/                     # CCA submission dates, brief and study material
├── Sem2/ … Sem4/                  # added when each semester starts
├── site/                          # fugdi.vercel.app: build.js, notes.js + public/ (HTML, CSS, JS)
├── CONTRIBUTING.md                # how to add notes
└── vercel.json                    # Vercel build settings for the website
```

Compiled Java output (`Sem1/JAVA/bin/`) and the local Supabase state (`Sem1/ADBMS/prac_adbms/supabase/`) are gitignored — you generate those locally.

## Running the code

- **Java** — compile and run from the `Sem1/JAVA/` folder. Classes are packaged by their folder path, so use the fully qualified name. `-sourcepath src` lets `javac` find classes from other packages (for example `ArrayDemo` uses `theory.util.Stats`):
  ```bash
  javac -d bin -sourcepath src src/theory/arrays/Array.java
  java -cp bin theory.arrays.Array

  javac -d bin -sourcepath src src/practical/lab3/q1.java
  java -cp bin practical.lab3.q1
  ```
- **Python** — each file is standalone: `python3 Sem1/Python/basics/Strings.py`
- **SQL** — start the local Supabase/PostgreSQL stack and run a file against it, as described in `Sem1/ADBMS/prac_adbms/prac_notes.md` (kept locally, not in the repo):
  ```bash
  cd Sem1/ADBMS/prac_adbms && supabase start
  psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -f q1.sql
  ```

## Contributing

Everyone is welcome to contribute — professors' notes and slides, solved practicals, question banks, NotebookLM study guides, or anything else that would help the batch. Whatever you add shows up on the website on its own.

**[CONTRIBUTING.md](CONTRIBUTING.md)** explains where to put files and how to send them as a pull request.

## Stay connected

If you found this useful, feel free to follow:

- GitHub: [@viditkulsh](https://github.com/viditkulsh)
- LinkedIn: [Vidit Kulshrestha](https://www.linkedin.com/in/vidit-kulshrestha)

---

Maintained by students, for students. Not affiliated with or endorsed by MIT-WPU.
