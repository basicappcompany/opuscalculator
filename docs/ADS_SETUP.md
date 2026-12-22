# Switching on real ads (Google AdSense)

The ad slots are built, and since 30 Nov (owner decision) they draw nothing at all until ads are switched on: no empty box, no "Advertisement" label, no reserved height, no side-margin grid. Everything is wired so that switching on needs one config
file and a few one-line changes. This page is the checklist. Written 29 Nov 2026.

## What I need from you

1. **Your AdSense publisher id**, which looks like `ca-pub-1234567890123456` (AdSense, Account, Settings, Account information).
2. **One ad unit id** (the number in `data-ad-slot`) is enough to start. In AdSense, Ads, By ad unit, create a **Display ad**,
   responsive, and copy its id. That single id is used in every slot.
3. Optional, for separate reporting: one extra unit id for each kind you want to see on its own.
   - `inline`: the rectangles in the page (below the calculator, between the explanations, before the sources, after the FAQ)
   - `rail`: the tall unit in the side column of the formula-heavy layout
   - `side`: the two tall units in the margins of a wide screen (80rem and up)
   - `hub`: category pages
4. Your answer on **consent** (see below): AdSense needs a consent banner for visitors in the EEA, UK and Switzerland.

Send them in chat. Nothing in them is secret (they are visible in any page's HTML), so they are safe to commit.

## Where they go

`src/config/ads.ts`: set `client` and fill `slots` (`default`, and any of the kinds above, or the exact place such as
`after-the-questions`). With `client` or the slot ids empty nothing is drawn. With both set, each slot with an id becomes a responsive
AdSense unit and Google's script loads once, after the calculator is ready and as the slot nears the screen. A test
(`tests/ads-config.test.ts`) checks the lookup rules and that the repository ships switched off.

## What else changes in the same pull request (I do these)

- `/ads.txt` is built (23 Dec, `src/pages/ads.txt.ts`): while ads are off it is one comment line, and setting `client` in
  `src/config/ads.ts` makes it `google.com, pub-<digits>, DIRECT, f08c47fec0942fa0`. Nothing else to edit.
- **Content Security Policy** (found 23 Dec): Google publishes no host list for AdSense. Its page says it supports only a strict,
  nonce-based CSP, because the domains change (https://developers.google.com/publisher-tag/guides/content-security-policy). A static
  host cannot add a nonce to every page, so the plan is the one used for Cloudflare's beacon: on a preview deployment with the
  real publisher id, serve `Content-Security-Policy-Report-Only` (a copy of the site CSP), load a page in Chrome, and add exactly
  the hosts the violations name to `public/_headers` (site and `/embed/*` blocks) and to `KNOWN_HOSTS` in
  `scripts/check-security.ts`, with the reason. Do not add hosts from memory or from a third-party list. Until then the build refuses
  to switch ads on: `adsCspProblems()` in `check-security` fails if `client` is set and `script-src` lacks
  `https://pagead2.googlesyndication.com`. Whether `https:` in `script-src` is acceptable instead is a security decision for the owner.
- `/privacy` and `/ad-disclosure`: the cookies Google's ads can set (the privacy page already has the text for that).
- The wording on `/ad-disclosure`, `/how-we-make-money`, `/about`, `/editorial-policy`, `/privacy` and `/accessibility`: since 30 Nov they say no advertisements are shown yet. Change them back to the present tense, and update the matching assertion in `tests/ymyl-and-static-pages.test.ts`.
- **Consent (EEA, UK, Switzerland): use Google's own free certified message, Privacy & messaging, set up in the AdSense dashboard.**
  It is delivered by the same AdSense script, so the site needs no banner code of its own, and a banner we wrote would not be
  certified, so it would not be enough. Owner steps: in AdSense open Privacy & messaging, create the European regulations message,
  pick the sites, and publish it. Google's help says AdSense adds the revocation link ("Privacy and cookie settings") itself for sites
  that show the message; if it does not appear on a preview, add `googlefc.callbackQueue.push(googlefc.showRevocationMessage)` on
  a footer link (Google's Privacy & Messaging JavaScript API page, https://developers.google.com/funding-choices/fc-api-docs).
  Check on the live page, in a browser with an EU address or Google's preview, that the message shows before an ad is served.
  The message's host also goes through the Report-Only step above.

## Before switching on

- Get the site approved in AdSense (it reviews content and policies; thin pages are a common reason to be refused).
- Read the density rules again on the live policy pages: https://support.google.com/adsense/answer/48182 and
  https://support.google.com/publisherpolicies/answer/11169917. They say ads must not outnumber content on a screen; Google
  reads the Better Ads Standards as more than about 30 percent of a mobile page's height being disruptive. Measured 28 Nov:
  13 to 23 percent on a phone and desktop.
- Category pages only show ads once they have 3 or more calculators (one slot) or 8 or more (two): today every hub has fewer,
  so none shows. `hubAdCount()` in `src/config/ads.ts` is the rule.

## Switching off in an emergency

Set `PUBLIC_ADS_DISABLED` to `true` in the Cloudflare Pages environment variables and redeploy: every slot disappears
and nothing from Google loads. See `docs/INCIDENT_RUNBOOK.md`.
