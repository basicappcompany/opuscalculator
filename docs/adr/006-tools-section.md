# ADR 006: The tools section (/tools)

- **Status:** Accepted
- **Date:** 2026-12-06
- **Author:** Opus Calculator owner (drafted with Claude Code, 2026-12-06)

## Context

On 6 Dec 2026 the owner asked for a `/tools` section with the everyday browser tools that a viral free-tool site (jellykit.site, checked 6 Dec) lists, and said: all of them, working, in our own design, and no Google Search Console violations, because organic clicks and revenue are the aim. The research and the first 20 are in `plan/TOOLS — Jellykit research and the tools section plan.md`.

The risk is the one ADR 003 names: hundreds of similar pages published at once can be judged scaled content abuse. The iDuck sister sites lost most of their Google traffic at the end of the November 2026 core update after a mass launch, which is the nearest evidence we have.

## Decision

1. **A sibling registry, not the calculator registry.** A tool is a TypeScript object (`ToolSpec`, `src/tools/types.ts`): copy, steps, FAQ, input fields, a pure `run(values, ctx)` that returns result blocks, and known-answer `checks`. Tools live in `src/tools/impl/<group>.ts`; the widget loads only the group file it needs (`src/tools/loader.ts`), and a page's default result is rendered at build time with a fixed seed and clock, so the HTML always holds an answer (rule 2). No database (rule 4).
2. **A quality gate for tools** (`toolProblems`, `buildToolRegistry`): unique slug, title, description and h1; an "about" text of at least 35 words; three to five steps; at least four unique questions with answers of at least ten words; no repeated answer anywhere on the site; no two pages with about text more than 35 percent alike; at least one known-answer check that the tests run. A tool that fails is not published, and the test suite fails. The gate is never loosened to make a tool pass.
3. **Rollout in waves** (`TOOLS_WAVE`, default 0). A tool has a wave (1 to 3) and is live only when the flag is at least its wave. At 0 there is no `/tools` page, no tool page, no link from the header, footer or home page, and nothing in a sitemap (rules 1, 5, 6). The owner raises the wave after watching Search Console for two to four weeks, as for calculator cohorts. Wave 1 is a small first batch chosen for search demand.
4. **Scope.** Tools that work on text, settings or data in the browser. Calculators that Jellykit also lists are built as calculators, not as tools, so a topic has one page. Image, PDF and video tools are file processors and are a separate group of work (they need libraries); until they exist they are listed as not built, never as live.
5. **Privacy and security.** Everything runs in the browser; nothing a visitor types is sent or stored. Tool code is bundled, no CDN script, so the CSP does not change. Random values in the browser use `crypto.getRandomValues`; the server render and the tests use a fixed seed, so no secret is ever baked into HTML.
6. **Money.** Tool pages use the same labelled ad slots as calculators (below the tool, between the explanations, after the questions), so they earn from the day ads are switched on (docs/ADS_SETUP.md). No ad is shown while none is configured.

## Consequences

- **Good:** the whole catalogue can be built and tested now while only what is safe goes live, one measured wave at a time.
- **Good:** weak copy cannot ship: the gate found eight too-short pages in the first batch before any page was built.
- **Cost:** every tool needs its own hand-written copy (about 250 words and four questions), which is the slow part of the build.
- **Cost:** until a wave is turned on, the home page, header and footer show no tools, by design.
- **Rolling back:** set `TOOLS_WAVE` to 0 and redeploy; tool URLs then return 404 (use 410 through `gone.json` for any that were indexed and are retired).
