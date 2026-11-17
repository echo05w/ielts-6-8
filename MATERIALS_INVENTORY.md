# Materials Inventory

Inspected: `C:\Users\hasan.soliyev\Downloads` (389 items), 17 Nov 2026.

## Selection criteria

- Relevant items were created between 09:17 and 09:18 on 17 Nov 2026 (the download batch), with an IELTS-related name.
- Original files were not modified. They were only read.
- Items from the same batch that are not IELTS material were excluded.

## Included (core)

| Original filename | Size | Created | Level / target | Pages | Text layer | Role in platform |
|---|---|---|---|---|---|---|
| `Mindset for IELTS Level 2.pdf` | 31.9 MB | 09:17:56 | Target Band 6.5 | 208 | Yes | **Primary**: Days 1–60 |
| `[@english_books_new] Mindset for IELTS Level 3 SB.pdf` | 33.1 MB | 09:17:57 | Target Band 7.5 | 226 | Yes | **Primary**: Days 61–180 |
| `Mindset For IELTS-Level 1.pdf` | 35.7 MB | 09:17:51 | Target Band 5.5 | 194 | Yes | Secondary: review of foundations and diagnostic |
| `MindSet for IELTS Foundation SB.pdf` | 20.5 MB | 09:17:53 | Below Band 5.5 | 138 | Yes | Reference only: basic grammar and vocabulary. Not auto-indexed. |

The series is Cambridge University Press / Mindset (Cambridge English). The Level 2 and 3 books contain Student's Book units with Reading, Writing, Listening and Speaking sections.

## Excluded (same batch, not IELTS)

These came from the same batch but are general English courses. They were not included in the IELTS curriculum. They may be useful later as grammar reference, but that needs a separate decision.

- `Solutions_3ed_*` (Elementary, Pre-Intermediate, Intermediate, Upper-Intermediate; Student's Book and Workbook), and `127_*` Solutions Pre-Intermediate files.

## Not found

- **Audio**: no MP3, WAV or other audio files appear in the Downloads batch. The Mindset Listening sections refer to numbered audio tracks (for example `02`), but the audio is not in the downloads. The platform must not invent recordings. Listening exercises will use only text that is actually in the books (questions, scripts printed in the book), and the audio player will only play files the user supplies.
- **Video**: none.
- **Answer keys as separate files**: answer keys are printed inside the books (for example, Foundation p.125 onwards, Level 2 and 3 answer sections). Scores can be checked against them.
- **IELTS official past papers or practice tests**: none in the downloads. Full mock exams must be authored and clearly labelled as supplementary.

## Extracted knowledge base (local only)

Location: `C:\Users\hasan.soliyev\ielts-6-8\knowledge\`

- `extracted\<book>.txt`: full text of each book, with `===== PAGE n =====` markers at each PDF page. Gitignored. Copyright material: never deployed.
- `toc\<book>.json`: PDF bookmarks. These books have **no** bookmarks, so the TOC is empty.
- `index\sections_raw.json`: automatic heading detection output, kept for audit.
- `index\units.json`: cleaned unit → skill → PDF page range index with citation strings. Used by the curriculum generator.
- `index.json`: page counts and near-empty page counts per book.

## Citation convention

- Citations use **PDF page indices** (1-based, as printed by the PDF reader). Printed folio numbers in the book may differ, and this has not been checked against the printed numbering.
- Example: `Mindset for IELTS Level 3, PDF pp. 11-16`.

## Extraction quality notes

- All four files have a real text layer; no OCR was needed.
- Some headings are OCR-misread (for example `UNIT OS` = Unit 5, `UNIT 41` = Unit 4, `UNIT 81` = Unit 8). These were corrected in `units.json`.
- Some layouts have running text in the same pages as exercises (for example Level 3 p.11), so automatic section boundaries are approximate. Verify page ranges before authoring lessons.
- Level 2 Unit 1 has no Listening pages found by the parser. The listening slot for these days needs a fallback (see CURRICULUM_PLAN.md).

## Copyright and distribution

These are commercial textbooks. The platform must treat them as **private reference material**:

1. The extracted text stays local and is never committed or uploaded to the public deployment.
2. Lessons in the app are original exercises and strategy notes written for this project. They cite the book and page (for example, "see Level 3, PDF pp. 17–22") so learners can open the original. They do not reproduce book passages verbatim.
3. Only the page references and structure (book, unit, skill, page range) are stored in the database.

## Gaps identified

| Gap | Impact | Plan |
|---|---|---|
| No audio for Mindset Listening | Listening can't use the book's recordings | Accept user-supplied audio uploads; keep text-based listening transcript checks where the book prints scripts |
| No official IELTS practice tests | Full mocks and full-length Reading and Listening | Author clearly labelled supplementary mocks; never claim they are official |
| No vocabulary list | Daily vocabulary needs items | Extract candidate words from the Level 2 and 3 texts; teacher review required |
| Listening missing for some units | Daily listening slot | Fall back to the nearest unit with listening pages |
| Printed folio numbers unverified | Citation accuracy | Verify on first use; citations use PDF index |
