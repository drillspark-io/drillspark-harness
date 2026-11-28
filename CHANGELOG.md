# Changelog

The version is the `version` field in `.claude-plugin/plugin.json`; the marketplace entry
carries no version of its own.

## Unreleased

- Verify diagram saves in both Claude Code and Codex by reading back every changed diagram and comparing it to the normalized draft. Document how to preserve metadata on full replacement and how to model rule checks, independent reviews, and human approval using existing diagram formats.
- Input/output contracts, Single Agent Loop 4-criteria gate, strict flow lint, and deterministic skill evals:
  - Require both **inputs** and **outputs** per step in `reference/設計.md.template`, `reference/workflow-contract.md`, `reference/harness-design-criteria.md`, `agents/harness-design-reviewer.md`, `agents/harness-evaluator.md`, and `skills/harness-implement/*`, and upgrade step-boundary verification from `test -s` to structural checks (headings, columns, JSON keys) at step entry and exit.
  - Add `--check-io` to `scripts/process-coverage.js` to mechanically verify that every step in `root` defines inputs/outputs and that any `shape: doc` document node connected in `root` also exists in its child drilldown diagram (`IO_MISMATCH`).
  - Add the 4 Single Agent Loop subagent necessity criteria (independent verification, parallel execution, noisy intermediate context isolation, strict tool/permission restriction) to `harness-implement`, `MAPPING.md`, `FRONTIER.md`, and `harness-design-criteria.md`; prioritize deterministic scripts/hooks (`system` lane) ahead of LLM evaluators (`agent` lane); and let `process-improve` read `agents/process-expert.md` directly in the main loop when external WebSearch isolation is not needed.
  - Add `--strict-flow` to `scripts/diagram-lint.js` (`LOOP_NO_LIMIT` and `UNJOINED_BRANCH`) and add `scripts/skill-eval.js` + `evals/skills-eval.json` to deterministically audit all 7 skills and 5 agents.
- New skill `animal-office-view`: turns a DrillSpark project into a single self-contained 3D page
  (three.js 0.160 and the animal models embedded, no network). Each lane becomes a department with one
  animal (the same lane name keeps the same animal on every floor), tasks become desks, decisions
  signposts, sub-processes elevators to the floor below, and `%% duration` sets how long each animal
  works. Playback walks the paper along the flow, asks at each decision (or picks the first non-loop
  edge in auto mode), and totals the minutes. Built by `scripts/animal-office-build.js`, checked by
  `scripts/animal-office-lint.js`; `harness-view-guard` now also blocks hand-writing `*.office.html`.
  The 14 animal models are released under CC0 (see `NOTICE`). Sub-processes are stairs in the floor:
  the animal walks down and vanishes, a curtain names the floor below, and it comes down the arrival
  stairs there. A task whose label names another lane as its counterpart (`ユーザーと話す`, `YCに応募`)
  brings that lane's animal to the desk, or a guest if the lane is not on this floor.
- `plugin.json`: add `icon` (the DrillSpark mark at 512×512, in the assets folder) for the Claude
  directory listing, which warned "No icon". `tests/run.sh` now allows exactly one validator
  warning — `Unknown field 'icon'` — and still fails on any other warning.
- README (en/ja): state what the hooks read, write and send — one local file
  (`~/.drillspark-harness/created-projects.json`), no network requests — and count the
  `PostToolUse` hook alongside the three `PreToolUse` guards. Prepared for the Claude directory
  submission, whose security scan looks for behaviour a plugin doesn't disclose.

## 0.5.0 — Codex preview

- `process-write-guard`: remember every project id returned by `create_project` (new `PostToolUse`
  hook on `mcp__.*__create_project`) and let those diagrams be updated without any record in the
  repository. A diagram you just made is yours, so you can iterate on it before deciding it deserves
  a design note. The record lives in `~/.drillspark-harness/created-projects.json` (override with
  `DRILLSPARK_HARNESS_CREATED_STORE`), keeps the newest 200 ids, and therefore survives across
  sessions, days and repositories — unlike session state. The Codex distribution ships the same
  script but has no `PostToolUse` wiring, so it keeps the stricter behaviour.
