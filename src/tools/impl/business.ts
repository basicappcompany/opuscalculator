import { BUSINESS_Y } from './batch-thirtyone';
import { BUSINESS_X } from './batch-twentysix';
import { BUSINESS_W } from './batch-twentyfive';
import { BUSINESS_V } from './batch-twentyfour';
import { BUSINESS_U } from './batch-twentythree';
import { BUSINESS_T } from './batch-twentytwo';
import { BUSINESS_S } from './batch-twentyone';
import { BUSINESS_R } from './batch-twenty';
import { BUSINESS_Q } from './batch-nineteen';
import { BUSINESS_P } from './batch-eighteen';
import { BUSINESS_O } from './batch-seventeen';
import { BUSINESS_N } from './batch-sixteen';
import { BUSINESS_M } from './batch-fifteen';
import { BUSINESS_L } from './batch-fourteen';
import { BUSINESS_K } from './batch-thirteen';
import { BUSINESS_J } from './batch-twelve';
import { BUSINESS_I } from './batch-eleven';
import { BUSINESS_H } from './batch-ten';
import { BUSINESS_G } from './batch-nine';
import { BUSINESS_F } from './batch-eight';
import { BUSINESS_E } from './batch-seven';
import { BUSINESS_D } from './batch-six';
import { BUSINESS_C } from './batch-five';
import { BUSINESS_B } from './batch-three';
import { D } from '../../lib/decimal';
import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const T = makeTool('business');
const code = (value: string, label: string, rows = 8): Block => text(value, { label, mono: true, rows });
const lines = (s: string): string[] =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
const money = (d: InstanceType<typeof D>, symbol: string): string => {
  const [int, frac] = d.toFixed(2).split('.');
  return `${symbol}${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${frac}`;
};
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const BUSINESS: ReturnType<typeof T>[] = [
  T({
    slug: 'invoice-generator',
    name: 'Invoice Generator',
    title: 'Invoice Generator: Make a Simple Invoice With Totals',
    desc: 'Create a simple text invoice with line items, tax and a total using exact decimal maths. Copy it into an email or document. Runs in your browser.',
    lead: 'List your items and get a clean invoice with line totals, tax and a grand total.',
    about:
      'Enter one line per item as description, quantity and unit price. Each line total, the subtotal, the tax and the grand total are worked out with exact decimal arithmetic, so a column of prices adds up to the cent. The result is plain text you can paste into an email or a document. Nothing is stored, and nothing you type leaves your device.',
    steps: ['Fill in who the invoice is from and to.', 'List the items as description, quantity, price.', 'Copy the invoice.'],
    faq: [
      [
        'How do I write an item line?',
        'Type the description, then the quantity, then the unit price, separated by commas, such as Design work, 10, 85.50. The description may contain spaces.',
      ],
      [
        'Is the tax calculated on the subtotal?',
        'Yes. Tax is the tax rate applied to the subtotal of all lines. For items with different rates, make a separate invoice or adjust the prices.',
      ],
      [
        'Is this a legal invoice?',
        'It holds the usual details, but legal requirements differ by country and may need a tax number, a sequential invoice number and payment terms. Check your local rules.',
      ],
      ['Are my details saved?', 'No. Everything stays in the page and disappears when you close it, so keep a copy of the invoice you want to send.'],
    ],
    fields: [
      f.text('from', 'From', 'Studio North Ltd, 12 High Street, Leeds'),
      f.text('to', 'Bill to', 'Acme Corp, 5 Market Square, York'),
      f.text('number', 'Invoice number', 'INV-0001'),
      f.text('date', 'Invoice date', '2026-12-06'),
      f.area('items', 'Items (description, quantity, price)', 'Design work, 10, 85.50\nHosting, 1, 120', { rows: 5 }),
      f.num('tax', 'Tax rate (%)', 20, { min: 0, max: 100, step: 0.5 }),
      f.text('symbol', 'Currency symbol', '$'),
    ],
    run: (v) => {
      const rows: string[][] = [];
      let sub = new D(0);
      for (const l of lines(v.items)) {
        const parts = l.split(',').map((x) => x.trim());
        if (parts.length < 3) return [msg('error', `Line "${l}" needs a description, a quantity and a price separated by commas.`)];
        const price = parts[parts.length - 1];
        const qty = parts[parts.length - 2];
        if (!/^\d+(\.\d+)?$/.test(qty) || !/^\d+(\.\d+)?$/.test(price)) return [msg('error', `Quantity and price must be numbers in: ${l}`)];
        const total = new D(qty).times(price);
        sub = sub.plus(total);
        rows.push([parts.slice(0, -2).join(', '), qty, money(new D(price), v.symbol), money(total, v.symbol)]);
      }
      if (!rows.length) return [msg('info', 'Add at least one item line.')];
      const rate = new D(Number.isFinite(Number(v.tax)) ? v.tax || '0' : '0');
      const tax = sub.times(rate).div(100).toDecimalPlaces(2);
      const grand = sub.plus(tax);
      const head = `INVOICE ${v.number}\nDate: ${v.date}\nFrom: ${v.from}\nBill to: ${v.to}\n`;
      const body = rows.map((r) => `${r[0]} | ${r[1]} x ${r[2]} = ${r[3]}`).join('\n');
      const foot = `\nSubtotal: ${money(sub, v.symbol)}\nTax (${rate.toString()}%): ${money(tax, v.symbol)}\nTOTAL DUE: ${money(grand, v.symbol)}`;
      return [
        stats(['Subtotal', money(sub, v.symbol)], [`Tax (${rate.toString()}%)`, money(tax, v.symbol)], ['Total', money(grand, v.symbol)]),
        { kind: 'table', head: ['Item', 'Qty', 'Price', 'Line total'], rows },
        text(`${head}\n${body}\n${foot}`, { label: 'Invoice text', mono: true, rows: 12 }),
      ];
    },
    checks: [
      { includes: ['Subtotal: $975.00', 'Tax (20%): $195.00', 'Total: $1,170.00', 'Design work\t10\t$85.50\t$855.00', 'TOTAL DUE: $1,170.00'] },
      { values: { items: 'Widget, 3, 0.10\nGadget, 1, 0.20', tax: '0' }, includes: ['Subtotal: $0.50'] },
      { values: { items: 'bad line' }, includes: ['needs a description'] },
    ],
    wave: 1,
    keywords: ['free invoice maker'],
    related: ['utm-link-builder', 'meta-tag-generator'],
    relatedCalculators: ['vat-calculator', 'sales-tax-calculator'],
  }),
  T({
    slug: 'utm-link-builder',
    name: 'UTM Link Builder',
    title: 'UTM Link Builder: Campaign Tracking URLs for Analytics',
    desc: 'Build a campaign link with UTM source, medium, campaign, term and content so your analytics shows where visitors came from. Free and private.',
    lead: 'Add UTM parameters to a web address so you can see which campaign brought each visitor.',
    about:
      'UTM parameters are labels added to the end of a link: source says where the visitor came from, medium the kind of channel and campaign the specific push. Analytics tools read them and group visits accordingly. Use consistent lower-case names, because a mix of Email and email shows up as two different sources.',
    steps: ['Enter the page address.', 'Fill in source, medium and campaign.', 'Copy the tagged link.'],
    faq: [
      [
        'Which parameters are required?',
        'Source, medium and campaign are the standard set. Term, for paid keywords, and content, to tell two links in one message apart, are optional.',
      ],
      [
        'Should I use capitals?',
        'Use lower case throughout. Analytics tools treat Newsletter and newsletter as different values, which splits your reports into several rows.',
      ],
      [
        'Can I tag links to my own pages from my own pages?',
        'Avoid it. Tagging internal links overwrites the real source of the visit and ruins attribution. Use UTM tags only on links from outside your site.',
      ],
      [
        'Does it keep existing query parameters?',
        'Yes. Parameters already in the address stay, and the UTM ones are added. If a UTM name already exists, it is replaced by your value.',
      ],
    ],
    fields: [
      f.text('url', 'Page address', 'https://example.com/landing'),
      f.text('source', 'Source', 'newsletter'),
      f.text('medium', 'Medium', 'email'),
      f.text('campaign', 'Campaign', 'spring_sale'),
      f.text('term', 'Term (optional)', ''),
      f.text('content', 'Content (optional)', ''),
    ],
    run: (v) => {
      let u: URL;
      try {
        u = new URL(v.url.trim());
      } catch {
        return [msg('error', 'Enter a full address that starts with https://.')];
      }
      if (!v.source.trim() || !v.medium.trim() || !v.campaign.trim()) return [msg('info', 'Fill in source, medium and campaign.')];
      for (const [k, val] of [
        ['utm_source', v.source],
        ['utm_medium', v.medium],
        ['utm_campaign', v.campaign],
        ['utm_term', v.term],
        ['utm_content', v.content],
      ])
        if (val.trim()) u.searchParams.set(k, val.trim());
      return [code(u.toString(), 'Tagged link', 4)];
    },
    checks: [
      { includes: ['https://example.com/landing?utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale'] },
      {
        values: { url: 'https://example.com/?a=1', term: 'red shoes' },
        includes: ['?a=1&utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale&utm_term=red+shoes'],
      },
      { values: { url: 'nope' }, includes: ['https://'] },
    ],
    wave: 1,
    related: ['query-string-parser', 'url-encoder'],
  }),
  T({
    slug: 'mailto-link-generator',
    name: 'Mailto Link Generator',
    title: 'Mailto Link Generator: Email Links With Subject and Body',
    desc: 'Create a mailto link that opens an email with the recipient, subject, body, cc and bcc already filled in. Free, private and instant.',
    lead: 'Build a link that opens a ready-written email when a visitor clicks it.',
    about:
      "A mailto link opens the visitor's email program with the fields you chose already filled in. Spaces and line breaks in the subject and body are encoded for you so the link works in every browser. You also get the HTML anchor tag to paste into a page. Publishing an address on a page can attract spam, so consider a contact form.",
    steps: ['Fill in the address, subject and body.', 'Copy the link or the HTML.', 'Test it by clicking.'],
    faq: [
      [
        'How do I add more than one recipient?',
        'Separate addresses with commas in the To, Cc or Bcc box. The link lists them in the format email programs expect.',
      ],
      [
        'Why are there %20 and %0A in the link?',
        'They stand for a space and a line break. The tool encodes them so the subject and body arrive exactly as you wrote them.',
      ],
      [
        'Does it work with Gmail in the browser?',
        'It opens whichever program your device uses for email. If a webmail site is not set as the handler, the click may open a desktop app or do nothing.',
      ],
      [
        'Is it safe to publish an email address?',
        'Bots collect addresses from web pages and send spam to them. Use a dedicated address for public pages, or a form, to keep your main inbox clean.',
      ],
    ],
    fields: [
      f.text('to', 'To', 'ana@example.com'),
      f.text('subject', 'Subject', 'Hello there'),
      f.area('body', 'Message', 'Line 1\nLine 2', { rows: 4 }),
      f.text('cc', 'Cc (optional)', ''),
      f.text('bcc', 'Bcc (optional)', ''),
    ],
    run: (v) => {
      const q = [
        ['subject', v.subject],
        ['body', v.body],
        ['cc', v.cc],
        ['bcc', v.bcc],
      ]
        .filter(([, x]) => x.trim())
        .map(([k, x]) => `${k}=${encodeURIComponent(x).replace(/%2C/g, ',').replace(/%40/g, '@')}`);
      const link = `mailto:${v.to.trim()}${q.length ? `?${q.join('&')}` : ''}`;
      return [code(link, 'Link', 3), code(`<a href="${esc(link)}">Email us</a>`, 'HTML', 3)];
    },
    checks: [
      {
        includes: [
          'mailto:ana@example.com?subject=Hello%20there&body=Line%201%0ALine%202',
          '<a href="mailto:ana@example.com?subject=Hello%20there&amp;body=Line%201%0ALine%202">Email us</a>',
        ],
      },
      { values: { subject: '', body: '' }, includes: ['mailto:ana@example.com'] },
    ],
    related: ['whatsapp-link-generator', 'url-encoder'],
  }),
  T({
    slug: 'meta-tag-generator',
    name: 'Meta Tag Generator',
    title: 'Meta Tag Generator: Title, Description and Open Graph Tags',
    desc: 'Generate the HTML meta tags for a page: title, description, canonical, Open Graph and Twitter card tags, with length checks. Free and private.',
    lead: "Fill in a page's title and description and get the meta tags for search results and social sharing.",
    about:
      'The title and description tags shape how a page appears in search results, and the Open Graph and Twitter tags control the card shown when it is shared. The tool writes them all, escaping quotes for you, and checks the lengths against the usual limits so that text is not cut off. Paste the result into the head of your page.',
    steps: ['Enter the title, description and address.', 'Check the length counts.', 'Paste the tags into your page head.'],
    faq: [
      ['How long should a title be?', 'About 50 to 60 characters, or roughly 600 pixels. Search engines cut longer titles short and may rewrite them.'],
      [
        'How long should a description be?',
        'Around 120 to 160 characters. It does not change rankings directly, but a clear one earns more clicks on the results page.',
      ],
      [
        'What are Open Graph tags?',
        'Tags that control the title, description and image when a link is shared on social networks and chat apps. Without them each service guesses.',
      ],
      ['What size should the image be?', 'About 1200 by 630 pixels is the usual choice, which works across most networks and shows well as a large card.'],
    ],
    fields: [
      f.text('title', 'Page title', 'Free Online Calculators | Example'),
      f.area('desc', 'Description', 'Fast, free calculators for money, health and maths, with the working shown.', { rows: 3 }),
      f.text('url', 'Page address', 'https://example.com/'),
      f.text('image', 'Share image address (optional)', 'https://example.com/share.png'),
      f.text('site', 'Site name', 'Example'),
    ],
    run: (v) => {
      const tags = [
        `<title>${esc(v.title)}</title>`,
        `<meta name="description" content="${esc(v.desc)}">`,
        v.url ? `<link rel="canonical" href="${esc(v.url)}">` : '',
        '<meta property="og:type" content="website">',
        `<meta property="og:title" content="${esc(v.title)}">`,
        `<meta property="og:description" content="${esc(v.desc)}">`,
        v.url ? `<meta property="og:url" content="${esc(v.url)}">` : '',
        v.site ? `<meta property="og:site_name" content="${esc(v.site)}">` : '',
        v.image ? `<meta property="og:image" content="${esc(v.image)}">` : '',
        `<meta name="twitter:card" content="${v.image ? 'summary_large_image' : 'summary'}">`,
        `<meta name="twitter:title" content="${esc(v.title)}">`,
        `<meta name="twitter:description" content="${esc(v.desc)}">`,
      ].filter(Boolean);
      const tl = [...v.title].length;
      const dl = [...v.desc.replace(/\s+/g, ' ').trim()].length;
      return [
        stats(
          ['Title length', `${tl} characters${tl > 60 ? ' (may be cut off)' : ''}`],
          ['Description length', `${dl} characters${dl > 160 ? ' (may be cut off)' : dl < 70 ? ' (short)' : ''}`],
        ),
        code(tags.join('\n'), 'HTML', 12),
      ];
    },
    checks: [
      {
        includes: [
          'Title length: 33 characters',
          'Description length: 75 characters',
          '<title>Free Online Calculators | Example</title>',
          '<meta property="og:image" content="https://example.com/share.png">',
          'summary_large_image',
        ],
      },
      { values: { image: '', title: 'A "quoted" title' }, includes: ['A &quot;quoted&quot; title', 'content="summary"'] },
    ],
    related: ['robots-txt-generator', 'sitemap-xml-generator'],
  }),
  T({
    slug: 'robots-txt-generator',
    name: 'Robots.txt Generator',
    title: 'Robots.txt Generator: Allow and Block Crawlers Correctly',
    desc: 'Generate a robots.txt file with the user agents, disallowed paths and sitemap address you choose. Free, private and instant.',
    lead: 'Write a robots.txt that tells search crawlers what to skip and where your sitemap is.',
    about:
      'A robots.txt file sits at the root of a site and asks crawlers which paths to leave alone. Enter the paths to block, one per line, and the address of your sitemap. It is a request, not a lock: well-behaved crawlers follow it, but it does not hide pages from people and must not be used to protect private data.',
    steps: ['Choose the crawler and list the paths to block.', 'Add your sitemap address.', 'Save the text as robots.txt in your site root.'],
    faq: [
      [
        'Does robots.txt stop a page being indexed?',
        'Not reliably. A blocked page can still appear in results if other sites link to it. To keep a page out, use a noindex tag and let crawlers read it.',
      ],
      ['Where does the file go?', 'At the top level of the domain, for example https://example.com/robots.txt. A copy in a subfolder is ignored by crawlers.'],
      [
        'Is it a security measure?',
        'No. The file is public, so listing a private path in it advertises that the path exists. Protect private areas with a login.',
      ],
      [
        'What does User-agent: * mean?',
        'The rules below apply to every crawler. You can add separate blocks for named crawlers when you want different rules for them.',
      ],
    ],
    fields: [
      f.text('agent', 'Crawler', '*', { hint: '* means all crawlers' }),
      f.area('block', 'Paths to block (one per line)', '/admin/\n/cart/', { rows: 4 }),
      f.area('allow', 'Paths to allow (optional)', '', { rows: 2 }),
      f.text('sitemap', 'Sitemap address', 'https://example.com/sitemap.xml'),
    ],
    run: (v) => {
      const out = [
        `User-agent: ${v.agent.trim() || '*'}`,
        ...lines(v.allow).map((p) => `Allow: ${p}`),
        ...(lines(v.block).length ? lines(v.block).map((p) => `Disallow: ${p}`) : ['Disallow:']),
        ...(v.sitemap.trim() ? ['', `Sitemap: ${v.sitemap.trim()}`] : []),
      ];
      return [{ ...(code(out.join('\n'), 'robots.txt', 8) as Extract<Block, { kind: 'text' }>), download: { name: 'robots.txt', type: 'text/plain' } }];
    },
    checks: [
      { includes: ['User-agent: *\nDisallow: /admin/\nDisallow: /cart/\n\nSitemap: https://example.com/sitemap.xml'] },
      { values: { block: '', sitemap: '' }, includes: ['User-agent: *\nDisallow:'] },
    ],
    related: ['sitemap-xml-generator', 'meta-tag-generator'],
  }),
  T({
    slug: 'sitemap-xml-generator',
    name: 'Sitemap XML Generator',
    title: 'Sitemap XML Generator: Build a Sitemap From a URL List',
    desc: 'Turn a list of page addresses into a valid sitemap.xml with an optional last modified date. Runs in your browser and nothing is uploaded.',
    lead: 'Paste your page addresses and get a sitemap.xml file you can submit to search engines.',
    about:
      'A sitemap lists the pages you want search engines to find. Paste one address per line and the tool writes the XML in the standard format, escaping special characters and skipping lines that are not full addresses. An optional date marks when the pages last changed. Upload the file to your site and submit it in Search Console.',
    steps: ['Paste your page addresses.', 'Add a date if you want one.', 'Save the XML as sitemap.xml and submit it.'],
    faq: [
      [
        'How many URLs can one sitemap hold?',
        'Up to 50,000 addresses and 50 MB uncompressed. Larger sites split the list into several files and list those in a sitemap index.',
      ],
      ['Do I need priority and change frequency?', 'No. Google ignores both. The address, and a truthful last modified date, are the only fields that help.'],
      [
        'Which addresses belong in it?',
        'Only pages you want indexed, with the final address: no redirects, no blocked or noindex pages, and the same host and protocol as your canonical.',
      ],
      [
        'How does a search engine find the sitemap?',
        'Submit it in Search Console and list it in robots.txt with a Sitemap line. Both are standard and take a minute.',
      ],
    ],
    fields: [
      f.area('urls', 'Page addresses (one per line)', 'https://example.com/\nhttps://example.com/about\nhttps://example.com/contact?x=1&y=2', { rows: 6 }),
      f.text('date', 'Last modified (optional)', '2026-12-06', { hint: 'Year-month-day' }),
    ],
    run: (v) => {
      const urls = [...new Set(lines(v.urls))];
      const good = urls.filter((u) => /^https?:\/\/\S+$/.test(u));
      if (!good.length) return [msg('error', 'Add at least one full address that starts with https://.')];
      const mod = /^\d{4}-\d{2}-\d{2}$/.test(v.date.trim()) ? `\n    <lastmod>${v.date.trim()}</lastmod>` : '';
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${good.map((u) => `  <url>\n    <loc>${esc(u).replace(/&quot;/g, '%22')}</loc>${mod}\n  </url>`).join('\n')}\n</urlset>`;
      return [
        stats(['Addresses', `${good.length}`], ['Skipped', `${urls.length - good.length}`]),
        { ...(code(xml, 'sitemap.xml', 14) as Extract<Block, { kind: 'text' }>), download: { name: 'sitemap.xml', type: 'application/xml' } },
      ];
    },
    checks: [
      {
        includes: [
          'Addresses: 3',
          'Skipped: 0',
          '<loc>https://example.com/about</loc>',
          '<lastmod>2026-12-06</lastmod>',
          '<loc>https://example.com/contact?x=1&amp;y=2</loc>',
        ],
      },
      { values: { urls: 'not a url' }, includes: ['at least one full address'] },
    ],
    related: ['robots-txt-generator', 'meta-tag-generator'],
  }),
];

export default [
  ...BUSINESS,
  ...BUSINESS_B,
  ...BUSINESS_C,
  ...BUSINESS_D,
  ...BUSINESS_E,
  ...BUSINESS_F,
  ...BUSINESS_G,
  ...BUSINESS_H,
  ...BUSINESS_I,
  ...BUSINESS_J,
  ...BUSINESS_K,
  ...BUSINESS_L,
  ...BUSINESS_M,
  ...BUSINESS_N,
  ...BUSINESS_O,
  ...BUSINESS_P,
  ...BUSINESS_Q,
  ...BUSINESS_R,
  ...BUSINESS_S,
  ...BUSINESS_T,
  ...BUSINESS_U,
  ...BUSINESS_V,
  ...BUSINESS_W,
  ...BUSINESS_X,
  ...BUSINESS_Y,
];
