---
title: Ask-your-docs bot
order: 3
level: Beginner
time: 2–3 hours
summary: Build a bot that answers questions from a company's documents, shows which document each answer came from, and admits when the answer isn't there.
skills: [RAG, Citations, Chunking, Retrieval]
notebook: notebooks/03-ask-your-docs.ipynb
---

## What you'll build

A question-answering bot over a small set of company documents: a refund policy, a support SLA and an onboarding guide. Every answer cites its source, and the bot says “I don't know” when the documents don't cover the question.

## Why it matters for an FDE

“Can it answer questions from *our* documents?” is probably the most common first request from enterprise customers. The pattern is called **RAG** (retrieval-augmented generation): find the relevant pieces of the documents, then have the model answer from only those pieces. Knowing its failure modes, such as wrong chunks, missing citations and confident made-up answers, is what separates an FDE from a demo builder.

## New ideas in this project

- **Citations.** Claude can point at the exact sentences it used, so people can check the answer.
- **Chunking.** Splitting long documents into small pieces.
- **Retrieval.** Picking the few pieces most relevant to a question, so you don't send everything every time.

## Steps

1. **Setup.**
2. **Meet the documents.** Three short policy documents for a fictional company.
3. **Version 1: send everything.** With only a few documents, you can include them all. Turn on citations and print each answer with its sources.
4. **Test the edges.** Ask something the documents don't cover. Does the bot say so?
5. **Version 2: retrieval.** Split the documents into chunks, score each chunk against the question with simple keyword matching, and send only the top 3.
6. **Compare.** Ask the same five questions to both versions. Which is more accurate, and which is cheaper?
7. **Your turn.** Replace the sample documents with public documents from a company you'd like to work for, such as their docs or FAQ.

## Check your work

- [ ] Each answer lists at least one source document.
- [ ] The “not covered” question gets an honest “I don't know”.
- [ ] Version 2 uses fewer input tokens than version 1.
- [ ] You can explain in two sentences when you'd use version 1 rather than version 2.

## Go further

Keyword matching misses synonyms: “refund” won't match a chunk that says “money back”. Look up *embeddings* (search by meaning) and *hybrid search*. You'll find posts about both in the Feed under **RAG & retrieval**.
