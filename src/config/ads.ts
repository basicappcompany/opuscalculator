/**
 * Ad network settings: the ONE place to switch real ads on. Nothing else in the code needs to change.
 *
 * While `client` is empty every slot is an empty, labelled placeholder (it reserves its height and loads nothing). When
 * `client` and a slot id are filled in, the slot becomes a Google AdSense responsive display unit and the loader fetches
 * Google's script once, after the calculator is ready and as the slot nears the screen.
 *
 * These ids are public by nature (they are visible in any page's HTML), so they are safe to commit. Never put a secret here.
 * Switching on also needs: public/ads.txt, the CSP hosts, and the privacy page (see docs/ADS_SETUP.md).
 */
export interface AdsConfig {
  /** Your AdSense publisher id, for example 'ca-pub-1234567890123456'. Empty means ads are off. */
  client: string;
  /**
   * Ad unit ids (the numeric "data-ad-slot" from AdSense). The easiest setup is one id in `default`, used everywhere. For
   * separate reporting give each kind its own: inline (rectangles in the page), rail (the tall unit in a side column), side
   * (the tall units in the left and right margins of a wide screen), hub (category pages). An id for one exact placement,
   * keyed by its place slug (for example 'after-the-questions'), beats the kind, and the kind beats `default`.
   */
  slots: Record<string, string>;
}

export const ADS: AdsConfig = {
  client: '',
  slots: {
    default: '',
    inline: '',
    rail: '',
    side: '',
    hub: '',
  },
};

export type AdKind = 'calc' | 'hub';
export type AdSize = 'rect' | 'rail' | 'side';

/** 'after the questions' becomes 'after-the-questions'. */
export function placeSlug(place: string): string {
  return place
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** The ad unit id for one placement, or '' when none is set (the slot then stays a placeholder). */
export function slotIdFor(config: AdsConfig, size: AdSize, kind: AdKind, place: string): string {
  const group = size === 'side' ? 'side' : size === 'rail' ? 'rail' : kind === 'hub' ? 'hub' : 'inline';
  return config.slots[placeSlug(place)] || config.slots[group] || config.slots.default || '';
}

/** A slot is live only when the publisher id and a unit id are both present. */
export function adIsLive(config: AdsConfig, slotId: string): boolean {
  return /^ca-pub-\d{10,20}$/.test(config.client) && /^\d{6,20}$/.test(slotId);
}

/**
 * Whether a slot is drawn at all. Owner decision, 30 Nov: while ads are not switched on (no publisher id, no unit id, or the
 * PUBLIC_ADS_DISABLED kill switch) nothing is drawn: no empty box, no "Advertisement" label, no reserved height.
 */
export function slotIsLive(size: AdSize, kind: AdKind, place: string): boolean {
  if (import.meta.env.PUBLIC_ADS_DISABLED === 'true') return false;
  return adIsLive(ADS, slotIdFor(ADS, size, kind, place));
}

/**
 * How many ad slots a category page earns. A hub with little on it (a calculator or two) gets none: ads there would
 * outnumber the content, which Google's publisher policies do not allow and readers do not like.
 */
export function hubAdCount(calculators: number): number {
  if (calculators >= 8) return 2;
  if (calculators >= 3) return 1;
  return 0;
}

/** Google's own certification id for AdSense in ads.txt (the fourth field is the same for every publisher). */
const ADSENSE_CERTIFICATION_ID = 'f08c47fec0942fa0';

/**
 * The text of /ads.txt. With ads off it is one comment line (a valid file that authorises no seller); with a publisher id it is
 * the one line AdSense asks for, `google.com, pub-<digits>, DIRECT, f08c47fec0942fa0`.
 */
export function adsTxt(config: AdsConfig): string {
  const id = /^ca-pub-(\d{10,20})$/.exec(config.client)?.[1];
  if (!id) return '# No ad network is switched on for opuscalculator.com.\n';
  return `google.com, pub-${id}, DIRECT, ${ADSENSE_CERTIFICATION_ID}\n`;
}
