import type { APIRoute } from 'astro';
import { ADS, adsTxt } from '../config/ads';

// The IAB ads.txt file AdSense asks for at the site root. It reads the same config as the ad slots, so filling in the
// publisher id in src/config/ads.ts publishes the right line with no other edit. While ads are off it is a single comment.
export const GET: APIRoute = () => new Response(adsTxt(ADS), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
