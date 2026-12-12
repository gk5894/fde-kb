---
title: Your first API call
order: 1
level: Starter
time: About 1 hour
summary: Send your first message to Claude from code, read the reply, and see how changing the instructions changes the answer.
skills: [Colab basics, API keys, Prompts, Tokens]
notebook: notebooks/01-first-api-call.ipynb
---

## What you'll build

A few lines of Python that send text to Claude and print back a summary. By the end you'll be able to summarize anything you paste in, written for whoever you choose: a CFO, an engineer or a new hire.

## Why it matters for an FDE

Almost every customer AI project starts here: one call to a model, with instructions, on the customer's own text. Being able to show this live in a meeting, and change the instructions on the spot, is one of the fastest ways to build trust.

## Before you start

1. **A Google account**, for Colab. Colab is a free Python notebook that runs in your browser, so there's nothing to install.
2. **A Claude API key.** Sign in at [platform.claude.com](https://platform.claude.com), open **API keys** and create one. Add a few dollars of credit; this whole project costs a few cents.
3. **Put the key in Colab, not in the code.** In the notebook, click the **key icon** in the left sidebar → **Add new secret** → name it `ANTHROPIC_API_KEY`, paste the key, and switch on **Notebook access**. Never paste your key into a code cell: notebooks get shared.

## Steps

The notebook walks you through each step. Run each cell with **Shift + Enter**, in order.

1. **Setup.** Install the Claude library and connect with your key.
2. **Say hello.** Send one message and print the reply.
3. **Look under the hood.** See the tokens each call used. Tokens are roughly ¾ of a word, and they're what you pay for.
4. **Summarize an article.** Give Claude a block of text and ask for a three-bullet summary.
5. **Change the audience.** Use a *system prompt* (standing instructions) to rewrite the same summary for a CFO, then for an engineer.
6. **Your turn.** Paste in text of your own, such as a customer email or a post from the Feed, and try three different system prompts.

## Check your work

- [ ] Running the setup cell prints `Ready ✓`.
- [ ] The hello cell prints a reply from Claude.
- [ ] You can say roughly how many tokens your summary used.
- [ ] Your CFO version and engineer version are clearly different.
- [ ] You summarized one piece of your own text.

## If you get stuck

- **`AuthenticationError`**: the key is missing or wrong. Check the secret is named exactly `ANTHROPIC_API_KEY` and that Notebook access is on, then rerun the setup cell.
- **`ModuleNotFoundError: anthropic`**: run the setup cell first.
- **Anything else**: copy the full error message into Claude and ask what it means. That's exactly how engineers at the labs work.

## Go further

Ask for the summary as a table, or in another language. Then compare the cost of a long input with a short one by looking at the tokens.
