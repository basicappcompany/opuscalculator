import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations as axe } from './helpers';

/**
 * Tools that tick (countdown timer, stopwatch, Pomodoro timer, world clock, event countdown). Playwright's fake clock stands in
 * for time, so a five-minute timer is tested in milliseconds and exactly. Tool pages exist only in a build made with TOOLS_WAVE
 * set (npm run check:all does this), so each test skips itself on a normal build, where /tools/ answers 404.
 */
const START = new Date('2026-12-10T12:00:00Z');

async function open(page: Page, slug: string): Promise<void> {
  // The server decides whether the page exists; check it before the fake clock is installed.
  const probe = await page.request.get(`/tools/${slug}/`);
  test.skip(probe.status() === 404, 'tool pages are not in this build (set TOOLS_WAVE, or run npm run check:all)');
  // The fake clock keeps flowing until it is paused, so start it a minute early, let the page load, then freeze it at START.
  // From then on time moves only when a test says so (runFor), and every figure below is exact.
  await page.clock.install({ time: new Date(START.getTime() - 60_000) });
  await page.goto(`/tools/${slug}/`);
  await page.waitForLoadState('networkidle');
  await page.clock.pauseAt(START);
}

/** axe schedules its own work with timers, so the frozen fake clock is released first. Nothing is asserted about time afterwards. */
async function expectNoAxeViolations(page: Page): Promise<void> {
  await page.clock.resume();
  await axe(page);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

const display = (page: Page) => page.locator('.result-value.text-4xl').first();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const said = (page: Page) => page.locator('p[role="status"].sr-only').last();

test.describe('tools that tick', () => {
  test('countdown timer: counts down, pauses, resumes, finishes, and stays quiet for screen readers', async ({ page }) => {
    await open(page, 'countdown-timer');
    await expect(display(page)).toHaveText('05:00');
    await expect(page.getByText('Ready')).toBeVisible();
    // The result area must not be a live region, or every tick would be read out; the announcement is a separate status.
    await expect(page.locator('[aria-live="off"]')).toHaveCount(1);

    await button(page, 'Start').click();
    await expect(button(page, 'Start')).toBeFocused(); // focus stays on the button that was pressed
    await expect(button(page, 'Start')).toHaveAttribute('aria-disabled', 'true');
    await page.clock.runFor(60_000);
    await expect(display(page)).toHaveText('04:00');
    await expect(said(page)).toHaveText('Timer running');
    await page.clock.runFor(1000);
    await expect(said(page)).toHaveText('Timer running'); // the same text a tick later: nothing new is announced

    await button(page, 'Pause').click();
    await page.clock.runFor(120_000);
    await expect(display(page)).toHaveText('03:59'); // paused with 3:59 left; time passing while paused changes nothing
    await expect(said(page)).toHaveText('Timer paused');
    await expectNoAxeViolations(page);

    await button(page, 'Start').click();
    await page.clock.runFor(238_000);
    await expect(display(page)).toHaveText('00:01');
    await page.clock.runFor(1500);
    await expect(display(page)).toHaveText('00:00');
    await expect(page.getByText('Time is up').first()).toBeVisible();
    await expect(said(page)).toHaveText('Time is up');

    await button(page, 'Reset timer').click();
    await expect(display(page)).toHaveText('05:00');
  });

  test('countdown timer: changing the time works, and a zero time cannot start', async ({ page }) => {
    await open(page, 'countdown-timer');
    await page.getByLabel('Minutes').fill('0');
    await expect(page.getByText('Set at least one second').first()).toBeVisible();
    await expect(button(page, 'Start')).toHaveAttribute('aria-disabled', 'true');
    await button(page, 'Start').click({ force: true }); // aria-disabled still receives the click and must ignore it
    await expect(said(page)).toHaveText(''); // nothing started
    await page.getByLabel('Seconds').fill('90');
    await expect(display(page)).toHaveText('01:30');
    await button(page, 'Start').click();
    await page.clock.runFor(30_000);
    await expect(display(page)).toHaveText('01:00');
  });

  test('stopwatch: laps, totals, fastest and slowest, stop, resume, reset', async ({ page }) => {
    await open(page, 'stopwatch');
    await expect(display(page)).toHaveText('00:00.00');
    await button(page, 'Start').click();
    await page.clock.runFor(10_000);
    await button(page, 'Lap').click();
    await page.clock.runFor(15_000);
    await button(page, 'Lap').click();
    await expect(said(page)).toHaveText('Lap 2: 00:15.00');
    await page.clock.runFor(5000);
    await button(page, 'Stop').click();
    await expect(display(page)).toHaveText('00:30.00');
    await expect(said(page)).toHaveText('Stopped at 00:30.00');
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('Lap 2');
    await expect(rows.first()).toContainText('00:15.00');
    await expect(rows.first()).toContainText('00:25.00');
    await expect(page.getByText('Fastest lap')).toBeVisible();
    await page.clock.runFor(60_000);
    await expect(display(page)).toHaveText('00:30.00'); // frozen while stopped
    await button(page, 'Start').click();
    await page.clock.runFor(1000);
    await expect(display(page)).toHaveText('00:31.00');
    await expectNoAxeViolations(page);
    await button(page, 'Stop').click();
    await button(page, 'Reset').click();
    await expect(display(page)).toHaveText('00:00.00');
    await expect(page.locator('table')).toHaveCount(0);
  });

  test('Pomodoro timer: moves from focus to a short break by itself, and Clear changes resets it', async ({ page }) => {
    await open(page, 'pomodoro-timer');
    await expect(display(page)).toHaveText('25:00');
    await button(page, 'Start').click();
    await expect(said(page)).toHaveText('Focus 1 of 4');
    await page.clock.runFor(26 * 60_000);
    await expect(display(page)).toHaveText('04:00');
    await expect(said(page)).toHaveText('Short break');
    await expect(page.getByText('Focus sessions finished')).toBeVisible();
    await expect(page.getByText('Next').first()).toBeVisible();
    await page.getByRole('button', { name: 'Clear changes' }).click();
    await expect(display(page)).toHaveText('25:00');
    await expect(said(page)).toHaveText('');
  });

  test('world clock: the example moment in the HTML gives way to the real time, and it updates every second', async ({ page }) => {
    const html = await (await page.request.get('/tools/world-clock/')).text();
    test.skip(!html.includes('fixed example moment'), 'tool pages are not in this build');
    expect(html).toContain('fixed example moment'); // rule 2: the default result is in the server HTML
    await open(page, 'world-clock');
    await expect(page.getByText('This is a fixed example moment')).toHaveCount(0); // the FAQ also mentions the phrase, so match the message
    await expect(page.getByRole('row', { name: /America\/New_York/ })).toContainText('07:00:00');
    await expect(page.getByRole('row', { name: /Asia\/Kolkata/ })).toContainText('17:30:00');
    await page.clock.runFor(61_000);
    await expect(page.getByRole('row', { name: /^UTC/ })).toContainText('12:01:01');
    await page.getByLabel('Time zones').fill('Mars/Olympus');
    await expect(page.getByText('Not a time zone name: Mars/Olympus')).toBeVisible();
    await page.getByLabel('Time zones').fill('Europe/London');
    await page.getByLabel('24-hour clock').uncheck();
    await expect(page.getByRole('row', { name: /Europe\/London/ })).toContainText('12:01:');
    await expect(page.getByRole('row', { name: /Europe\/London/ })).toContainText('PM');
    await expectNoAxeViolations(page);
  });

  test('event countdown: counts down to the date and counts up after it', async ({ page }) => {
    await open(page, 'event-countdown');
    await expect(display(page)).toHaveText('21d 12:00:00');
    await page.clock.runFor(3_600_000);
    await expect(display(page)).toHaveText('21d 11:00:00');
    await page.getByLabel('Date and time').fill('2026-12-10T10:00');
    await expect(page.getByText('Time since New Year 2027')).toBeVisible();
    await expect(display(page)).toHaveText('0d 03:00:00');
    await expectNoAxeViolations(page);
  });
});
