import { absoluteUrl, breadcrumbList, PUBLISHER, type Crumb } from '../lib/seo';
import type { ToolSpec } from './types';

/** Structured data for a tool page: the app, its questions and its breadcrumb. Same publisher as the calculators. */
export function toolJsonLd(tool: ToolSpec, path: string, crumbs: readonly Crumb[]) {
  const url = absoluteUrl(path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: tool.h1,
        description: tool.metaDescription,
        url,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript for live results; the default result is in the page HTML.',
        isAccessibleForFree: true,
        inLanguage: 'en',
        publisher: PUBLISHER,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: tool.faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      },
      { '@id': `${url}#breadcrumb`, ...breadcrumbList(crumbs) },
    ],
  };
}
