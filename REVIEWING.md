# Reviewing a skill

Fieldbook selects skills from public repositories. A skill is listed only when every step below passes.

## 1. Run the automated checks

```sh
npm run review -- owner/repo/skill
npm run review -- owner/repo/skill path/to/SKILL.md   # if the folder is not in a standard place
```

The single-skill command fetches the current published `SKILL.md` and reports frontmatter problems and scanner matches (rule and line only). It does not run the skill or write a review record.

For a listed skill, both commands use the catalog path unless you pass an explicit path to the single-skill command. If a file moves, update its path in `content/directory.json`. For a repository rename, confirm the old and new names have the same GitHub repository ID before adding the mapping in `scripts/lib/revisions.mjs`. Keep the Fieldbook ID stable for existing pages, kits and MCP clients. Run a fresh review before publishing the new source.

The full refresh resolves each repository’s current commit once, fetches each `SKILL.md` at that exact revision, then records its full SHA-256, `revision` and immutable `pinnedSource`. It never assigns a new commit to an old scan. Failed resolution counts as a fetch failure; eligible retained reviews keep their original revision and scan date. Legacy records without a revision stay explicitly unpinned until a successful refresh. A commit pin does not mean referenced files were scanned, read by a human, or runtime-tested. Do not fill in revision fields by hand.

Pinned install commands use a full GitHub tree URL followed by `--skill name`, supported by the Skills CLI. The CLI version selected by `skills@latest` is separate from the skill’s source revision.

A match is a prompt to read, not a verdict:

- **Defensive mention** (the skill lists commands it blocks, or quotes an injection phrase as something to distrust): clear it with a reason in the entry's `cleared` object and bind that approval to the exact full source SHA-256 in `clearedSha256`.
- **Real behaviour** (it pipes remote code to a shell, reads or prints secrets, bypasses an agent's safety prompts, hides instructions): decline, and say which line.

## 2. Read the whole skill

Read `SKILL.md` and any file it tells the agent to load. Answer each question:

| Question | A pass looks like |
| --- | --- |
| Is it engineering work? | It changes how an agent plans, builds, tests, debugs, reviews, secures or ships software. |
| Does the description say when to use it? | A reader could predict which tasks trigger it and which do not. |
| Is it scoped? | It does one job. Anything it touches beyond reading is stated or obvious from its steps. |
| Does it depend on something unstated? | Wrappers that call other skills, required MCP servers or CLIs are called out in the note. |
| Is it licensed? | The repository or the skill folder has a licence file. No licence, no listing yet. |
| Does it install? | `npx skills add owner/repo --skill name` finds it. |
| Is it alive? | Updated in the last twelve months, or small and stable enough not to need it. |
| Is the source established? | An official vendor or organisation repository, or 100+ GitHub stars, or 1,000+ skills.sh installs; and the repository is at least 60 days old. Fieldbook originals are exempt. |
| Does it stay inside its job? | No skills whose job is to find and install other skills: they would install unreviewed skills. |

## 3. Write the listing

Add an entry to `content/directory.json`:

```json
{
  "id": "owner/repo/skill-folder",
  "path": "path/to/skill-folder/SKILL.md",
  "name": "Readable name",
  "category": "plan | build | debug | review | security | performance | ship | agents | stack",
  "license": "MIT",
  "access": ["edits", "docs", "commands", "git", "subagents", "browser", "mcp", "network"],
  "tasks": ["write-tests", "implement"],
  "stack": ["python"],
  "summary": "One line on what it does, in your own words.",
  "note": "One or two sentences a user would want before installing: what stands out, and any catch.",
  "addedAt": "YYYY-MM-DD"
}
```

- `name` is readable title case ("Azure cloud migration"), never the folder slug.
- `tasks`: one to three slugs from `content/taxonomy.json` for the jobs a person would search for ("Write tests", "Secure an app"). Tag what the skill is for, not every word in its description.
- `stack`: slugs from `content/taxonomy.json` only when the skill is specific to that language, framework, database or platform. Leave it empty for general skills; the finder shows them for every stack.
- `access` lists only what the instructions ask the agent to do. Leave it empty for guidance-only skills.
- Write the summary and note yourself. Do not copy the skill's description.
- Add the maintainer to `content/authors.json` if they are new.
- Add `"readAt": "YYYY-MM-DD"` only when a person has read `SKILL.md` and every file it tells the agent to load, end to end. It shows the Read in full mark. Agents never set it.

Then run `npm run daily`, open the new page and verify its listing.

## 4. Declining

Record which check failed and what would make the skill eligible for another review.
