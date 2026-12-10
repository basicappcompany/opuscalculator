import { D, type Dec } from '../../lib/decimal';
import { f, msg, stats, text } from '../engine';
import type { Block } from '../types';
import { makeTool } from './tool-helper';

const BIZ = makeTool('business');
const doc = (value: string, label: string, rows = 14): Block => text(value, { label, mono: true, rows });

const group = (intPart: string): string => intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const money = (d: Dec, sym: string): string => {
  const neg = d.isNegative() && !d.isZero();
  const [i, fr] = d.abs().toFixed(2).split('.');
  return `${neg ? '-' : ''}${sym}${group(i)}.${fr}`;
};
const NUM = /^\d+(\.\d+)?$/;
const rate = (s: string): Dec => new D(NUM.test(s.trim()) ? s.trim() : '0');
const pct = (base: Dec, r: Dec): Dec => base.times(r).div(100).toDecimalPlaces(2);
const rows = (s: string): string[] =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Lines of "description, quantity, price" where the description may hold commas. */
function priced(src: string): { desc: string; qty: Dec; price: Dec; total: Dec }[] | string {
  const out: { desc: string; qty: Dec; price: Dec; total: Dec }[] = [];
  for (const line of rows(src)) {
    const p = line.split(',').map((x) => x.trim());
    if (p.length < 3) return `The line "${line}" needs a description, a quantity and a price separated by commas.`;
    const price = p[p.length - 1];
    const qty = p[p.length - 2];
    if (!NUM.test(qty) || !NUM.test(price)) return `The quantity and price must be plain numbers in: ${line}`;
    out.push({ desc: p.slice(0, -2).join(', '), qty: new D(qty), price: new D(price), total: new D(qty).times(price) });
  }
  return out.length ? out : 'Add at least one item line.';
}

const isoDate = (s: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]) ? d : null;
};
const iso = (d: Date): string => d.toISOString().slice(0, 10);

const pad = (cols: string[][]): string => {
  const w = cols[0].map((_, c) => Math.max(...cols.map((r) => r[c].length)));
  return cols.map((r) => r.map((cell, c) => (c === 0 ? cell.padEnd(w[c]) : cell.padStart(w[c]))).join('  ')).join('\n');
};