- `process-write-guard`: accept a DrillSpark project whose URL is recorded in **any** Markdown file
  under the repository, not only `業務改善/業務一覧.md` or `docs/harness/`. A repository that has
  `docs/harness/` for one unrelated harness used to govern every diagram in it, so diagrams made for
  planning or thinking could be created but never updated, and the workaround was to recreate them —
  which scatters duplicates. The guard still denies a project id that is written nowhere in the
  repository, so the "do not overwrite someone else's diagram" protection is unchanged.
- Add a separately installable Codex distribution under `plugins/drillspark-harness-codex`,
  generated from shared criteria/scripts and explicit Codex skill/runtime definitions.
- Add all six Codex skill entrypoints and independent reviewer instructions, native configuration
  mapping, preview-only hook merging, and a repository marketplace.
- Validate Codex `apply_patch` candidates with the existing three guards; reject protected
  deletions/moves and ambiguous candidates before mutation.
- Add Windows/Linux CI checks for generated package consistency, portable links, hook behavior
  and preserving existing hook configuration. Keep the existing Claude regression suite.
- Document live installation/MCP/approval/restart checks separately from automated validation.
- Bundle the DrillSpark MCP endpoint and guide users through OAuth connection before offering API-key setup.
- Add a private ChatGPT Sites inventory form template with automatic saving, monthly time calculation,
  completion checks, and instructions for reading saved inputs back into the workflow.
- Require document nodes for paperwork inputs and outputs, separately connected to the relevant tasks.

## 0.4.0

### Added

- `skills/process-improve/assets/棚卸しシート.html` — an inventory sheet for stage 1 of
  `process-improve`. Where the `Artifact` tool is available, the skill publishes this page with the
  `db` capability, the user fills one row per task in the browser (auto-saved; empty cells and a
  「未確認」 without a name are shown in red before anything reaches the lint), and the skill reads
  the rows back with `read_db` and writes `業務改善/業務一覧.md` through the existing hook. Stage 2
  marks the chosen rows with `write_db` (`selected: true`), which reveals the four detail fields on
  the page. Without `Artifact` (or in `claude -p`, where the user cannot open a page) the skill
  interviews in chat as before. The page uses the smallest `db` surface (`collection`, `doc`, `set`,
  `delete`, `onSnapshot`) against the runtime current at release; the artifact is
  organization-internal and cannot be shared publicly.
- `tests/run.sh` — six checks on the sheet (fragment, `claude.use("db")`, 測り方 options identical
  to `process-table-lint`, frequency units, Google Fonts as the only external resource, no
  private information). The shipped-file check now covers 37 files.
- `scripts/process-coverage.js` — counts, from a `get_project` response, which first-level
  stages have a second-level (task) diagram. In a real run the model drew one of seven stages and
  moved on to the success criterion; stage 3-2 of `process-improve` now loops over every stage
  and must get exit 0 from this script before stage 4. Two checks in `tests/run.sh`.
- Stage 4-3 no longer asks the user to pick from a list of proposals. It draws the **proposed flow
  as a new DrillSpark project** (`<部門> / <業務>（改善後）`: the ECRS proposals applied to the
  approved as-is diagram — a complete copy, first and second level for every stage, with the
  proposals applied where they land; AI-delegated stages and tasks in an "AI" lane; coverage
  checked with `process-coverage.js` like the as-is diagram), prints the change list and both
  links in the CLI so the user compares as-is and to-be, and revises the to-be diagram on
  objections. The as-is diagram is left untouched; both URLs go in 図の在りか (`現状 ／ 改善後: URL`).
  The hand-over prints the success criterion, both links with the adopted changes, the
  request-sheet summary and any holds in the CLI instead of pointing at files. The criteria file's
  "one diagram, not two" line now reads: grow one as-is diagram, then compare it with a separate
  to-be project.
