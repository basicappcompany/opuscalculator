import { createSign } from 'node:crypto';

/**
 * Minimal Google Search Console client for scripts/check-indexation.ts: a service-account JWT, the URL Inspection
 * API and the Search Analytics API, using only fetch and node:crypto. `fetcher` and `now` are injectable so the
 * tests run with no network. It is NEVER imported by a page or a component (credentials must stay out of the client
 * bundle, Appendix A).
 *
 * Quota note, from my reading of the docs and not measured here: the URL Inspection API allows a limited number of
 * calls per property per day (about 2,000), which is why the script takes a --limit and checks the stalest URLs first.
 */

export type Fetcher = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }>;

/** The daily URL Inspection quota is used up (HTTP 429, or Google names the quota): the caller should stop, not skip. */
export class QuotaError extends Error {}

/** A request that failed in a way worth trying again: the connection dropped, or Google answered 5xx. */
class TransientError extends Error {}

export interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

/** Google's access token lasts an hour; sign a new one before that. */
const TOKEN_REFRESH_MS = 50 * 60 * 1000;
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const b64url = (input: Buffer | string): string => Buffer.from(input).toString('base64url');

export function parseCredentials(raw: string | undefined): ServiceAccount {
  if (!raw)
    throw new Error('SEARCH_CONSOLE_CREDENTIALS is not set. Put the service account JSON in that environment variable on your own machine; never commit it.');
  let json: Partial<ServiceAccount>;
  try {
    json = JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'));
  } catch {
    throw new Error('SEARCH_CONSOLE_CREDENTIALS is not valid JSON (or base64 of JSON)');
  }
  if (!json.client_email || !json.private_key) throw new Error('SEARCH_CONSOLE_CREDENTIALS must contain client_email and private_key');
  return json as ServiceAccount;
}

/** Signed JWT for the OAuth 2.0 service-account flow (RS256). */
export function signJwt(creds: ServiceAccount, nowSeconds: number): string {
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(
    JSON.stringify({
      iss: creds.client_email,
      scope: SCOPE,
      aud: creds.token_uri ?? 'https://oauth2.googleapis.com/token',
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  );
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claims}`);
  return `${header}.${claims}.${signer.sign(creds.private_key).toString('base64url')}`;
}

export class SearchConsole {
  private token: string | null = null;
  private tokenAt = 0;
  constructor(
    private readonly creds: ServiceAccount,
    private readonly site: string,
    private readonly fetcher: Fetcher,
    private readonly now: () => number = () => Date.now(),
    private readonly sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  ) {}

  private async post(url: string, body: unknown, auth: string, contentType = 'application/json'): Promise<unknown> {
    let res;
    try {
      res = await this.fetcher(url, {
        method: 'POST',
        headers: { 'Content-Type': contentType, ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
        body: typeof body === 'string' ? body : JSON.stringify(body),
      });
    } catch (error) {
      throw new TransientError(`${url}: ${(error as Error).message}`);
    }
    if (!res.ok) {
      const text = (await res.text()).slice(0, 300);
      const message = `${url} answered ${res.status}: ${text}`;
      if (res.status === 429 || /quota|RESOURCE_EXHAUSTED/i.test(text)) throw new QuotaError(message);
      if (res.status === 401 && auth) {
        // The access token (valid one hour) has expired: forget it so the retry signs a new one.
        this.token = null;
        throw new TransientError(message);
      }
      throw res.status >= 500 ? new TransientError(message) : new Error(message);
    }
    return res.json();
  }

  private async bearer(): Promise<string> {
    if (this.token && this.now() - this.tokenAt < TOKEN_REFRESH_MS) return this.token;
    return this.retrying(() => this.signIn());
  }

  private async signIn(): Promise<string> {
    const assertion = signJwt(this.creds, Math.floor(this.now() / 1000));
    const body = `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${encodeURIComponent(assertion)}`;
    const out = (await this.post(this.creds.token_uri ?? 'https://oauth2.googleapis.com/token', body, '', 'application/x-www-form-urlencoded')) as {
      access_token?: string;
    };
    if (!out.access_token) throw new Error('Google did not return an access token');
    this.token = out.access_token;
    this.tokenAt = this.now();
    return this.token;
  }

  /** Runs `fn`, trying again after a dropped connection, a 5xx or an expired token (up to `retries` more times, with a growing pause). */
  private async retrying<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (!(error instanceof TransientError) || attempt >= retries) throw error;
        await this.sleep(1000 * 2 ** attempt);
      }
    }
  }

  /**
   * URL Inspection API: coverage state and last crawl time of one URL. A dropped connection or a 5xx is tried again
   * (up to `retries` more times, with a growing pause); a quota answer throws QuotaError at once; any other failure throws.
   */
  inspect(url: string, retries = 2): Promise<{ coverageState: string; lastCrawlDate: string }> {
    return this.retrying(() => this.inspectOnce(url), retries);
  }

  private async inspectOnce(url: string): Promise<{ coverageState: string; lastCrawlDate: string }> {
    const out = (await this.post(
      'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
      { inspectionUrl: url, siteUrl: this.site },
      await this.bearer(),
    )) as {
      inspectionResult?: { indexStatusResult?: { coverageState?: string; lastCrawlTime?: string } };
    };
    const r = out.inspectionResult?.indexStatusResult;
    return { coverageState: r?.coverageState ?? 'Unknown', lastCrawlDate: (r?.lastCrawlTime ?? '').slice(0, 10) };
  }

  /** Search Analytics API: impressions and clicks per page between two ISO dates. Not part of URL Inspection. */
  async performance(startDate: string, endDate: string): Promise<Map<string, { impressions: number; clicks: number }>> {
    const out = (await this.retrying(async () =>
      this.post(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(this.site)}/searchAnalytics/query`,
        { startDate, endDate, dimensions: ['page'], rowLimit: 25000 },
        await this.bearer(),
      ),
    )) as {
      rows?: { keys: string[]; clicks: number; impressions: number }[];
    };
    return new Map((out.rows ?? []).map((r) => [r.keys[0], { impressions: r.impressions, clicks: r.clicks }]));
  }
}