// ---------------------------------------------------------------------------------------------------------------
// Amount in words
// ---------------------------------------------------------------------------------------------------------------
const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', ' thousand', ' million', ' billion', ' trillion'];
const below1000 = (n: number): string => {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
  const r = n % 100;
  if (r > 0) parts.push(r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? `-${ONES[r % 10]}` : ''}`);
  return parts.join(' ');
};
const words = (n: bigint): string => {
  if (n === 0n) return 'zero';
  const groups: string[] = [];
  let rest = n;
  for (let i = 0; rest > 0n; i++) {
    const chunk = Number(rest % 1000n);
    if (chunk) groups.unshift(`${below1000(chunk)}${SCALES[i]}`);
    rest /= 1000n;
  }
  return groups.join(' ');
};
const CURRENCIES: Record<string, [string, string, string, string]> = {
  usd: ['dollar', 'dollars', 'cent', 'cents'],
  gbp: ['pound', 'pounds', 'penny', 'pence'],
  eur: ['euro', 'euros', 'cent', 'cents'],
  inr: ['rupee', 'rupees', 'paisa', 'paise'],
};
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const BUSINESS_Y = [
  BIZ({
    slug: 'receipt-generator',
    name: 'Receipt Generator',
    title: 'Receipt Generator: Make a Sales Receipt With Tax and Change',
    desc: 'Make a simple sales receipt from your items with tax, the payment method and the change due, worked out to the cent. Copy it as text. Private.',
    lead: 'List what was sold, add the tax rate and the cash given, and get a finished receipt.',
    about:
      'A receipt tells a customer what they bought and what they paid. List each item as a description, a quantity and a price, set the tax rate, and the tool adds up the lines, works out the tax and the total, and for a cash sale subtracts the total from the cash given to show the change. All sums use exact decimals, so the cents are always right, and the receipt comes out as plain text you can paste anywhere.',
    steps: [
      'Enter the shop name, receipt number and date.',
      'List the items, one per line, as description, quantity, price.',
      'Choose how it was paid, enter the cash given if any, and copy the receipt.',
    ],
    faq: [
      [
        'How is the change worked out?',
        'For a cash sale it is the cash given minus the total, to the cent. If the cash given is less than the total the tool says so, instead of showing a negative change.',
      ],
      [
        'Is the tax added to each line?',
        'No. The tax rate is applied once to the subtotal of all lines and rounded to the cent, which is how most tills print it. Prices that already include tax should be entered with a tax rate of zero.',
      ],
      [
        'Can I print the receipt?',
        'Copy the text and paste it into a document or an email, then print from there. The tool does not store the receipt, so keep your own copy of anything you hand out.',
      ],
      [
        'Is a receipt the same as an invoice?',
        'No. An invoice asks for payment that is still due, while a receipt confirms that payment has been made. For a bill to be paid later, use the invoice generator instead.',
      ],
    ],
    fields: [
      f.text('shop', 'Shop name', 'Corner Cafe'),
      f.text('no', 'Receipt number', 'R-1042'),
      f.text('date', 'Date', '2026-12-10'),
      f.area('items', 'Items (description, quantity, price)', 'Coffee, 2, 3.50\nBlueberry muffin, 1, 2.75', { rows: 5 }),
      f.num('tax', 'Tax rate (%)', 8, { min: 0, max: 100, step: 0.5 }),
      f.text('sym', 'Currency symbol', '$'),
      f.select('pay', 'Paid by', 'Cash', [
        ['Cash', 'Cash'],
        ['Card', 'Card'],
        ['Other', 'Other'],
      ]),
      f.num('given', 'Cash given (cash sales)', 20, { min: 0, step: 0.01 }),
    ],
    run: (v) => {
      const items = priced(v.items);
      if (typeof items === 'string') return [msg('error', items)];
      const sub = items.reduce((s, i) => s.plus(i.total), new D(0));
      const tax = pct(sub, rate(v.tax));
      const total = sub.plus(tax);
      const given = rate(v.given);
      const cash = v.pay === 'Cash';
      if (cash && given.lt(total)) return [msg('error', `The cash given, ${money(given, v.sym)}, is less than the total of ${money(total, v.sym)}.`)];
      const change = given.minus(total);
      const lines = pad(items.map((i) => [i.desc, `${i.qty} x ${money(i.price, v.sym)}`, money(i.total, v.sym)]));
      const out =
        `${v.shop}\nReceipt ${v.no}   ${v.date}\n${'-'.repeat(36)}\n${lines}\n${'-'.repeat(36)}\n` +
        `Subtotal: ${money(sub, v.sym)}\nTax (${rate(v.tax).toString()}%): ${money(tax, v.sym)}\nTOTAL: ${money(total, v.sym)}\n` +
        `Paid by ${v.pay}${cash ? `: ${money(given, v.sym)}\nChange: ${money(change, v.sym)}` : ''}\nThank you!`;
      return [
        stats(
          ['Subtotal', money(sub, v.sym)],
          ['Tax', money(tax, v.sym)],
          ['Total', money(total, v.sym)],
          ...(cash ? [['Change', money(change, v.sym)] as [string, string]] : []),
        ),
        doc(out, 'Receipt'),
      ];
    },
    checks: [
      { includes: ['Subtotal: $9.75', 'Tax: $0.78', 'Total: $10.53', 'Change: $9.47', 'Paid by Cash: $20.00'] },
      { values: { pay: 'Card' }, includes: ['Paid by Card', 'Total: $10.53'] },
      { values: { given: '5' }, includes: ['is less than the total'] },
      { values: { items: 'Tea, x, 2' }, includes: ['plain numbers'] },
    ],
    related: ['invoice-generator', 'quote-generator', 'add-tax-to-price'],
  }),
  BIZ({
    slug: 'quote-generator',
    name: 'Quote Generator',
    title: 'Quote Generator: Price a Job With Discount, Tax and Validity',
    desc: 'Write a price quote with line items, a discount, tax, a valid-until date and your terms, all worked out to the cent. Copy it as text. Private.',
    lead: 'List the work, set a discount and tax, and get a quote with a valid-until date.',
    about:
      'A quote is an offer: it states what you will do, what it will cost and how long the price holds. Enter the items as description, quantity and price, an optional discount and the tax rate, and the tool works out the subtotal, the discount, the tax and the total with exact decimals. Give the quote date and the number of days it stays valid, and it calculates the last day the customer can accept at this price.',
    steps: [
      'Enter who the quote is from and for, its number and the date.',
      'List the items and set the discount, tax and days it stays valid.',
      'Add your terms, then copy the quote.',
    ],
    faq: [
      [
        'Is the discount taken before or after tax?',
        'Before. The discount comes off the subtotal first and the tax is then worked out on the reduced amount, which is the usual order and gives the customer the full benefit of the discount.',
      ],
      [
        'How is the valid-until date set?',
        'It is the quote date plus the number of days you choose, counted in whole calendar days. A quote dated 10 December that is valid for 30 days is good until 9 January.',
      ],
      [
        'Does accepting a quote make it binding?',
        'That depends on your country and on the wording of your terms. A quote is generally an offer, so state clearly what is included and keep the validity short. Take local advice for large jobs.',
      ],
      [
        'What if some items are taxed differently?',
        'The tool applies one rate to the whole subtotal. For mixed rates, make one quote per rate or enter prices that already include tax and set the rate to zero.',
      ],
    ],
    fields: [
      f.text('from', 'From', 'North Studio, 12 High Street, Leeds'),
      f.text('to', 'Prepared for', 'Acme Corp, 5 Market Square, York'),
      f.text('no', 'Quote number', 'Q-0231'),
      f.text('date', 'Quote date (YYYY-MM-DD)', '2026-12-10'),
      f.num('days', 'Valid for (days)', 30, { min: 1, max: 365, step: 1 }),
      f.area('items', 'Items (description, quantity, price)', 'Website design, 1, 1800\nLogo and brand sheet, 1, 400', { rows: 5 }),
      f.num('disc', 'Discount (%)', 5, { min: 0, max: 100, step: 0.5 }),
      f.num('tax', 'Tax rate (%)', 10, { min: 0, max: 100, step: 0.5 }),
      f.text('sym', 'Currency symbol', '$'),
      f.area('terms', 'Terms', '50% deposit to start work, balance on delivery.', { rows: 2 }),
    ],
    run: (v) => {
      const items = priced(v.items);
      if (typeof items === 'string') return [msg('error', items)];
      const start = isoDate(v.date);
      const days = Number(v.days);
      if (!start) return [msg('error', 'Write the quote date as year-month-day, such as 2026-12-10, and use a real date.')];
      if (!Number.isInteger(days) || days < 1 || days > 365) return [msg('error', 'Choose a validity of 1 to 365 whole days.')];
      const until = new Date(start.getTime() + days * 86400000);
      const sub = items.reduce((s, i) => s.plus(i.total), new D(0));
      const discount = pct(sub, rate(v.disc));
      const net = sub.minus(discount);
      const tax = pct(net, rate(v.tax));
      const total = net.plus(tax);
      const lines = pad(items.map((i) => [i.desc, `${i.qty} x ${money(i.price, v.sym)}`, money(i.total, v.sym)]));
      const out =
        `QUOTE ${v.no}\nDate: ${v.date}\nValid until: ${iso(until)}\nFrom: ${v.from}\nPrepared for: ${v.to}\n\n${lines}\n\n` +
        `Subtotal: ${money(sub, v.sym)}\nDiscount (${rate(v.disc).toString()}%): -${money(discount, v.sym)}\nTax (${rate(v.tax).toString()}%): ${money(tax, v.sym)}\nTOTAL: ${money(total, v.sym)}` +
        (v.terms.trim() ? `\n\nTerms: ${v.terms.trim()}` : '');
      return [
        stats(
          ['Subtotal', money(sub, v.sym)],
          ['Discount', money(discount, v.sym)],
          ['Tax', money(tax, v.sym)],
          ['Total', money(total, v.sym)],
          ['Valid until', iso(until)],
        ),
        doc(out, 'Quote'),
      ];
    },
    checks: [
      { includes: ['Subtotal: $2,200.00', 'Discount: $110.00', 'Tax: $209.00', 'Total: $2,299.00', 'Valid until: 2027-01-09'] },
      { values: { disc: '0', tax: '0' }, includes: ['Total: $2,200.00'] },
      { values: { date: '2026-02-30' }, includes: ['real date'] },
      { values: { days: '0' }, includes: ['1 to 365'] },
    ],
    related: ['invoice-generator', 'purchase-order-generator', 'discount-calculator'],
  }),
  BIZ({
    slug: 'purchase-order-generator',
    name: 'Purchase Order Generator',
    title: 'Purchase Order Generator: Order Goods With Shipping and Tax',
    desc: 'Write a purchase order for a supplier: items with quantities and unit prices, shipping, tax and the delivery date, totalled to the cent. Private.',
    lead: 'List the goods you want to buy, add shipping and tax, and get a purchase order.',
    about:
      'A purchase order is the buyer’s written request to a supplier to deliver goods at agreed prices. It fixes what is ordered, in what quantity, at what unit price and by when, so both sides can later match the invoice against it. Enter the buyer, the supplier, the order and delivery dates and the items, add shipping and tax, and the tool totals the order with exact decimals and lays it out as a text document.',
    steps: [
      'Enter the buyer, the supplier, the PO number and the dates.',
      'List the items as description, quantity, unit price and add shipping and tax.',
      'Copy the order and send it to the supplier.',
    ],
    faq: [
      [
        'Is tax charged on the shipping too?',
        'In this tool the tax rate applies to the goods only. Some places tax delivery as well, so if yours does, add the shipping to an item line instead of the shipping box.',
      ],
      [
        'Why does the purchase order have its own number?',
        'The number lets both sides refer to the order in later emails and on the supplier’s invoice. Matching the invoice to the order and the delivery is how a company avoids paying twice or for goods never received.',
      ],
      [
        'Is a purchase order a contract?',
        'Once the supplier accepts it, it usually forms the agreement for that order, so check that prices, quantities and the delivery date are right before you send it.',
      ],
      [
        'What is the difference from a quote?',
        'A quote is the supplier’s offer of a price. A purchase order is the buyer’s order, normally placed after a quote has been accepted, and it should quote the same prices.',
      ],
    ],
    fields: [
      f.text('buyer', 'Buyer', 'Corner Cafe Ltd, 8 Mill Lane, Bath'),
      f.text('supplier', 'Supplier', 'Western Paper Supplies, Unit 4, Bristol'),
      f.text('no', 'PO number', 'PO-2026-077'),
      f.text('date', 'Order date', '2026-12-10'),
      f.text('due', 'Delivery needed by', '2026-12-20'),
      f.area('items', 'Items (description, quantity, unit price)', 'A4 paper (box of 5 reams), 20, 21.40\nToner cartridge, 4, 64.90', { rows: 5 }),
      f.num('ship', 'Shipping', 15, { min: 0, step: 0.01 }),
      f.num('tax', 'Tax rate on goods (%)', 8, { min: 0, max: 100, step: 0.5 }),
      f.text('sym', 'Currency symbol', '$'),
    ],
    run: (v) => {
      const items = priced(v.items);
      if (typeof items === 'string') return [msg('error', items)];
      const sub = items.reduce((s, i) => s.plus(i.total), new D(0));
      const ship = rate(v.ship);
      const tax = pct(sub, rate(v.tax));
      const total = sub.plus(ship).plus(tax);
      const lines = pad([['Item', 'Qty x unit price', 'Amount'], ...items.map((i) => [i.desc, `${i.qty} x ${money(i.price, v.sym)}`, money(i.total, v.sym)])]);
      const out =
        `PURCHASE ORDER ${v.no}\nOrder date: ${v.date}\nDeliver by: ${v.due}\nBuyer: ${v.buyer}\nSupplier: ${v.supplier}\n\n${lines}\n\n` +
        `Goods: ${money(sub, v.sym)}\nShipping: ${money(ship, v.sym)}\nTax (${rate(v.tax).toString()}% on goods): ${money(tax, v.sym)}\nORDER TOTAL: ${money(total, v.sym)}`;
      return [
        stats(['Goods', money(sub, v.sym)], ['Shipping', money(ship, v.sym)], ['Tax', money(tax, v.sym)], ['Order total', money(total, v.sym)]),
        doc(out, 'Purchase order'),
      ];
    },
    checks: [
      { includes: ['Goods: $687.60', 'Shipping: $15.00', 'Tax: $55.01', 'Order total: $757.61', 'Deliver by: 2026-12-20'] },
      { values: { ship: '0', tax: '0' }, includes: ['Order total: $687.60'] },
      { values: { items: 'Pens' }, includes: ['needs a description'] },
    ],
    related: ['quote-generator', 'invoice-generator', 'packing-slip-generator'],
  }),
  BIZ({
    slug: 'packing-slip-generator',
    name: 'Packing Slip Generator',
    title: 'Packing Slip Generator: List What Is in the Parcel',
    desc: 'Make a packing slip for a shipment: ship-to address, order number, carrier and items with quantities, plus total units and weight. Private and free.',
    lead: 'List the items in the parcel and get a packing slip with unit and weight totals.',
    about:
      'A packing slip goes inside the parcel and tells the receiver what should be in it. Unlike an invoice it shows no prices, only the items and how many of each. List each item with its quantity and, if you want a weight total, the weight of one unit. The tool lays the slip out as text and adds up the units and the shipment weight, which is handy for checking the carrier’s label.',
    steps: [
      'Enter where it ships from and to, the order number, date and carrier.',
      'List the items as description, quantity and, optionally, unit weight.',
      'Copy the slip and print it for the parcel.',
    ],
    faq: [
      [
        'Why does a packing slip show no prices?',
        'The receiver may be a gift recipient or a warehouse that has no need to see them. Keeping prices off the slip also avoids confusion with the invoice, which is sent separately.',
      ],
      [
        'Is the weight required?',
        'No. A line with only a description and a quantity is fine. The weight total adds up only the lines that give a unit weight and tells you how many lines were left out.',
      ],
      [
        'Which weight unit should I choose?',
        'Use the unit your carrier asks for. The tool does not convert between kilograms and pounds, it only labels the totals, so enter the unit weights in the unit you select.',
      ],
      [
        'Do quantities have to be whole numbers?',
        'Yes, because a packing slip counts items in the box. If you sell by length or volume, enter the number of rolls or containers instead.',
      ],
    ],
    fields: [
      f.text('from', 'Ship from', 'Corner Cafe, 8 Mill Lane, Bath'),
      f.text('to', 'Ship to', 'Maya Patel, 14 Orchard Road, Cardiff'),
      f.text('no', 'Order number', 'ORD-5531'),
      f.text('date', 'Ship date', '2026-12-10'),
      f.text('carrier', 'Carrier', 'Royal Mail Tracked 48'),
      f.area('items', 'Items (description, quantity, unit weight optional)', 'Ceramic mug, 6, 0.4\nTea sampler box, 2, 0.8\nGift card, 1', { rows: 5 }),
      f.select('unit', 'Weight unit', 'kg', [
        ['kg', 'kilograms'],
        ['lb', 'pounds'],
      ]),
    ],
    run: (v) => {
      const out: { desc: string; qty: number; w: Dec | null }[] = [];
      for (const line of rows(v.items)) {
        const p = line.split(',').map((x) => x.trim());
        let w: Dec | null = null;
        let q = p[p.length - 1];
        let n = p.length - 1;
        if (p.length >= 3 && NUM.test(p[p.length - 1]) && /^\d+$/.test(p[p.length - 2])) {
          w = new D(p[p.length - 1]);
          q = p[p.length - 2];
          n = p.length - 2;
        }
        if (n < 1 || !/^\d+$/.test(q) || Number(q) < 1)
          return [msg('error', `The line "${line}" needs a description and a whole-number quantity, then an optional unit weight.`)];
        out.push({ desc: p.slice(0, n).join(', '), qty: Number(q), w });
      }
      if (!out.length) return [msg('error', 'Add at least one item line.')];
      const units = out.reduce((s, i) => s + i.qty, 0);
      const weighed = out.filter((i) => i.w);
      const weight = weighed.reduce((s, i) => s.plus((i.w as Dec).times(i.qty)), new D(0));
      const missing = out.length - weighed.length;
      const lines = pad([['Item', 'Qty', `Weight (${v.unit})`], ...out.map((i) => [i.desc, String(i.qty), i.w ? (i.w as Dec).times(i.qty).toFixed(2) : '-'])]);
      const slip =
        `PACKING SLIP\nOrder: ${v.no}\nShip date: ${v.date}\nCarrier: ${v.carrier}\nFrom: ${v.from}\nShip to: ${v.to}\n\n${lines}\n\n` +
        `Lines: ${out.length}   Units: ${units}   Weight: ${weight.toFixed(2)} ${v.unit}${missing ? ` (${missing} without a weight)` : ''}`;
      return [
        stats(
          ['Lines', String(out.length)],
          ['Units', String(units)],
          ['Weight', `${weight.toFixed(2)} ${v.unit}`],
          ['Lines without a weight', String(missing)],
        ),
        doc(slip, 'Packing slip'),
      ];
    },
    checks: [
      { includes: ['Lines: 3', 'Units: 9', 'Weight: 4.00 kg', 'Lines without a weight: 1', 'Ship date: 2026-12-10'] },
      { values: { items: 'Poster, 2' }, includes: ['Units: 2', 'Weight: 0.00 kg'] },
      { values: { items: 'Poster, 0' }, includes: ['whole-number quantity'] },
      { values: { items: '' }, includes: ['at least one item'] },
    ],
    related: ['purchase-order-generator', 'invoice-generator', 'media-file-size-estimator'],
  }),
  BIZ({
    slug: 'credit-note-generator',
    name: 'Credit Note Generator',
    title: 'Credit Note Generator: Refund or Reduce an Invoice',
    desc: 'Write a credit note for goods returned or an invoice error: the invoice it relates to, the reason, the items credited and the tax. Private.',
    lead: 'Enter the invoice you are correcting and what you are crediting, and get a credit note.',
    about:
      'A credit note is the document that reduces what a customer owes, or entitles them to a refund, after an invoice has already been issued. Perhaps goods came back, a price was wrong or a service was not delivered. Enter the invoice number, the reason and the items being credited, and the tool works out the credited amount, the tax that goes with it and the total, shown as a negative amount so it reads as a reduction.',
    steps: [
      'Enter who issued it, the customer, the credit note number and date.',
      'Enter the original invoice number and the reason for the credit.',
      'List the items credited, set the tax rate and copy the note.',
    ],
    faq: [
      [
        'Why are the amounts negative?',
        'A credit note reduces the amount owed, so the figures are written with a minus sign. The customer deducts the credit total from the original invoice or receives it as a refund.',
      ],
      [
        'Do I credit the tax as well?',
        'Usually yes. If you charged tax on the original sale, the credit note returns the matching tax, which is why the tool applies the rate to the credited subtotal. Your tax office may require it to be shown.',
      ],
      [
        'Can I credit only part of an invoice?',
        'Yes. List only the items, quantities or hours being credited, for example two returned hours out of ten, and the note covers just that part.',
      ],
      [
        'Should a credit note have its own number?',
        'Yes. Give it a number in its own series or following your invoices, and always quote the original invoice number, so your records and the customer’s can be matched later.',
      ],
    ],
    fields: [
      f.text('from', 'Issued by', 'North Studio, 12 High Street, Leeds'),
      f.text('to', 'Customer', 'Acme Corp, 5 Market Square, York'),
      f.text('no', 'Credit note number', 'CN-0007'),
      f.text('date', 'Date', '2026-12-10'),
      f.text('inv', 'Original invoice number', 'INV-0001'),
      f.text('why', 'Reason', 'Two hours billed in error'),
      f.area('items', 'Items credited (description, quantity, price)', 'Design work (billed in error), 2, 85.50', { rows: 4 }),
      f.num('tax', 'Tax rate (%)', 20, { min: 0, max: 100, step: 0.5 }),
      f.text('sym', 'Currency symbol', '$'),
    ],
    run: (v) => {
      const items = priced(v.items);
      if (typeof items === 'string') return [msg('error', items)];
      const sub = items.reduce((s, i) => s.plus(i.total), new D(0));
      const tax = pct(sub, rate(v.tax));
      const total = sub.plus(tax);
      const neg = (d: Dec): string => money(d.negated(), v.sym);
      const lines = pad(items.map((i) => [i.desc, `${i.qty} x ${money(i.price, v.sym)}`, neg(i.total)]));
      const out =
        `CREDIT NOTE ${v.no}\nDate: ${v.date}\nRelates to invoice: ${v.inv}\nReason: ${v.why}\nIssued by: ${v.from}\nCustomer: ${v.to}\n\n${lines}\n\n` +
        `Credit subtotal: ${neg(sub)}\nTax (${rate(v.tax).toString()}%): ${neg(tax)}\nCREDIT TOTAL: ${neg(total)}`;
      return [
        stats(['Credit subtotal', neg(sub)], ['Tax credited', neg(tax)], ['Credit total', neg(total)], ['Reduces invoice', v.inv]),
        doc(out, 'Credit note'),
      ];
    },
    checks: [
      { includes: ['Credit subtotal: -$171.00', 'Tax credited: -$34.20', 'Credit total: -$205.20', 'Reduces invoice: INV-0001'] },
      { values: { tax: '0' }, includes: ['Credit total: -$171.00'] },
      { values: { items: 'Nothing' }, includes: ['needs a description'] },
    ],
    related: ['invoice-generator', 'late-fee-calculator', 'receipt-generator'],
  }),
  BIZ({
    slug: 'expense-report-generator',
    name: 'Expense Report Generator',
    title: 'Expense Report Generator: Totals by Category and Amount Owed',
    desc: 'Turn a list of expenses into a report with totals by category, the grand total and what the employee is owed after any advance. Private and free.',
    lead: 'Paste your expenses as date, category, description and amount to get a report with totals.',
    about:
      'An expense report lists what an employee spent for work so the company can pay it back. Enter one line per expense with its date, category, description and amount, and the tool groups them by category, adds up each group and the grand total, and subtracts any advance you were already given. The result is the amount you are owed, or the amount you must return if the advance was larger than your spending.',
    steps: [
      'Enter the employee name and the period covered.',
      'List each expense as date, category, description, amount, and enter any advance received.',
      'Check the totals by category and copy the report.',
    ],
    faq: [
      [
        'How should I write each expense?',
        'Use four parts separated by commas: the date as year-month-day, a one-word category, a description, and the amount last. The description may itself contain commas.',
      ],
      [
        'What happens to an advance?',
        'It is subtracted from the grand total. If you spent more than the advance you are owed the difference, and if you spent less the report shows the amount to return to the company.',
      ],
      [
        'Do I need the receipts?',
        'Most employers and tax authorities want a receipt for each claim, so keep them and attach them to the report. This tool lists the amounts only and does not store or check receipts.',
      ],
      [
        'Are the categories fixed?',
        'No. Use any single word you like, such as Travel or Meals, and spell it the same way each time, because the tool groups lines whose categories match exactly, ignoring capital letters.',
      ],
    ],
    fields: [
      f.text('who', 'Employee', 'Sam Okoye'),
      f.text('period', 'Period', 'November 2026'),
      f.area(
        'items',
        'Expenses (date, category, description, amount)',
        '2026-11-03, Travel, Train to client, 84.20\n2026-11-03, Meals, Lunch with client, 31.50\n2026-11-12, Travel, Taxi, 18.00\n2026-11-20, Supplies, Printer paper, 22.30',
        { rows: 6 },
      ),
      f.num('adv', 'Advance already received', 50, { min: 0, step: 0.01 }),
      f.text('sym', 'Currency symbol', '$'),
    ],
    run: (v) => {
      const per = new Map<string, Dec>();
      const table: string[][] = [];
      let total = new D(0);
      for (const line of rows(v.items)) {
        const p = line.split(',').map((x) => x.trim());
        if (p.length < 4 || !isoDate(p[0]) || !NUM.test(p[p.length - 1]) || p[1] === '')
          return [msg('error', `The line "${line}" needs a real date such as 2026-11-03, a category, a description and an amount.`)];
        const amt = new D(p[p.length - 1]);
        const cat = p[1].charAt(0).toUpperCase() + p[1].slice(1).toLowerCase();
        per.set(cat, (per.get(cat) ?? new D(0)).plus(amt));
        total = total.plus(amt);
        table.push([p[0], cat, p.slice(2, -1).join(', '), money(amt, v.sym)]);
      }
      if (!table.length) return [msg('error', 'Add at least one expense line.')];
      const adv = rate(v.adv);
      const owed = total.minus(adv);
      const cats = [...per.entries()].sort((a, b) => a[0].localeCompare(b[0]));
      const report =
        `EXPENSE REPORT\nEmployee: ${v.who}\nPeriod: ${v.period}\n\n${pad(table)}\n\nBy category:\n${pad(cats.map(([c, d]) => [c, money(d, v.sym)]))}\n\n` +
        `Total expenses: ${money(total, v.sym)}\nLess advance: ${money(adv, v.sym)}\n${owed.isNegative() ? 'TO RETURN TO COMPANY' : 'OWED TO EMPLOYEE'}: ${money(owed.abs(), v.sym)}`;
      return [
        stats(
          ['Total expenses', money(total, v.sym)],
          ['Advance', money(adv, v.sym)],
          [owed.isNegative() ? 'To return' : 'Owed to employee', money(owed.abs(), v.sym)],
          ['Categories', String(cats.length)],
        ),
        { kind: 'table', head: ['Category', 'Total'], rows: cats.map(([c, d]) => [c, money(d, v.sym)]) },
        doc(report, 'Expense report', 18),
      ];
    },
    checks: [
      { includes: ['Total expenses: $156.00', 'Owed to employee: $106.00', 'Categories: 3', 'Travel\t$102.20', 'Meals\t$31.50'] },
      { values: { adv: '200' }, includes: ['To return: $44.00'] },
      { values: { items: '2026-13-01, Travel, Cab, 5' }, includes: ['real date'] },
      { values: { items: '' }, includes: ['at least one expense'] },
    ],
    related: ['invoice-generator', 'bill-splitter', 'receipt-generator'],
  }),
  BIZ({
    slug: 'amount-in-words-converter',
    name: 'Amount in Words Converter',
    title: 'Amount in Words: Write a Cheque Amount With Cents',
    desc: 'Write a money amount in words, with dollars, pounds, euros or rupees and the cents, in both full words and the cheque form with a fraction. Private.',
    lead: 'Enter an amount such as 1234.56 to get it in words as written on a cheque.',
    about:
      'Cheques and formal documents write the amount in words as well as in figures, so that a changed digit cannot alter the sum. Enter the amount with up to two decimal places and choose a currency, and the tool writes the whole units in words and the cents either as words or as a fraction of one hundred, which is the form most cheques use. It handles amounts up to nine hundred ninety-nine trillion.',
    steps: ['Type the amount with up to two decimal places.', 'Choose the currency.', 'Copy the full-words or the cheque form.'],
    faq: [
      [
        'What is the cheque form?',
        'It writes the cents as a fraction of one hundred after the words, such as one thousand two hundred thirty-four and 56/100 dollars. The fraction leaves no space for anyone to add words.',
      ],
      [
        'Why only two decimal places?',
        'Money has no smaller unit than the cent or its equivalent, so an amount with three decimals is more likely a typing slip. The tool asks you to round it instead of guessing which way.',
      ],
      [
        'How is one dollar written?',
        'The unit name is singular for exactly one, so 1.01 is one dollar and one cent, while 2.02 is two dollars and two cents. Pounds use pence, and rupees use paise.',
      ],
      [
        'How is this different from the number to words tool?',
        'That tool writes whole numbers only. This one reads decimals, names the currency and its cents, and gives the fraction form that cheques require.',
      ],
    ],
    fields: [
      f.text('a', 'Amount', '1234.56'),
      f.select('cur', 'Currency', 'usd', [
        ['usd', 'US dollars and cents'],
        ['gbp', 'Pounds and pence'],
        ['eur', 'Euros and cents'],
        ['inr', 'Rupees and paise'],
      ]),
    ],
    run: (v) => {
      const raw = v.a.replace(/[,\s_]/g, '').replace(/^[$£€₹]/, '');
      if (!/^\d+(\.\d{1,2})?$/.test(raw)) return [msg('error', 'Enter an amount of zero or more with at most two decimal places, such as 1234.56.')];
      const [ip, fp = ''] = raw.split('.');
      if (ip.length > 15) return [msg('error', 'That amount is too big. This tool converts up to 15 digits before the decimal point.')];
      const [u1, un, c1, cn] = CURRENCIES[v.cur] ?? CURRENCIES.usd;
      const units = BigInt(ip);
      const cents = Number(fp.padEnd(2, '0') || '0');
      const unitText = `${words(units)} ${units === 1n ? u1 : un}`;
      const centText = `${words(BigInt(cents))} ${cents === 1 ? c1 : cn}`;
      const full = cents === 0 ? unitText : units === 0n ? centText : `${unitText} and ${centText}`;
      const cheque = `${words(units)} and ${String(cents).padStart(2, '0')}/100 ${units === 1n ? u1 : un}`;
      return [
        text(upper(full), { label: 'In full words', rows: 3 }),
        text(upper(cheque), { label: 'Cheque form', rows: 3 }),
        stats(['Figures', `${group(ip)}.${String(cents).padStart(2, '0')}`]),
      ];
    },
    checks: [
      {
        includes: [
          'One thousand two hundred thirty-four dollars and fifty-six cents',
          'One thousand two hundred thirty-four and 56/100 dollars',
          'Figures: 1,234.56',
        ],
      },
      { values: { a: '1.01' }, includes: ['One dollar and one cent'] },
      { values: { a: '0.05' }, includes: ['Five cents', 'Zero and 05/100 dollars'] },
      { values: { a: '2', cur: 'gbp' }, includes: ['Two pounds'] },
      { values: { a: '1.234' }, includes: ['at most two decimal places'] },
      { values: { a: '1000000000000000' }, includes: ['too big'] },
    ],
    related: ['number-to-words', 'invoice-generator', 'receipt-generator'],
  }),
];
