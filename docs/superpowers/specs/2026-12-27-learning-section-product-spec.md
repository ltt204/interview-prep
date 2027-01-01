# Learning section: product spec (draft)

## Problem
Chatting with an AI teaches well, but without practice it fades within days.

## Goal
Learn a topic by chatting, keep a sourced note, and remember it through short quizzes.

## Flow
1. Pick a topic (e.g. Math) and ask about something (e.g. statistics).
2. If there is history, choose **Review** or **Keep learning**. Otherwise the tutor asks what to start with.
3. Chat. The tutor searches the web when it needs sources and checks understanding along the way.
4. **Make note:** summary, key points and source links.
5. **Make questions:** drafts from the note; you edit, approve or reject each.
6. **Review:** short sessions of due questions.

## Requirements
| Area | Requirement |
|---|---|
| Chat | Saved per topic; resumable |
| Note | Editable; each claim links to a source or is marked "unsourced" |
| Own words | Optional "my understanding" box; the model points out mistakes |
| Questions | Multiple choice with explanation and source; saved only after approval |
| Recall | Options hidden until you choose to reveal them |
| Schedule | Missed questions return sooner, correct ones later |
| Progress | Per topic: what was covered, what is due, weak spots |
| Models | One config file: strong model for teaching and questions, cheap for titles and tagging |

## Safety and cost
- A password is required before any paid model call, because the app is reachable through ngrok.
- A monthly spending limit; the app stops calling the model when it is reached.
- Fetched pages are treated as material, never as instructions, and cleaned before display.
- API keys stay on the server.

## Releases
Starts after the migration and the new screens. Each release is usable alone.
1. Password, spending limit, topic chat with history.
2. Web search and sourced notes.
3. Question drafts, approval, review schedule.
4. "Review or keep learning" and progress.

## Not in version 1
Typed-answer grading, formula rendering, file uploads, multiple users, autoniomous research runs, Notion sync.

## Success
After one week you can review a topic in under 5 minutes, and you answer more of it correctly than on the first try.

## Open
| Question | Assumed for now |
|---|---|
| Own words: in the app, or stay in Notion? | Optional box in the app |
| Which model provider? | Decide before release 1 |
| Monthly budget? | You set it before release 1 |
