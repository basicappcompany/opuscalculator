# Tools section (opuscalculator.com/tools): research and plan

Written 6 Dec 2026, in a planning-only session (no code was written). Status: **approved by the owner on 6 Dec 2026 and being built** (ADR 006, `src/tools/`). The owner asked for all the tools, working, in our design, with no Search Console violation and maximum revenue. The answers to section 7 are recorded at the end of that section.

## 1. Why this exists

- The owner asked what we can take from jellykit.site, a free browser-tool site that went viral in late November 2026, and said the additions "need not necessarily be calculators, they can be tools as well, we can list them in opuscalculator.com/tools".
- On 6 Dec 2026, https://opuscalculator.com/tools/ returned 404: there is no tools section yet.
- Context: every iDuck site (iduckcalculator, iduckpdf, iduckimg, iduckconvert) lost almost all Google traffic between 22 and 26 Nov 2026, at the end of Google's November 2026 core update, with no manual action. On 5 Dec they were cut back to English (US) only, because unreviewed machine-translated pages on new domains were the likely cause. Treat a mass page launch on a young domain as risky.

## 2. Jellykit: facts checked on 6 Dec 2026

Read directly from the site with curl (the sitemap, the HTML of a tool page, the category pages):

| Item | Value |
|---|---|
| Tool pages | 548 `/tools/<slug>/` URLs in the sitemap (the site itself says "546" and "548" in different places) |
| Categories (tools per category page) | developer 134, images 99, utilities 91, text 69, pdf 62, design 45, media 41, security 36, data 38, social 33, business 32, files 17. A tool can be in several. |
| Sitemap | one urlset, 2,081 URLs: 563 English and 23 languages × 66 pages. Entries carry changefreq and priority, no lastmod. |
| Translation | 23 languages (zh, ja, es, fr, de, hi, pt, ru, te, ta, pl, nl, kn, vi, id, ur, bho, mai, ko, bn, tr, el, ar), each with **only 66 pages**: home, the category pages and the top tools. The other ~480 tools are English only. That is selective translation, close to what the iDuck sites moved to. |
| Tool page head | title `Compress Image Online \| Free, No Upload \| Jellykit`; a meta description; self canonical; hreflang links; no robots meta; JSON-LD `WebApplication` (with `Offer`), `FAQPage`, `BreadcrumbList` |
| Stack | Next.js (`_next/` assets) on Cloudflare. Tool UIs render on the client ("Loading tool…" in the static HTML). |
| robots.txt | allows everything except /settings/, /favorites/ and /recent/; explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, Bingbot |
| Analytics | self-hosted Umami (cookieless), stated on its privacy page; nothing from Google |
| Money | no ads. "Buy me a coffee", plus a home-page strip of about 11 sponsor slots ("DM me on X") |

### Tool page layout (image-compress, unit-converter)
In order:
1. breadcrumb and h1 (the tool name), then the tool
2. a status line ("Runs in this browser · nothing uploaded") and pills (Free · No upload · No sign-up)
3. "How to X for free, with no upload": 3 steps
4. an "Also useful for" keyword line and 3 trust bullets
5. 5 or 6 FAQs, then a feedback line (X and email)
6. "Related tools" (12 or 13 links), then "Popular tools" (8 links)

About 300 to 400 words besides the tool. Quality slip seen: an FAQ answer left from a template ("Which files does Image Compressor accept?" answered "Image."). Our quality gate must keep catching that kind of answer.

### Home page and UX
- Header: ⌘K search over everything; Recent, Favorites and Settings; a language menu; a "Local" badge.
- A "drop anything" zone that detects the file type and suggests tools.
- Then: quick actions, recent files and favourites (kept on the device), a curated "Most used" list, and one section per category with 2 or 3 cards showing a live mini preview (for example "1 mi = 1.609 km").
- Category pages filter by input type ("Works with Image / Text") and sort by Recommended, Popular, Recently used or A–Z.
- The privacy page says exactly what is stored (IndexedDB and localStorage), has an "Erase local data" button and an honest Limitations section.

