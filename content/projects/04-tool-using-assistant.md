---
title: A support assistant that uses tools
order: 4
level: Intermediate
time: 2–3 hours
summary: Give Claude tools to look up customers and tickets, and watch it decide which ones to call before it answers.
skills: [Tool use, Agent loop, Error handling]
notebook: notebooks/04-tool-using-assistant.ipynb
---

## What you'll build

A support assistant that answers questions like “What's going on with Acme's account?” by **calling functions you wrote** to look up the customer and their open tickets. You'll print each step so you can see exactly what happens.

## Why it matters for an FDE

Real deployments connect models to a customer's systems: their CRM, ticketing tool, database or internal APIs. **Tool use** is how that works. The model asks to call a function, your code runs it, and you send the result back. The loop that repeats this is the core of every “agent”. MCP (Model Context Protocol), which you'll see all over the Feed, is a standard way of packaging these tools.

## New ideas in this project

- **Tool definition.** A name, a description and the inputs it takes. The description is a prompt, so write it carefully.
- **The loop.** Claude replies with a tool request → you run it → you send the result back → repeat until Claude answers.
- **Errors as results.** When a lookup fails, you tell Claude, and it adapts instead of crashing.

## Steps

1. **Setup.**
2. **Fake systems.** The notebook includes small Python dictionaries standing in for a CRM and a ticketing system.
3. **Write two tools.** `find_customer` and `list_open_tickets`.
4. **Write the loop** that runs the tools Claude asks for, printing each step.
5. **Ask questions** that need one tool, then two tools in a row.
6. **Break it.** Ask about a customer who doesn't exist. Does it guess, or say so?
7. **Add a third tool** yourself: `escalate_ticket`, which only prints what it *would* do. Think about why you'd want a person to approve this one first.

## Check your work

- [ ] The printed steps show Claude calling `find_customer` before `list_open_tickets`.
- [ ] Asking about an unknown customer gives a clear “not found”, not a made-up answer.
- [ ] Your new tool works, and Claude uses it only when it makes sense.
- [ ] You can explain the loop to a non-technical person in one minute.

## Go further

Read a few posts tagged **Tool use & MCP** and **Agents** in the Feed. Then list three tools a real support team would want, and which of them should need a person's approval.
