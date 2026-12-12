# AI Field Notes

A personal knowledge base for learning how AI gets built and deployed, and for preparing for Forward Deployed Engineer roles.

- **Feed**: what engineers at Anthropic, OpenAI and other AI companies are building and how they use AI tools. Updated twice a day from 16 sources, with a summary, takeaways and a link to the original for every post. Dwarkesh Podcast items get 10–15 takeaways.
- **Projects**: 5 hands-on mini-projects you can do at your own pace in Google Colab.
- **Practice**: a quiz for every post, plus flashcards on a spaced-repetition schedule.
- **Accounts**: saved posts, notes, project status and practice scores sync across devices with Supabase.

## Run it on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase keys, everything you save is kept in your browser.

## How the feed updates

1. `content/sources.json` lists the sources: RSS feeds, or blog pages scanned for article links.
2. `npm run ingest` finds posts from the last 30 days that aren't in `content/feed/` yet, pulls their text, and asks Claude for a summary, takeaways, tags, a quiz and flashcards. It writes one JSON file per post.
3. A GitHub Action (`.github/workflows/daily-feed.yml`) runs this twice a day (13:00 and 01:00 UTC) and commits new posts. Vercel then redeploys.

**Keeping cost low:**
- Claude is only called for posts that aren't already in `content/feed/`, so running twice a day costs about the same as once. Each new post is summarized one time.
- Regular articles use `claude-haiku-5-5`, the cheapest model, at low effort. Podcasts and deep-dive sources (like Dwarkesh) use `claude-sonnet-5-5`. Change these with `INGEST_MODEL` and `INGEST_DEEP_MODEL`.
- Text sent to Claude is capped (about 10k tokens per article, 40k per podcast).
- Each run adds at most `INGEST_MAX_NEW` posts (default 8).

Expect well under a cent per article and around 10–15 cents per long podcast episode: a few dollars a month in total. Set a monthly spend limit in the Claude Console as a hard stop.

### Free mode: a scheduled Claude Code task (current setup)

This uses your Claude plan instead of the API, so there's no API bill. A scheduled task in the Claude app runs at 8am and 8pm:

1. `npm run feed:queue` finds new posts and saves their text to `.feed-queue/`. This step doesn't call Claude.
2. Claude Code writes each summary following [scripts/feed-task.md](scripts/feed-task.md).
3. `npm run feed:save` checks each summary against the same rules as API mode and writes it to `content/feed/`.

The task only runs while your computer is awake and the Claude app is open. A run that was missed happens the next time the app opens. You can edit or pause it under **Scheduled** in the app's sidebar. The GitHub Action below is the API-billed alternative; don't run both.

Useful commands:

```bash
npm run ingest -- --dry-run                 # show what would be added, no Claude calls
npm run ingest -- --source dwarkesh --max 2 # one source only
```

## Add things

- **A new source:** add one line to `content/sources.json`. Use `"type": "rss"` with the feed URL, or `"type": "html"` with the blog page and a `linkPattern` regex for article paths. Check it with `npm run ingest -- --dry-run --source <id>`.
- **A new mini-project:** add a Markdown file to `content/projects/` (copy the frontmatter of an existing one). Put any notebook in `public/notebooks/`.
- **A post by hand:** add a JSON file to `content/feed/` that follows the `Post` type in `src/lib/types.ts`.

## Put it online

1. **GitHub:** create a repository and push this folder to it.
2. **Supabase (accounts):**
   - Create a free project.
   - Open the SQL editor and run `supabase/schema.sql`.
   - Under Authentication → URL Configuration, set the Site URL to your Vercel URL.
   - Copy the project URL and anon key from Project Settings → API.
3. **Vercel:**
   - Import the GitHub repository.
   - Add the environment variables `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_GITHUB_REPO` (for example `your-name/ai-field-notes`). The last one makes "Open in Colab" buttons appear.
   - Deploy.
4. **Daily feed:** in the GitHub repository, open Settings → Secrets and variables → Actions and add the secret `ANTHROPIC_API_KEY`. Then open the Actions tab and run "Daily feed" once by hand to check it works.

## Project layout

```
content/sources.json      feed sources
content/feed/*.json       one file per post (generated daily)
content/projects/*.md     mini-project guides
public/notebooks/*.ipynb  Colab notebooks for the projects
scripts/ingest.ts         the daily feed job
supabase/schema.sql       database table and access rules
src/app/                  pages: feed, post, projects, practice, account
src/lib/userdata.tsx      saving to Supabase or this browser
src/lib/srs.ts            flashcard scheduling
```

Summaries are written in our own words and always link to the original source.