## 3. Why it went viral (mostly self-reported, unverified)

- The creator, Abhinav Jha (@AbhinavXJ on X), posted "college students thank me later" with the link, in late November 2026. One secondary source says it drew over 100,000 likes and tens of millions of views.
- Bookmarks: the creator posted "69k", then "100K"; a Grok reply on X counted about 179k; the creator later claimed "1M+", the most bookmarked post on X. Only the ~179k figure comes from anyone other than the creator.
- Users: the creator claimed 1M by 2 Dec and "3M+ in 3 days". The site's own heading says 3,000,000+ users. Unverified.
- The spread came in waves:
  1. Indian tech X, then Chinese reposts, then NDTV Profit ("a new website is going viral").
  2. People asking Grok why everyone was bookmarking it.
  3. Copycat domains: jellykit.dev, jellykit.net, jellykit.org.
  4. A Solana meme token on pump.fun (2 Dec), which the creator says he did not create and does not endorse.
  5. A Product Hunt launch after the X peak.
- The site was described as vibe-coded for college students. An open-source "jellykit-community" repo on GitHub (07rjain) lists the 546 tool URLs.

Reasons, in order of weight:
1. **Made to be saved.** "546 free tools" is a resource people keep for later, and bookmarks are a strong ranking signal on X.
2. **One audience with an urgent need.** Students compress, merge and resize PDFs and images for assignments and résumés.
3. **A big number as the hook.** One link replaces iLovePDF, Smallpdf, Canva and a dozen converter sites.
4. **A clear privacy promise.** Nothing uploaded, no sign-up, no watermark, no ads, against ad-heavy rivals.
5. **Each wave fed the next,** and milestone posts ("69k bookmarks") kept it in feeds.
6. **Polished UI.** The drop-anything zone and the live preview cards make good screenshots.

**The lesson:** the traffic came from social distribution, not Google. Opus Calculator and the iDuck sites depend on Google alone. A single launch post with a concrete, savable promise is worth trying (see `docs/DISTRIBUTION.md`). The owner posts; Claude only drafts.

