---
title: Meeting-notes cleanup tool
order: 2
level: Beginner
time: 1–2 hours
summary: Turn messy customer meeting notes into a clean summary with owners and due dates, the kind of thing you'd paste straight into a follow-up email.
skills: [Structured outputs, Pydantic, Prompt design]
notebook: notebooks/02-meeting-notes-cleanup.ipynb
---

## What you'll build

A tool that takes rough notes from a customer call and returns the same fields every time: attendees, pain points, decisions, action items (with an owner and due date), risks, and next steps. It then formats them as a follow-up email.

## Why it matters for an FDE

Free-form text from a model is hard to use in software. Getting **structured output**, the same fields every time, is what turns a demo into something you can plug into a CRM, a ticketing system or a dashboard. It's one of the most common asks on real deployments.

## New ideas in this project

- **Schema.** A description of the fields you want back and their types (text, list, date). You'll write one with a small Python library called *Pydantic*.
- **Structured outputs.** You hand Claude the schema, and the API guarantees the reply matches it, so your code never has to guess.

## Steps

1. **Setup.** The same as project 1.
2. **Read the messy notes.** The notebook includes realistic notes from a fictional discovery call. Notice what's missing or unclear in them.
3. **Describe what you want.** Write the `MeetingSummary` schema.
4. **Extract.** Call Claude with the notes and the schema, and print each field.
5. **Format the email.** Turn the structured data into a short follow-up email with plain Python.
6. **Handle missing info.** Make sure that when the notes don't name an owner, the tool says so instead of making one up.
7. **Your turn.** Paste notes from a real or practice meeting, with anything confidential removed.

## Check your work

- [ ] Every action item has an owner, or says `unassigned`.
- [ ] Nothing appears in the summary that isn't in the notes.
- [ ] The email reads like something you'd send.
- [ ] You ran it on a second set of notes without changing any code.

## Go further

Add a `sentiment` field (`positive`, `neutral` or `at risk`) and a `deal_stage` field. Then think about how a sales team would use those in their CRM.