- `harness-implement` starts from `業務改善/AI化依頼書.md` when it exists: purpose, success
  criterion, exclusions and the candidate processes (one per business in the request sheet — its
  rows are that process's stages, with their H-level and approvals) come from the process-improve
  outputs and are not asked again; the to-be diagram is the draft for the process diagram. `process-improve` ends by handing over
  the exact line to paste into a new session. The purpose stage asks only what fills its four
  fields; judgment criteria, procedures, tools and data shapes belong to later stages and are
  never offered as a "decide it now" option. Before the purpose questions, a one-round
  read-through sorts the request sheet's open points into "ask at that stage's diagram", "ask a
  human at run time" or "outside this harness"; the three-round limit applies per stop, not to
  the whole run.
- **Diagrams are shown with `show_project`, once per confirmation.** In Claude Desktop the DrillSpark
  connector renders one diagram widget per tool result; with one `update_diagram` per stage, a run
  filled the conversation with 15–20 widgets of the same project. DrillSpark now returns text only
  from `update_diagram` and shows a widget only from `create_project` and the new `show_project`
  (`project_id`, optional `diagram_key` to open a tab). `process-improve` stage 3-2 calls it once per
  stage with that stage's key, `harness-implement` once before each approval gate,
  `harness-improve` once before the two-level discussion; never after a save, a lint fix or a
  read-back. The to-be project in stage 4-3 is created in one `create_project` call with
  `sub_diagrams` (every diagram linted first) instead of one `update_diagram` per stage. The three
  writing skills list `show_project` under both server prefixes; `tests/run.sh` checks that every
  skill whose text calls it also allows it.
- **`update_diagram` guard covers harness projects, and its message says where each skill records
  its own.** In a full run, `harness-implement` created the process diagram as a new project, the
  guard stopped the first `update_diagram` ("not in 業務一覧.md"), and the model followed the
  message literally: it wrote the harness project's URL into the inventory's 図の在りか column as
  `改善後:` — the slot that means "this business's to-be diagram". The guard now also accepts any
  project id found in a `.md` under `docs/harness/` (`処理/<名>/図.md`, `改善/<日付>.md`), enforces
  whenever either `業務改善/業務一覧.md` or `docs/harness/` exists, and its message lists the three
  places by skill. `harness-implement` writes 図.md with the URL right after `create_project`;
  `harness-improve` writes 改善/<日付>.md the same way.
- **Script writes into `業務改善/` are stopped.** The same edit above was made with a
  `python - <<'PY'` heredoc, which the Bash guard did not see, so the table lint never ran.
  `process-write-guard` now stops python / perl / ruby / php, `node -e`, and PowerShell
  `Set-Content` / `Out-File` / `Add-Content` commands that name a path under `業務改善/`
  (`node <file>` — the way the lints are run — passes). Five guard checks.
- `scripts/harness-freeze-guard.js` — a third PreToolUse guard. A `docs/harness/**/合格条件.md`
  that contains 「凍結」 is frozen: a Write / Edit that changes or removes a numbered table row
  (成果物・合格条件・介入点) is refused, adding rows requires raising 「第N版」, dropping the word
  is refused, and Bash redirects / `sed -i` into the file are refused. Changing a condition means
  keeping the old row and adding a superseding one. In the same run the evaluator's report led to
  an ad-hoc second version of the frozen file, which the skill text alone could not prevent.
  Twelve guard checks plus the bad-input set; the hook wiring check counts seven commands.
- `harness-evaluator` no longer probes hook registration with its own Bash. Its live check had
  been `echo "npx wrangler pages deploy …"` — a string, not a command, which no guard matches —
  and the pass-through was reported as a P0 "hook not registered". Registration is judged from
  `settings.json` and whether the session was restarted; if either cannot be confirmed it is
  written as unverified, not as a failure.
- `harness-implement` says real files are written with `Write`: a Bash heredoc collapses `\` and
  broke a hook script's regular expressions in the run.
- Screenshots in the README (`docs/images/`): the plugin's own workflow diagram in DrillSpark (first
  level and one drill-down), the inventory sheet with three sample rows, and the visualization page.
  That page, `docs/harness/process-improve/可視化/業務を改善する-2026-09-05.html`, is a real
  `harness-visualize` output for the plugin's own process (84 nodes mapped from `実装.md`; all
  statuses "design only" because there is no evaluation report), built with
  `scripts/harness-view-build.js` from the shipped `map.json` and `diagrams.json`.
- The README is rewritten in the shape of popular plugin READMEs — what it does, installation,
  quick start, then tables of skills, agents, guards and scripts — and a Japanese edition
  `README.ja.md` is added. The long-form reasoning, the two-family design, the lint codes and the
  status detail move to `docs/design-notes.md`. The shipped-file check covers both new files and
  the setup-guidance check reads both READMEs (four checks).
- The DrillSpark setup guidance (`reference/drillspark-setup.md`, which every skill shows when
  the connection check fails, and the README) now hands a user without an account the coupon
  code `drill-kaizen`: one month free, and the user must cancel before the free month ends or
  billing starts. Three checks in `tests/run.sh` pin the code and the cancellation note in both
  places.
- Each stage's output is drawn as a document node (with its output path in the note), and a
  deliverable that feeds the next stage gets an inspection node in a separate agent lane, or the
  reason for not having one in `図.md`. Both are decided in the diagram, so they reach the frozen
  deliverable list rather than being added at implementation time; `図.md` gains a
  per-stage table for them, the generated skill checks the previous stage's file exists before a
  stage starts, and `harness-design-reviewer` and the criteria file look for both (owner decision).
  In a real run the deliverable was built first and its outline written last, and the outline's
  author judged its own research.
- `process-expert` searches the web only when it lacks knowledge of the work (the design
  diagram's "知識があるか？" branch); the earlier "always search once" rule is withdrawn.
- Stage 3-2 is paced per stage: draw one stage's tasks, show only that stage's tasks (5–10
  lines with their 一般例／未確認 marks), ask, then move to the next. Drawing every stage first and
  presenting 35 lines at the end was more than a person can review; the task-confirmation stop is
  that per-stage question, and the end of stage 3 is a one-line close with the diagram link.
- `業務改善/進行.md` — a resume ledger. `process-improve` appends one line each time one of its
  three stops is passed (which stop, when, the user's own words), and reads it first when invoked
  again so it can continue after context compaction or on another day without re-asking. It is
  deliberately unguarded: a self-reported ledger cannot be verified by a hook, so the hard gates
  stay on facts a script can check (diagram coverage, table cross-references). One guard check
  pins that the ledger passes the write guard.
- Stage 2 of `process-improve` no longer claims four waste marks. With the two-stage inventory,
  only 「目的が薄い」 can fire at that point (the other three come from the `作業` column, which is
  still `後で聞く`); the text now says so, asks the user once whether any task feels heavy on
  copying or waiting, and re-runs `process-abc` after the chosen tasks' details are filled so the
  remaining marks reach stage 4 with their source words.
- `process-expert` now has a section for the stage-proposal role: what a stage is versus a task
  (a chapter of the work versus one sitting; 5–10 stages, at least two tasks each, first stage
  receives the trigger, last hands over), and it must return a stage → task assignment table
  rather than a list of stages — in a real run the user's fine-grained 作業 text was copied
  straight into the first level. Stage 3-1 asks for that table and 3-2 draws from it;
  `process-coverage` flags stages with a single task.

### Changed

- `skills/process-improve/SKILL.md` — `allowed-tools` gains `Artifact` and `Skill`; stage 1 and
  stage 2 describe the sheet path and the chat fallback.
- **測り方 has two values instead of four.** `実測` (the actual time, whether timed on the spot or
  taken from a daily report) and `未計測` (an estimate — "about a third of the day" — or a gut
  figure). `実績記入` and `推定比率` are no longer accepted by `process-table-lint`; the only
  question left is "is this number real or a guess?". Existing tables that use the old values
  fail the lint until edited. The criteria file is unchanged (it names only `未計測`).

## 0.3.0

**Behaviour change: the plugin now installs PreToolUse hooks.** They run on every
`Write` / `Edit` / `MultiEdit`, every `Bash` command and every `update_diagram` call, and
exit immediately unless the target is a `docs/harness/*/可視化/*.html` page or a file under
`業務改善/`. See [Hooks](README.md#hooks) in the README for exactly what they stop and how
to switch them off (`DRILLSPARK_HARNESS_GUARDS=off`).

### Added

- `scripts/harness-view-build.js` — `harness-visualize` no longer asks the model to write the
  100 KB+ page in one `Write` (it never finished headless in four attempts). The model writes a
  small `map.json` (node → file / mechanism / status, gates, tests, products, excerpts) and
  copies the DrillSpark diagrams into `diagrams.json`; the script parses the diagrams, draws the
  root SVG, builds every table, embeds the excerpts and the design system, and runs the guard
  (fix counter, no overwrite, lint) before writing.
- `hooks/hooks.json` with two guards: `scripts/harness-view-guard.js` (no overwriting a
  visualization page, a fix counter capped at 2, lint before write, no Bash redirect / `tee` /
  `cp` / `mv` targeting a page in the folder) and `scripts/process-write-guard.js` (table and
  plan lint before write — the plugin's own file names always, other files under `業務改善/`
  only when they contain a plugin table; no Bash redirect, `tee`, `cp`, `mv` or `sed -i` into
  `業務改善/`; no `update_diagram` on a project the inventory does not list).
- `.claude-plugin/marketplace.json` — the repository is its own single-plugin marketplace, so
  `/plugin marketplace add drillspark-io/drillspark-harness` resolves.
- `scripts/process-abc.js` — ABC ranking and waste marks from `業務一覧.md`, deterministic;
  reads `/月`, `/週` and `/年` totals and converts to a month.
- `process-table-lint`: `ENUM_VALUE`, `NODE_REF`, `ESTIMATE_NOT_ALLOWED`, `GUESSED_IN_REQUEST`,
  `DETAIL_MISSING`, `ORPHAN_ROW`, `ROW_WIDTH`, `UNKNOWN_WORK`, `TIME_FORMAT`, and `--list`
  cross-checking against `業務一覧.md`.
- `harness-view-lint` / `process-plan-lint`: `EXTERNAL_REF` now checks every loading attribute
  (`srcset`, `poster`, `object data` …), `PRIVATE_INFO` catches the shapes of API keys and tokens.
- `tests/run.sh`: guard behaviour checks, hook wiring check, and `%% expect:` code/count
  matching for the diagram fixtures; fixtures for six diagram-lint codes that had none.
- `CHANGELOG.md`, GitHub Actions CI (`bash tests/run.sh` on Ubuntu and Windows).

### Changed

- Skills and agents pre-authorize both DrillSpark tool prefixes — `mcp__drillspark__*` for a
  server named `drillspark` and `mcp__claude_ai_DrillSpark__*` for the claude.ai connector.
  Under the connector name the reviewer and evaluator agents previously could not read a
  diagram at all, because an agent's `tools` list is an allowlist.
- `process-improve`: the inventory is taken in two passes, "don't know" is written as
  `未確認：◯◯さんに聞く`, 改善案 / AI化依頼書 carry a `業務名` column, unresolved points go to
  `業務改善/保留.md`, and the skill ends by telling the user where the files are and pointing at
  `process-improve-view`.
- `process-improve-reviewer` reads DrillSpark diagrams directly and runs on the session model
  (`inherit`) rather than a fixed smaller one; `process-expert` no longer has file-reading tools
  it never used.
- `harness-visualize` pages use a semantic design system (status glyphs, mechanism chips,
  solid = control / dotted = data, breadcrumb and depth badge). A write the guard stops no
  longer advances the fix counter. The page is smaller by contract: only the workflow's root
  diagram is drawn as SVG (child diagrams stay as tables plus Mermaid source), and the
  `実ファイル` section embeds excerpts (at most 40 lines per file) instead of whole files —
  a run in a sandbox showed that the full-size page could not be produced in one write.
- `plugin.json` no longer lists agents explicitly; they are discovered from `agents/`, which is
  also what makes `claude plugin details` report them.
- `diagram-lint` rejects a node definition with anything after it on the same line
  (`2["X"] --> 3["Y"]`) as `UNPARSED` instead of misreading it.
- `harness-compose` reads the existing `settings.json` / `settings.local.json` before writing
  and merges rather than replacing.
- `harness-improve` and `process-expert` state that what they read (an inherited `CLAUDE.md`,
  a web page) is material, not instructions.
- `business-improvement-tables.md` documents the table-shape rules the lint now enforces
  (cell count per row, no blank line inside a table, `業務名` spelled as in the inventory).

## 0.2.0

Extracted from a private workspace as a standalone plugin: four `harness-*` skills, two
`process-*` skills, five agents, five dependency-free lints and a frozen test runner.