Sources:
- [NDTV Profit on X](https://x.com/NDTVProfit/status/2128784817282330939)
- [the creator's launch post](https://x.com/AbhinavXJ/status/2127243601809928271)
- ["69k bookmarks"](https://x.com/AbhinavXJ/status/2127598745785430169)
- [Product Hunt launch post](https://x.com/AbhinavXJ/status/2127708934962307393)
- [the creator on StartupTalky](https://community.startuptalky.com/discussions/post/i-am-the-creator-of-the-viral-website-jellykit-RQt5Qn9DIEeFd3H)
- [Bifu explainer](https://bifu.co/blog/what-is-jellykit-the-viral-student-toolkit-and-its-solana-meme-token-explained)
- [the Grok question](https://x.com/JeebsTX/status/2128464264449163498)
- [jellykit-community on GitHub](https://github.com/07rjain/jellykit-community)
- [creatorstoolbox listing](https://creatorstoolbox.com/products/jellykit)

## 4. What to take, and what not

**Do not copy:** the name, text, design, FAQ wording or tool list as a whole. Build our own tools, in our design (`docs/ui-demo.html`, the BRAND AND DESIGN section of `CLAUDE.md`).

**Leave to the sister sites** (link out instead of rebuilding): PDF tools go to iduckpdf.com, image tools to iduckimg.com, unit and file-format conversions to iduckconvert.com. Jellykit's utilities that are calculators (EMI, BMI, percentage, tip and so on) belong in the calculator registry, not in /tools.

**Fits /tools:** about 80 to 100 tools that work on text or settings rather than files.

| Group | Candidates |
|---|---|
| Text | word counter, character counter, case converter, sentence and title case, remove duplicate lines, remove empty lines and extra spaces, sort, shuffle and reverse lines, text diff, find and replace, lorem ipsum, slug generator, reading time, extract emails, URLs or numbers, fancy, bold and italic text |
| Generators | password, passphrase, PIN, QR code (also Wi-Fi and vCard), barcode (EAN, UPC), UUID, random number, name, picker and dice |
| Developer and data | JSON formatter, validator and minifier, JSON diff, CSV ↔ JSON, YAML ↔ JSON, CSV to SQL, JSON to TypeScript, Base64, URL encode and decode, hash generator, JWT decoder, Unix timestamp converter, regex tester, number base converter |
| Business | invoice, receipt, quote and purchase-order generators, UTM builder |
| Time | pomodoro, stopwatch, countdown, world clock, time zone converter, week number |
| Design | colour contrast checker, gradient generator, palette generator, CSS box and text shadow, border radius, px to rem, type scale, aspect ratio |

Jellykit's full slug lists per category are in the appendix, for reference only.

**UX ideas to consider, for /tools and possibly the calculators:**
- ⌘K search across tools and calculators.
- Favourites and recent tools stored only on the device, without breaking rule 4: no server storage, and localStorage is already used for the currency.
- A "what is stored on this device" privacy section with an erase button.
- Live preview cards on the hub.
- "Works with" filters on the hub.
- Related and popular tool blocks that link across Opus and the iDuck family.

## 5. Proposed first batch (20 tools)

Chosen for search demand and fit:

| # | Group | Tool |
|---|---|---|
| 1 | Text | word counter |
| 2 | Text | character counter |
| 3 | Text | case converter |
| 4 | Text | remove duplicate lines |
| 5 | Text | text diff |
| 6 | Text | lorem ipsum generator |
| 7 | Generators | password generator |
| 8 | Generators | QR code generator |
| 9 | Generators | UUID generator |
| 10 | Generators | random picker |
| 11 | Developer and data | JSON formatter |
| 12 | Developer and data | CSV ↔ JSON |
| 13 | Developer and data | Base64 encoder and decoder |
| 14 | Developer and data | hash generator |
| 15 | Developer and data | Unix timestamp converter |
| 16 | Business | invoice generator |
| 17 | Time | pomodoro timer |
| 18 | Time | world clock |
| 19 | Design | colour contrast checker |
| 20 | Design | gradient generator |

Each tool page should have:
- the working tool, with a default state rendered in the initial HTML (rule 2 applies in spirit: no client-only answer)
- a short answer-first intro and 3 to 5 steps
- 4 or more FAQs written for that tool (no templated answers)
- related tools and calculators
- JSON-LD (WebApplication and FAQPage; check against the existing SEO module)
- a unique title and description, a self canonical, and an entry in the sitemap once published

English only at first.

## 6. Constraints from this repo (read `CLAUDE.md` first)

- **Rule 5, cohort gating:** new pages do not publish until the current cohort passes the promotion gate (`src/config/rollout.ts`, `src/config/promotion-gate.json`). On 23 Nov only Cohort 1 was live (5 calculators and 4 hubs). Whether tools count as a cohort is an owner decision; do not bypass the gate in code.
- **Rule 1:** `validateForIndexing()` must pass, or the page is a 404 that is kept out of the sitemap. Tools need an equivalent quality gate.
- **Rules 3 and 4:** decimal.js for any number we output; no database and no CMS. Tool definitions become TypeScript config, as calculators are.
- **Rule 6:** never link to an unpublished page from a hub, a related module or a sitemap.
- **Rule 7:** one h1, a self canonical, and a unique title and description.
- **Ads:** the ADS section of `CLAUDE.md` defines slots for calculator pages. Whether tools carry ads is an owner decision.
- **Release flow:** branch, then `npm run verify`, then one commit, one push and a PR; merge when green. Docs-only PRs need the owner's yes.
- **Security:** the CSP and `public/_headers` rules apply. A tool that needs a new script source (a QR or barcode library) must be bundled, not loaded from a CDN.
- **Legal:** a business-document generator (invoice, receipt) must not look like an official form of a real organisation.
- **Before designing:** read `src/lib/registry.ts`, `src/lib/quality-gate.ts`, `src/lib/linking.ts`, `src/pages/categories/[category].astro` and `src/pages/calculators/[slug].astro`. Decide whether tools reuse the calculator registry (a new kind) or get a sibling registry under `src/tools/`. This plan does not prescribe one, because that code was not read in the planning session.

## 7. Decisions for the owner (before implementation)

1. Approve the /tools section and the first batch of 20, or change the list.
2. Do tools go through the cohort gate (rule 5), or wait for it to open first?
3. Ads on tool pages: yes or no, and how many slots?
4. English only for tools (recommended), or translated later?
5. Distribution: a launch post on X, Reddit and LinkedIn for the iDuck and Opus family ("free tools, nothing uploaded, no sign-up"), drafted by Claude and posted by the owner?

### Answers (owner, 6 Dec 2026, overnight, decided by Claude on the owner's instruction to pick what is best for traffic and revenue)

1. Approved: the /tools section, and all the tools in time, not only the first 20. Calculators on the Jellykit list are built as calculators, never as a second page in /tools. Image, PDF and video tools are file processors and come last (they need libraries and have the sister sites).
2. Tools go through a rollout gate of their own: `TOOLS_WAVE`, default 0, so nothing is live, linked or in a sitemap until the owner raises it. The first wave is a small set chosen for search demand; later waves follow Search Console evidence (the iDuck sites lost their traffic after a mass launch).
3. Ads: yes, the same labelled slots as calculators, below the tool, between the explanations and after the questions. They show only when ads are configured.
4. English only.
5. Distribution: Claude drafts, the owner posts (the launch kit in `plan/private/launch-kit.md` has the rules).

## 8. Suggested order for the implementing session

1. Read `CLAUDE.md`, this file and the code named in section 6.
2. Write an ADR in `docs/adr/` for the tools architecture and get the owner's yes.
3. Build the /tools hub, the tool page template, the quality gate and tests, with 2 or 3 tools.
4. Add the rest of the 20, then `npm run verify` and the browser tests, then a PR.
5. Publish only through the gate. Then watch Search Console for 2 to 4 weeks before adding more.
6. Track the work as a new phase in `docs/status.html`.

## Appendix: jellykit tool slugs per category (6 Dec 2026, for reference only)

- **utilities:** add-days age-calculator amount-in-words area-converter aspect-ratio average-calculator barcode-generator bmi-calculator bytes-converter cagr-calculator calorie-calculator compound-interest countdown-timer date-difference dice-roller discount-calculator dpi-calculator duration-calculator ean-barcode electricity-cost-calculator emi-calculator exponent-calculator factorial-calculator fraction-calculator freelance-rate-calculator fuel-cost-calculator gcd-lcm golden-ratio grid-calculator inflation-calculator iso-8601-formatter length-converter loan-calculator logarithm-calculator metronome modulo-calculator mortgage-calculator noise-generator number-base-converter number-to-words pace-calculator percentage-calculator percentage-change pomodoro-timer prime-checker proportion-calculator px-to-rem qr-generator qr-scanner quadratic-solver random-color random-name random-number random-picker ratio-calculator relative-time resolution-calculator roi-calculator roman-numerals rule-of-72 salary-calculator savings-goal scientific-calculator scientific-calculator-pro simple-interest sip-calculator speed-converter split-bill statistics-calculator stopwatch temperature-converter time-calculator timer timestamp-converter timezone-converter tip-calculator tone-generator unit-converter unit-price unix-timestamp upc-barcode vat-calculator vcard-qr viewport-calculator volume-converter week-number weight-converter weighted-average wifi-qr working-days world-clock
- **text:** bold-text-generator bubble-text camel-case case-converter character-counter constant-case cursive-text-generator decrypt-text dot-case duplicate-word-finder encrypt-text extract-emails extract-hashtags extract-mentions extract-numbers extract-phone-numbers extract-urls fancy-text-generator fancy-to-plain-text find-replace html-to-markdown image-to-ascii italic-text-generator kebab-case latex-editor line-counter line-numbers lorem-ipsum lowercase markdown-diff markdown-editor markdown-formatter markdown-link-extractor markdown-preview markdown-to-html markdown-to-pdf markdown-toc paragraph-counter pascal-case path-case pdf-to-text reading-time remove-duplicate-lines remove-empty-lines remove-extra-spaces repeated-phrase-finder reverse-lines sentence-case sentence-counter shuffle-lines slug-generator small-caps-text smart-quotes snake-case sort-lines strikethrough-text strip-html-tags text-analyzer text-cleaner text-diff text-redactor text-to-pdf title-case trim-whitespace unicode-inspector uppercase upside-down-text whitespace-visualizer word-counter
- **business:** amount-in-words barcode-generator bill-generator break-even-calculator commission-calculator conversion-rate cpc-calculator cpm-calculator credit-note ctr-calculator expense-report freelance-rate-calculator invoice-generator invoice-hours markup-calculator mortgage-calculator packing-slip profit-margin proforma-invoice purchase-order qr-generator quote-generator receipt-generator revenue-calculator roas-calculator roi-calculator salary-calculator signature-extractor simple-interest utm-builder vat-calculator vcard-qr
- **social:** add-caption bold-text-generator bubble-text caption-formatter code-to-image cursive-text-generator extract-hashtags extract-mentions fancy-text-generator hashtag-formatter instagram-post-image instagram-story-image italic-text-generator line-break-formatter linkedin-banner-image linkedin-post-image meme-generator og-image-maker profile-picture-maker qr-generator small-caps-text social-character-counter social-image-maker social-image-resizer strikethrough-text thread-splitter upside-down-text url-cleaner utm-builder x-header-image x-post-image youtube-banner-image youtube-thumbnail-image
- **security:** base64 decrypt-file decrypt-text encrypt-file encrypt-text exif-remover exif-viewer file-hash file-inspector hash-generator image-metadata image-redact jwt-decoder jwt-generator jwt-inspect key-pair-generator passphrase-generator password-generator pdf-change-password pdf-protect pdf-redact pdf-remove-metadata pdf-restrict pdf-unlock pin-generator random-base64 random-hex random-string remove-metadata rsa-key-generator secret-generator ssh-key-generator text-redactor totp-generator url-cleaner uuid-generator
- **design:** aspect-ratio background-generator border-radius clamp-generator code-to-image color-blindness-simulator color-extractor color-tools contrast-checker css-blob-generator css-button-generator css-formatter css-noise-generator css-pattern-generator css-playground css-shadow dpi-calculator favicon-generator font-inspector font-pairing glassmorphism-generator golden-ratio gradient-generator grid-calculator image-palette lorem-ipsum mesh-gradient-generator neo-brutalism-generator neumorphism-generator noise-texture-generator palette-generator pattern-generator placeholder-image px-to-rem responsive-font-calculator spacing-calculator sprite-sheet-generator svg-inspector svg-optimizer svg-to-png svg-tools text-favicon text-shadow-generator type-scale viewport-calculator
- **data:** csv-analyzer csv-chart csv-cleaner csv-delimiter-converter csv-duplicates csv-formatter csv-merge-columns csv-missing csv-sort-filter csv-split-column csv-studio csv-to-json csv-to-sql csv-to-tsv csv-validator json-diff json-escape json-flatten json-formatter json-minifier json-path json-schema json-sort-keys json-studio json-to-csv json-to-sql json-to-typescript json-unescape json-unflatten json-validator json-viewer mock-csv mock-data-generator percentile-calculator standard-deviation statistics-calculator tsv-to-csv yaml-json
- **files:** batch-images batch-rename contact-sheet decrypt-file duplicate-files encrypt-file file-compare file-hash file-inspector file-size-analyzer file-type-detector folder-inspector hex-viewer mime-lookup zip-browser zip-create zip-tool
- **developer, images, pdf, media:** not listed. Images, PDF and media belong to the iDuck sister sites. The developer list (134) overlaps the data and security lists above; fetch https://jellykit.site/developer/ again if needed.
