# GUI user flow

App shell: fixed sidebar + content area. Each list has a Grid / Rows toggle (one setting, kept in localStorage). No router: a reload returns to Practise.

## Sidebar

- **Practise** (start screen): All, Technical, Aptitude, Other (the API's groups)
- **Notes**
- **Mock tests**
- **Stats**

The sidebar holds sections and groups only; topics live in the content area, so it never scrolls with topic count.

## Main flows

```mermaid
flowchart TD
  S[Sidebar] --> P[Practise: topics] & N[Notes list] & M[Mock list] & T[Stats]
  P --> PS[Topic setup: count, difficulty] --> Q[Question] -->|choose| F[Instant feedback]
  F -->|next| Q
  F -->|last| PR[Score] -->|again| Q
  PR --> P
  P -->|read notes| NR[Note reader]
  N --> NR -->|practise this topic| PS
  M --> I[Section intro] --> MQ[Timed questions] -->|finish or time up| I
  I -->|no sections left| R[Results + mistake review] --> M
  T -->|practise topic| PS
```

## Screens

Every fetch: skeleton cards/rows while loading; on error, the API message and **Retry**.

| Screen | Purpose | Grid card / Row columns | Actions | Empty state |
|---|---|---|---|---|
| Practise | Pick a topic | Name, group, question count, accuracy % (or "not tried"), notes mark. Rows: Topic, Group, Questions, Accuracy, Notes | Open setup; open notes; filter by group (sidebar) | "No topics. Has the importer run?" |
| Topic setup (panel over the list) | Size a round | Count 10 / 20 / 50; difficulty Any / Normal / Hard | Start, Cancel | No match: "No hard questions in this topic" |
| Notes list | Find a note | Title, topic ("General" if none). Rows: Title, Topic. Grouped by topic group | Open | "No notes for this topic yet" |
| Note reader | Read | Title, HTML body (tables and code scroll sideways) | Back, Practise this topic | n/a |
| Mock list | Pick an exam | Name, sections (title, questions, minutes). Rows: Name, Sections, Questions, Minutes | Start | "No mocks" |
| Stats | Find weak topics | Topic, Group, Correct, Total, Accuracy % | Practise topic | "Nothing answered yet" + link to Practise |

### Topic sizes (devops about 100, javascript-typescript 1)
- Cards are all the same size; the count is a number, not a visual weight.
- Counts above the topic size are disabled; a topic with fewer than 10 offers "All (N)", so a 1-question topic reads "All (1)".
- Abstract is generated: show "Generated" instead of a count; difficulty hidden.
- Personality: counts 10 / 20 / 50 limited by the bank, difficulty hidden, no right/wrong, ends in the profile table. No accuracy shown.

### Practice question and score
- Shows topic, position "3 / 10", context, question, options. Choosing locks them, marks right/wrong, shows the explanation, then **Next** / **Finish**.
- Score: correct / total, **Again**, **Back to topics**.
- Each answer is posted at once. If the post fails: a banner "Answer not saved", the round continues.

### Mock run
- Section intro: number, title, question count, minutes, **Start section** (personality: "no right answers").
- Question: timer (red under 1 min), options (selection changeable), numbered jump strip showing answered/current, Prev, Next, Finish section (press twice; shows unanswered count).
- A finished section cannot be reopened. Time up moves on.
- The sidebar is hidden during a run; **Quit** asks first; reload or tab close warns. A quit mock logs nothing.

### Results and mistake review
- One block per section: score, then a list of wrong or unanswered items: number, question, your answer, correct answer; expand for context, options, explanation.
- Grid/Rows does not apply here: long text reads as a list.
- Personality: dimension, score 1-5, consistency, extremes warning.
- No mistakes: "All correct". Save failure: banner with **Retry** (the rows are still in memory); leaving loses the review.

## The API cannot supply (not changing it)
- **Past mistakes:** there is no way to read the answer log. Mistake review exists only on the results screen, until you leave it.
- **History:** no past mock scores, dates, trends, time per question or "last practised". Stats are all-time correct/total per topic, mocks and practice combined.
- **Counts by difficulty:** unknown until a request comes back empty or short.
- **Browsing questions:** only random samples (max 100), no list or search.
- **Note counts:** not in topics; derived by fetching all notes once.
- **Stats** omits never-answered topics (shown as "not tried") and personality.

## Keyboard
| Key | Practice | Mock |
|---|---|---|
| 1-5 | choose | choose |
| Space, → | next (after answering) | next |
| ← | - | previous |
| Enter | next | start section; finish section (twice) |

Cards, rows and the toggle are real buttons/links: Tab to move, Enter to open. Esc closes the setup panel. Shortcuts are off while a form control has focus; Enter on a focused button does only that button's action.

## Phone (600 px and below)
- Sidebar becomes a fixed bottom bar: Practise, Notes, Mocks, Stats. Groups become filter chips above the list.
- Grid is one column. Rows become two lines (name; then the other values), no sideways scrolling.
- Setup panel is a bottom sheet. Touch targets at least 44 px.
- Mock: sticky top bar (timer, Quit); jump strip wraps; Prev / Next / Finish pinned at the bottom.

## Tempting extras (not included)
- Search topics and notes.
- Sort columns (e.g. weakest first).
- Mistake list after a practice round (old app shows only the score).
- Saved mistake bank and score history (needs a new API).
- Resume an interrupted mock.
- Dark mode.

## Open questions
1. Hide the sidebar during a mock (proposed), or keep it with a leave warning?
2. Is mistake review only right after a mock enough, or should the API grow later?
3. Keep the Normal / Hard choice in practice? It replaces the old "harder" category.
4. "Row/record" is read as a table of rows. Did you mean a one-record-at-a-time detail view?
