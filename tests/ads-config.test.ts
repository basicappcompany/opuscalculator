import { describe, expect, it } from 'vitest';
import { ADS, adIsLive, adsTxt, hubAdCount, placeSlug, slotIdFor, slotIsLive, type AdsConfig } from '../src/config/ads';

const live: AdsConfig = {
  client: 'ca-pub-1234567890123456',
  slots: { default: '1000000001', inline: '1000000002', rail: '1000000003', side: '1000000004', hub: '1000000005', 'after-the-questions': '1000000006' },
};

describe('ad configuration (plug and play)', () => {
  it('ships switched off: no publisher id, so no slot is drawn at all', () => {
    expect(ADS.client).toBe('');
    expect(slotIsLive('rect', 'calc', 'below the calculator')).toBe(false);
    expect(slotIsLive('side', 'calc', 'left margin')).toBe(false);
    expect(slotIsLive('rect', 'hub', 'below the calculator list')).toBe(false);
    expect(adIsLive(ADS, slotIdFor(ADS, 'rect', 'calc', 'below the calculator'))).toBe(false);
  });

  it('picks the unit id by exact place, then by kind, then the default', () => {
    expect(slotIdFor(live, 'rect', 'calc', 'after the questions')).toBe('1000000006');
    expect(slotIdFor(live, 'rect', 'calc', 'below the calculator')).toBe('1000000002');
    expect(slotIdFor(live, 'rail', 'calc', 'side column')).toBe('1000000003');
    expect(slotIdFor(live, 'side', 'calc', 'left margin')).toBe('1000000004');
    expect(slotIdFor(live, 'rect', 'hub', 'below the calculator list')).toBe('1000000005');
    expect(slotIdFor({ client: live.client, slots: { default: '1000000001' } }, 'side', 'calc', 'left margin')).toBe('1000000001');
    expect(slotIdFor({ client: live.client, slots: {} }, 'rect', 'calc', 'x')).toBe('');
  });

  it('is live only with a well-formed publisher id and a numeric unit id', () => {
    expect(adIsLive(live, '1000000002')).toBe(true);
    expect(adIsLive(live, '')).toBe(false);
    expect(adIsLive({ client: 'pub-123', slots: {} }, '1000000002')).toBe(false);
    expect(adIsLive({ client: 'ca-pub-1234567890123456', slots: {} }, 'abc')).toBe(false);
  });

  it('slugs a place name', () => {
    expect(placeSlug('after the questions')).toBe('after-the-questions');
    expect(placeSlug('Left margin')).toBe('left-margin');
  });

  it('a category page earns ads only when it has enough on it', () => {
    expect(hubAdCount(0)).toBe(0);
    expect(hubAdCount(2)).toBe(0);
    expect(hubAdCount(3)).toBe(1);
    expect(hubAdCount(7)).toBe(1);
    expect(hubAdCount(8)).toBe(2);
    expect(hubAdCount(200)).toBe(2);
  });
});

describe('ads.txt', () => {
  it('is a single comment while ads are off', () => {
    expect(adsTxt(ADS)).toBe('# No ad network is switched on for opuscalculator.com.\n');
  });
  it('is the one AdSense line once a publisher id is set', () => {
    expect(adsTxt(live)).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
    expect(adsTxt({ client: 'pub-123', slots: {} })).toMatch(/^#/);
  });
});
