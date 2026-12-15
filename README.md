<div align="center">

# Fieldbook

**Reviewed skills for coding agents.**

Find a skill for your coding agent or work through a checklist for your next release.

[Browse the directory](https://fieldbook.tech/skills/) · [Explore kits](https://fieldbook.tech/kits/) · [For agents](https://fieldbook.tech/agents/) · [How review works](https://fieldbook.tech/review/)

</div>

---

Agent skills give your coding agent a repeatable way to work. Finding one means figuring out what it does, whether it fits your stack, and what it will ask your agent to touch.

[Fieldbook](https://fieldbook.tech) brings those details together. Start with your task, narrow by your stack and access preferences, then read the source notes before installing. Fieldbook originals by [Aarav Kashyap](https://github.com/AaravKashyap12) sit alongside community skills and official vendor sources. Every listing keeps its own author, repository and licence.

## Find a skill, then get back to work

- **Search by the job.** Plan a feature, write tests, fix a bug, secure an app or ship a release.
- **Match your task and stack.** Best match is the default when searching or selecting tasks or stacks. It prioritizes matching names, stack fit and focused task coverage before install counts. General-purpose skills remain available across stacks; you can still choose an explicit popularity sort.
- **See what it touches.** Access labels describe instructions involving edits, commands, git, network access, browsers, MCP or subagents.
- **Read before installing.** Each page includes a summary, review notes, source link, licence and install command.
- **Start with a kit.** Work through prelaunch, SaaS, browser QA, performance, incident triage or Postgres checks. Progress stays in your browser, and Copy checklist includes your completed steps. You can install the skills individually.
- **Browse from the home page.** The notebook opens with picks for testing, debugging, design and code review. Its tabs show skills by stage. Find the most-installed skills in the directory.
- **Let your agent look things up.** A local, read-only MCP server and plain `llms.txt` and JSON files describe the catalog for coding agents.
- **Follow what changes.** Daily snapshots track recorded installs and repository stars. Follow the [RSS feed](https://fieldbook.tech/feed.xml) for additions.

```mermaid
flowchart LR
    Task["Your task"] --> Finder["Find by task, stack and access"]
    Finder --> Review["Read the notes and source"]
    Review --> Skill["Install a skill"]
    Review --> Kit["Choose a kit"]
    Skill --> Agent["Use it with your coding agent"]
    Kit --> Agent
```

## Install a listed skill

Open a [skill page](https://fieldbook.tech/skills/) and copy the install prompt under **Ask your agent**. For a terminal install, use the Skills CLI command in the **Terminal** tab:

```sh
npx skills add owner/repository --skill skill-name
```

Replace the placeholders with the values from the listing. The CLI asks which supported agents to install for, including Claude Code and Codex. Add `-g` if you want a global installation. Kit pages collect the individual commands in one place.

Fieldbook is the directory; you install each skill from its author's repository. When a source revision is recorded, commands target that full repository commit and source links open the scanned `SKILL.md` at the same commit. Older reviews without a commit remain labelled as unpinned. `skills@latest` selects the installer, not a skill version. The automated scan covers only `SKILL.md`, not referenced files or runtime behavior. Human-reading dates and evaluation links remain separate evidence. Pins can change after a successful daily scan, so save the full command to reproduce an installation.

## For agents

Fieldbook publishes plain files for coding agents and ships a small MCP server you run yourself. Setup, tools and limits are on [fieldbook.tech/agents](https://fieldbook.tech/agents/).

| File | Contents |
| --- | --- |
| [`/llms.txt`](https://fieldbook.tech/llms.txt) | A short index of the site with its limitations stated up front. |
| [`/llms-full.txt`](https://fieldbook.tech/llms-full.txt) | Every available listing in Markdown, grouped by stage. Paused listings are named without install commands. |
| [`/index.json`](https://fieldbook.tech/index.json) | The full catalog. Existing fields are unchanged; `categorySlug` was added. `install` is `null` for paused listings. |
| [`/agents.json`](https://fieldbook.tech/agents.json) | A Fieldbook-specific description of these files and the local MCP server. It is not a standard discovery format. |

**Fieldbook does not host an MCP endpoint.** `scripts/mcp.mjs` is a dependency-free stdio server that reads `dist/index.json` from your build, located relative to the script rather than the working directory. Build first, then point your client at the absolute path:

```sh
npm run build
claude mcp add fieldbook -- node /absolute/path/to/fieldbook/scripts/mcp.mjs
```

For Codex, add `[mcp_servers.fieldbook]` with `command = "node"` and `args = ["/absolute/path/to/fieldbook/scripts/mcp.mjs"]` to `~/.codex/config.toml`. Start the server with `node`, not `npm run`, because npm prints to stdout.

- **Tools:** `search_skills` (words, task, stack, stage, `limit` up to 25, `includePaused`) and `get_skill` (by `owner/repo/skill` id). Both are annotated read-only. One resource, `fieldbook://catalog`, returns the catalog JSON.
- **Protocol:** the `initialize` handshake for 2025-11-25 and 2025-06-18, and stateless 2026-07-28 requests with per-request `_meta` and `server/discover`. stdio only; no HTTP transport, prompts, subscriptions, tasks or pagination.
- **Boundaries:** it never installs a skill, runs a command, writes a file, opens another path or uses the network. Paused listings always return `install: null`. Results are only as fresh as your last build, and a review is still not a security audit or a guarantee.

## What “reviewed” means

| Signal | What it tells you |
| --- | --- |
| Source and licence | The listing identifies the upstream repository, author and licence. Community sources must meet the [admission policy](REVIEWING.md). |
| Automated checks | The published `SKILL.md` is checked for frontmatter problems and scanner matches. These checks do not execute the skill. |
| Review notes and access labels | The listing describes its scope, dependencies and the actions its instructions request. |
| Read in full | A separate mark records a human reading the instructions and referenced files end to end. Automated checks do not earn this mark. |
| Daily snapshots | Install counts come from skills.sh; stars and repository activity come from GitHub. Unavailable counts remain unknown. |

A review is **not a security audit or a guarantee**. Not every skill has runtime testing, and upstream instructions can change after review. Read what you install and check its requirements against your project.

Missing or invalid reviews and uncleared scanner findings pause a listing and remove its install controls. Cleared findings are bound to an exact source hash. A temporary network or server failure can retain the last good review for the same source, visibly labelled as retained; successfully fetched changes and new findings must receive their own result. If more than 10% of fetches fail, the daily job fails before committing an update.

## How skills are selected

Fieldbook finds skills in public repositories and reviews them before listing them.

Community listings need an established source: an official vendor or organisation repository, at least 100 GitHub stars, or at least 1,000 skills.sh installs. The repository must also be at least 60 days old. Fieldbook originals are exempt from this source threshold. Meeting the threshold does not replace review.

See [REVIEWING.md](REVIEWING.md) for the full process, listing fields and review requirements. Report vulnerabilities through [private vulnerability reporting](https://github.com/AaravKashyap12/fieldbook/security/advisories/new).

## Run locally

The site is static HTML, CSS and JavaScript, built with Node.js. There are no package dependencies to install. Use Node.js 20 or later; CI uses Node.js 22.

```sh
git clone https://github.com/AaravKashyap12/fieldbook.git
cd fieldbook
npm run build
npm run check
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). Generated files go into `dist/`, which stays out of git.

| Command | Purpose |
| --- | --- |
| `npm run build` | Generate the site, feed, search index, `llms.txt`, `llms-full.txt`, `agents.json`, sitemap and security contact file. |
| `npm run check` | Run security assertions, validate content and generated pages, and exercise the MCP server as a child process. |
| `npm start` | Serve the built site locally. |
| `npm run sync` | Fetch today's install counts and repository statistics. |
| `npm run sync:traffic` | Refresh the public opt-in visitor total when GA4 reporting access is configured. |
| `npm run review` | Refresh automated checks for listed skills. |
| `npm run discover` | Find unlisted skill folders in selected upstream repositories. |
| `npm run daily` | Run sync, review, build and check in order. |

## Inside the repository

| Path | Purpose |
| --- | --- |
| `content/skills.json`, `content/skillmd/` | Fieldbook originals and their saved instructions. |
| `content/directory.json` | Community listings, summaries, access labels and source notes. |
| `content/taxonomy.json`, `content/categories.json` | Task and stack filters, and stages of engineering work. |
| `content/kits.json`, `content/authors.json`, `content/agents.json` | Kits, maintainer attribution and the home page's agent marks. |
| `content/review.json`, `content/stats/` | Automated review results and dated statistics. |
| `scripts/build.mjs`, `scripts/lib/` | Page generation, shared components and data handling. |
| `scripts/sync-stats.mjs`, `scripts/review.mjs`, `scripts/check.mjs` | Data refresh, review and validation. |
| `scripts/mcp.mjs`, `scripts/lib/mcp-core.mjs` | The read-only stdio MCP server; `scripts/mcp-check.mjs` tests it over real stdio. |
| `scripts/lib/browse.mjs`, `scripts/lib/agents.mjs` | The home directory preview, the `/agents/` page and the agent discovery files; `scripts/agents-check.mjs` validates them. |
| `assets/` | Styles, progressive interactions, optional interface sounds, fonts and social preview. |
| `.github/` | Issue settings and workflows. |

[SEO.md](SEO.md) documents search metadata, social previews and indexing maintenance. [DESIGN.md](DESIGN.md) documents the design system. [SECURITY-VERIFICATION.md](SECURITY-VERIFICATION.md) records security checks and remaining work.

## Publishing and daily updates

[fieldbook.tech](https://fieldbook.tech) runs on Vercel through the repository's native Git integration. Pushes to `main`, including daily data commits, trigger deployment. Cloudflare manages DNS, with the Vercel records set to DNS only.

Vercel serves the static site and applies its automatic DDoS mitigation. DNS-only records let Vercel see incoming traffic directly. Check the project's Firewall tab for attack alerts and Usage for the Hobby plan's CDN requests and transfer allowance. Attack Mode is available during an incident and challenges legitimate visitors and agents too. [Vercel DDoS mitigation](https://vercel.com/docs/vercel-firewall/ddos-mitigation)

`vercel.json` defines the build command, `dist/` output, redirects and security headers. The build checks for configuration drift. For an intentional hosting change, run `npm run build -- --update-vercel`, inspect the generated configuration, run `npm run check` and commit it.

The daily GitHub Action runs on `main`, spaces skills.sh requests and backs off on rate limits, then commits statistics, review results and generated Vercel configuration after the checks pass. Install growth appears when comparable snapshots exist. Separating CI read/write jobs and adding dependency-update automation remain deferred; see the security record for details.

The footer displays the latest Google Analytics total for visitors who opted in on `fieldbook.tech`. To enable its daily refresh, turn on the Analytics Data API for a Google Cloud project and grant a service account Viewer access to Fieldbook's GA4 property. Set the repository variable `FIELDBOOK_GA4_PROPERTY_ID` to the numeric property ID. Store the service account JSON in the Actions secret `FIELDBOOK_GA4_SERVICE_ACCOUNT`. The workflow requests the read-only scope and commits just the visitor total and reporting dates to `content/traffic.json`. The footer shows the last successful report through its cutoff date. A successful report is needed before the visitor number appears. [Google Analytics setup](https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart)

The weekly **Discover skill candidates** action checks the repositories and skill folders in [content/discovery-sources.json](content/discovery-sources.json). Its run summary links to unlisted skills at exact upstream commits. Maintainers can also run it on demand. Use [the review checklist](REVIEWING.md) before adding a candidate to the public catalog.

## Attribution

Listed skills retain their upstream licences. Font licences are included for [Geist and Geist Mono](assets/fonts/OFL.txt) and [Instrument Serif](assets/fonts/InstrumentSerif-OFL.txt). Agent marks are sourced from Simple Icons (CC0).
