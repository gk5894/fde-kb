---
title: Build a small app with an AI coding tool
order: 5
level: Intermediate
time: 2–3 hours
summary: Work the way engineers at the labs say they do. Write a short spec, have an AI coding tool build a customer meeting-prep app, then test it, fix it and share it.
skills: [Specs, AI coding tools, Testing, Iteration]
---

## What you'll build

A one-page **meeting-prep app**. You type in a company name and some notes, and it lays out a prep sheet: who they are, likely pain points, questions to ask and a short agenda. You won't write the code yourself. You'll direct an AI coding tool to write it, and check its work.

## Why it matters for an FDE

Engineers at Anthropic, OpenAI and Cursor write a large share of their code this way now. Read a few posts tagged **AI coding tools** in the Feed before you start. The skill that matters isn't typing code. It's writing a clear spec, breaking work into steps, checking the output, and knowing when something is wrong. Those are the skills an FDE uses every day with customers.

## Pick a tool

Any of these works:

- **Claude (claude.ai)**: ask it to build the app as an *artifact*. It appears as a live page next to the chat. This is the easiest place to start.
- **Claude Code** or **Cursor**: if you want to work with real files on your computer.

## Steps

1. **Write a one-page spec before you open the tool.** Include who uses the app, what goes in, what comes out, what “done” looks like, and what is *out of scope*. This page is the most important part of the project.
2. **First prompt.** Paste your spec and ask for a first version. Ask it to keep the design simple.
3. **Test it like a customer would.** Try an empty input, a very long input and a company it won't know. Write down everything that's wrong.
4. **Fix things one at a time.** Send one clear change per message, for example: “When the notes field is empty, show a friendly message instead of an error.”
5. **Ask it to explain.** Have it walk you through how the code works, as if you'll need to support it.
6. **Share it.** Publish or share the artifact link, or put it online if you used Claude Code.
7. **Write a short retro.** What did the tool do well? Where did you have to step in? What would you do differently?

## Check your work

- [ ] You have a written spec, saved somewhere you can find again.
- [ ] The app handles empty and unexpected inputs without breaking.
- [ ] You made at least 3 rounds of fixes, each with one clear request.
- [ ] You can explain how the app works in plain words.
- [ ] You have a shareable link and a short retro.

## Go further

Connect it to your Project 2 tool, so the prep sheet turns into meeting notes and a follow-up email after the call. That chain is a small version of a real FDE deployment.
