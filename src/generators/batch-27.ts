import { numberField, selectField } from '../lib/calc-utils';
import { D, ONE, ZERO, toD, type Dec } from '../lib/decimal';
import { fmtFixed, fmtNumber } from '../lib/format';
import { defineCalculator, type Spec } from '../lib/spec';
import { rows, varied } from '../lib/spec-helpers';
import type { CalculatorConfig } from '../lib/types';

/**
 * Catalog batch 27 (geometry, trigonometry, algebra, number theory, vectors and matrices): textbook formulas with no
 * rate tables and no jurisdiction rules. Solid shapes (hemisphere, ellipsoid, cone frustum, rectangular pyramid,
 * regular tetrahedron), coordinate geometry (circle equation, circle through three points, triangle centres,
 * quadrilateral from coordinates), trigonometry (six functions, inverse functions, reference angle, double and half
 * angle, polar coordinates, angle units), algebra (complex numbers, vertex form, two-variable systems, polygonal
 * numbers), number theory (extended Euclid, modular inverse and power, Collatz, digital root, Pythagorean triples,
 * neighbouring primes) and vectors and matrices (cross product, projection, 2 by 2 matrix, 3 by 3 determinant).
 * Exact decimal or BigInt arithmetic. Tier 3, so none is live until the cohort gate opens.
 */

const num = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max }),
});
const whole = (name: string, label: string, def: number, min: number, max: number) => ({
  name,
  label,
  type: 'number' as const,
  default: def,
  min,
  max,
  validator: numberField({ min, max, integer: true }),
});
const sel = (name: string, label: string, def: string, options: [string, string][]) => ({
  name,
  label,
  type: 'select' as const,
  default: def,
  unitOptions: options.map(([value, text]) => ({ value, label: text })),
  validator: selectField(options.map(([value]) => value) as [string, ...string[]]),
});
const out = (name: string, label: string, highlight = false) => ({ name, label, format: 'text' as const, ...(highlight ? { highlight: true } : {}) });
const say = (keys: string[], message: string): Record<string, string> => Object.fromEntries(keys.map((k) => [k, message]));
const PI = D.acos(-1);
const big = (b: bigint): string => b.toLocaleString('en-US');
const bi = (x: unknown): bigint => BigInt(toD(x).toFixed(0));
const xy = (name: string, label: string, def: number) => num(name, label, def, -100000, 100000);
const comp = (name: string, label: string, def: number) => num(name, label, def, -1000000, 1000000);

/** A tiny rounding residue (from a 40-digit pi) is not a real value: show it as zero. */
const tidy = (x: Dec): Dec => (x.abs().lt('1e-15') ? ZERO : x);
const rad = (deg: Dec): Dec => deg.mul(PI).div(180);
const deg = (r: Dec): Dec => r.mul(180).div(PI);
const turnMod = (a: Dec): Dec => {
  const n = a.mod(360);
  return n.isNeg() ? n.plus(360) : n;
};
const pt = (x: Dec, y: Dec): string => `(${fmtNumber(x, 4)}, ${fmtNumber(y, 4)})`;
const vec3 = (x: Dec, y: Dec, z: Dec, f: (v: Dec) => string = (v) => fmtNumber(v, 4)): string => `(${f(x)}, ${f(y)}, ${f(z)})`;
/** Degrees, minutes and seconds with seconds to two places, rounded as a whole (59.996 s carries into the minute). */
const dms = (angle: Dec): string => {
  const h = BigInt(angle.abs().mul(360000).toFixed(0));
  const d = h / 360000n;
  const rem = h % 360000n;
  const m = rem / 6000n;
  const s = rem % 6000n;
  const sign = angle.isNeg() && h > 0n ? '-' : '';
  return `${sign}${d}° ${m}′ ${s / 100n}.${String(s % 100n).padStart(2, '0')}″`;
};
/** (x - h)^2, or x^2 when the centre sits on the axis. */
const shifted = (v: string, c: Dec): string => (c.isZero() ? `${v}²` : `(${v} ${c.gt(0) ? '-' : '+'} ${fmtNumber(c.abs(), 4)})²`);
const lin = (c: Dec, v: string): string => (c.isZero() ? '' : ` ${c.gt(0) ? '+' : '-'} ${c.abs().eq(1) ? v : `${fmtNumber(c.abs(), 4)}${v}`}`);
const konst = (c: Dec): string => (c.abs().lt('1e-12') ? '' : ` ${c.gt(0) ? '+' : '-'} ${fmtNumber(c.abs(), 4)}`);
const generalForm = (h: Dec, k: Dec, r2: Dec): string => `x² + y²${lin(h.mul(-2), 'x')}${lin(k.mul(-2), 'y')}${konst(h.pow(2).plus(k.pow(2)).minus(r2))} = 0`;
const orient = (ax: Dec, ay: Dec, bx: Dec, by: Dec, cx: Dec, cy: Dec): number =>
  bx
    .minus(ax)
    .mul(cy.minus(ay))
    .minus(by.minus(ay).mul(cx.minus(ax)))
    .cmp(0);

// ---- Number theory helpers (BigInt only)
const gcdBig = (a: bigint, b: bigint): bigint => {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
};
const smallestFactor = (n: bigint): bigint => {
  if (n % 2n === 0n) return 2n;
  if (n % 3n === 0n) return 3n;
  for (let p = 5n; p * p <= n; p += 6n) {
    if (n % p === 0n) return p;
    if (n % (p + 2n) === 0n) return p + 2n;
  }
  return n;
};
const isPrimeBig = (n: bigint): boolean => n >= 2n && smallestFactor(n) === n;
const totient = (m: bigint): bigint => {
  let r = m;
  let x = m;
  for (let p = 2n; p * p <= x; p++) {
    if (x % p === 0n) {
      while (x % p === 0n) x /= p;
      r -= r / p;
    }
  }
  if (x > 1n) r -= r / x;
  return r;
};
const modPow = (b: bigint, e: bigint, m: bigint): bigint => {
  let result = 1n % m;
  let base = b % m;
  let k = e;
  while (k > 0n) {
    if (k & 1n) result = (result * base) % m;
    base = (base * base) % m;
    k >>= 1n;
  }
  return result;
};
const POLYGON_NAMES: Record<number, string> = {
  3: 'triangular',
  4: 'square',
  5: 'pentagonal',
  6: 'hexagonal',
  7: 'heptagonal',
  8: 'octagonal',
  9: 'nonagonal',
  10: 'decagonal',
  11: 'hendecagonal',
  12: 'dodecagonal',
};

export const SPECS: Spec[] = [
  // ---------------------------------------------------------------- solid shapes
  {
    slug: 'hemisphere-volume-surface-area-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Solid shapes',
    title: 'Hemisphere Volume and Surface Area Calculator',
    h1: 'Hemisphere Volume and Surface Area Calculator',
    metaDescription: 'Get the volume, curved surface, total surface and litre capacity of a half sphere from its radius.',
    about:
      'A hemisphere is half of a ball cut along a great circle: think of a dome, a mixing bowl or a rounded tank end. Everything about it follows from the radius. The curved part is half the sphere surface, the flat lid is a full circle, and the space inside is two thirds of the cylinder that would just contain it. Supply the radius in centimetres and read off the cubic size, both surfaces and the capacity in litres.',
    inputs: [num('r', 'Radius (cm)', 7.5, 0.01, 100000)],
    outputs: [
      out('vol', 'Volume (cm3)', true),
      out('curved', 'Curved surface (cm2)'),
      out('total', 'Total surface with the flat lid (cm2)'),
      out('litres', 'Capacity (litres)'),
    ],
    calculate: (i) => {
      const r = toD(i.r);
      const vol = PI.mul(2).div(3).mul(r.pow(3));
      return {
        vol: fmtFixed(vol, 2),
        curved: fmtFixed(PI.mul(2).mul(r.pow(2)), 2),
        total: fmtFixed(PI.mul(3).mul(r.pow(2)), 2),
        litres: fmtFixed(vol.div(1000), 3),
      };
    },
    formulaDescription:
      'Volume = 2/3 × π × r³. Curved surface = 2 × π × r². Total surface = 3 × π × r², because the flat lid adds π × r². One litre is 1,000 cm3.',
    formulaLatex: 'V = \\dfrac{2}{3}\\pi r^{3}',
    workedExample:
      'A bowl of radius 7.5 cm holds 2/3 × π × 421.875 = 883.57 cm3, which is 0.884 litres. Its curved shell measures 353.43 cm2 and the shell plus the flat rim circle measures 530.14 cm2.',
    faq: [
      {
        question: 'How does a hemisphere relate to a full sphere?',
        answer: 'Its volume is exactly half the sphere volume, and its curved surface is half the sphere surface. The lid is the only extra area.',
      },
      {
        question: 'What if I only know the diameter?',
        answer: 'Halve the diameter first. Because the volume depends on the cube of the radius, using the diameter by mistake makes it eight times too big.',
      },
      {
        question: 'Is the capacity the same as the volume?',
        answer: 'For the inside of a thin bowl, yes. Use the inner radius, and convert cm3 to litres by dividing by 1,000.',
      },
    ],
    scenarios: varied('hemisphere-volume-surface-area-calculator', 7, [{ name: 'r', lo: 2, hi: 190, step: 0.5 }], [], (v) => `dome r ${v.r}`),
    introOutputs: ['litres'],
    relatedSlugs: ['volume-calculator', 'ellipsoid-volume-calculator', 'cone-surface-area-calculator'],
    checks: [
      { inputs: {}, expect: { vol: '883.57', curved: '353.43', total: '530.14', litres: '0.884' } },
      { inputs: { r: 1 }, expect: { vol: '2.09', curved: '6.28', total: '9.42', litres: '0.002' } },
      { inputs: { r: 12.4 }, expect: { vol: '3,993.22', curved: '966.10', total: '1,449.15', litres: '3.993' } },
      { inputs: { r: 0.35 }, expect: { vol: '0.09', curved: '0.77', total: '1.15', litres: '0.000' } },
      { inputs: { r: 250 }, expect: { vol: '32,724,923.47', curved: '392,699.08', total: '589,048.62', litres: '32,724.923' } },
    ],
  },
  {
    slug: 'ellipsoid-volume-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Solid shapes',
    title: 'Ellipsoid Volume Calculator from Three Semi-Axes',
    h1: 'Ellipsoid Volume Calculator',
    metaDescription: 'Find the volume of an ellipsoid from its three semi-axes, with the bounding box and the radius of the sphere that holds the same amount.',
    about:
      'An ellipsoid is a sphere stretched or squashed independently along three perpendicular directions, the shape of an egg-like pebble, a rugby ball or a planet that bulges at the equator. Its capacity multiplies the three semi-axes together and scales by four thirds of pi. Give the semi-axes, which are half the full widths. The page reports the volume, the box that would just enclose it, and the equal-volume sphere radius.',
    inputs: [num('a', 'Semi-axis a (cm)', 12, 0.001, 100000), num('b', 'Semi-axis b (cm)', 8, 0.001, 100000), num('c', 'Semi-axis c (cm)', 5, 0.001, 100000)],
    outputs: [
      out('vol', 'Volume (cm3)', true),
      out('box', 'Enclosing box (cm3)'),
      out('rad', 'Equal-volume sphere radius (cm)'),
      out('dia', 'Equal-volume sphere diameter (cm)'),
    ],
    calculate: (i) => {
      const prod = toD(i.a).mul(toD(i.b)).mul(toD(i.c));
      const eq = prod.cbrt();
      return { vol: fmtFixed(PI.mul(4).div(3).mul(prod), 2), box: fmtFixed(prod.mul(8), 2), rad: fmtFixed(eq, 3), dia: fmtFixed(eq.mul(2), 3) };
    },
    formulaDescription:
      'Volume = 4/3 × π × a × b × c. The enclosing box is 8abc, so an ellipsoid always fills π/6 (about 52.36 percent) of it. The equal-volume sphere has radius (abc)^(1/3).',
    formulaLatex: 'V = \\dfrac{4}{3}\\pi\\,abc',
    workedExample:
      'Semi-axes of 12, 8 and 5 cm give abc = 480 and a volume of 4/3 × π × 480 = 2,010.62 cm3. The box around it holds 3,840 cm3, and a ball of the same capacity has radius 7.830 cm.',
    faq: [
      {
        question: 'What happens when two semi-axes are equal?',
        answer: 'The shape turns into a spheroid, flattened like a lentil or elongated like a cigar. With all three equal it is a sphere.',
      },
      {
        question: 'Why is the filled fraction of the box always the same?',
        answer: 'Stretching a sphere scales its volume and its bounding cube by exactly the same factor, so the ratio stays at π/6.',
      },
      {
        question: 'Is there a simple formula for the surface?',
        answer: 'Not for a general ellipsoid: it needs elliptic integrals, so this page sticks to volume.',
      },
    ],
    scenarios: varied(
      'ellipsoid-volume-calculator',
      7,
      [
        { name: 'a', lo: 6, hi: 140, step: 0.5 },
        { name: 'b', lo: 3, hi: 90, step: 0.5 },
        { name: 'c', lo: 1, hi: 40, step: 0.5 },
      ],
      [],
      (v) => `${v.a} x ${v.b} x ${v.c}`,
    ),
    introOutputs: ['vol'],
    relatedSlugs: ['volume-calculator', 'ellipse-area-perimeter-calculator', 'hemisphere-volume-surface-area-calculator'],
    checks: [
      { inputs: {}, expect: { vol: '2,010.62', box: '3,840.00', rad: '7.830', dia: '15.659' } },
      { inputs: { a: 5, b: 5, c: 5 }, expect: { vol: '523.60', box: '1,000.00', rad: '5.000', dia: '10.000' } },
      { inputs: { a: 30, b: 2.5, c: 14 }, expect: { vol: '4,398.23', box: '8,400.00', rad: '10.164', dia: '20.328' } },
      { inputs: { a: 0.4, b: 0.9, c: 1.6 }, expect: { vol: '2.41', box: '4.61', rad: '0.832', dia: '1.664' } },
    ],
  },
  {
    slug: 'frustum-of-a-cone-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Solid shapes',
    title: 'Frustum of a Cone Calculator: Volume, Slant Height and Surface',
    h1: 'Frustum of a Cone Calculator',
    metaDescription: 'Calculate the volume, slant height, side area and total surface of a truncated cone from its two radii and its height.',
    about:
      'A frustum is what remains of a cone after the pointed top is sliced off parallel to the base: a bucket, a lampshade, a paper cup or a concrete pier footing. It has two circular faces of different size joined by a sloping side. Give the bottom radius, the top radius and the vertical height. The page works out the slant length of the side, the enclosed volume, the area of the sloping wall and the area including both circles.',
    inputs: [num('r1', 'Bottom radius (cm)', 9, 0, 100000), num('r2', 'Top radius (cm)', 4, 0, 100000), num('h', 'Height (cm)', 12, 0.01, 100000)],
    outputs: [
      out('vol', 'Volume (cm3)', true),
      out('slant', 'Slant height (cm)'),
      out('lateral', 'Side wall area (cm2)'),
      out('total', 'Surface including both circles (cm2)'),
    ],
    calculate: (i) => {
      const r1 = toD(i.r1);
      const r2 = toD(i.r2);
      const h = toD(i.h);
      const slant = h.pow(2).plus(r1.minus(r2).pow(2)).sqrt();
      const lateral = PI.mul(r1.plus(r2)).mul(slant);
      return {
        vol: fmtFixed(
          PI.mul(h)
            .div(3)
            .mul(r1.pow(2).plus(r1.mul(r2)).plus(r2.pow(2))),
          2,
        ),
        slant: fmtFixed(slant, 2),
        lateral: fmtFixed(lateral, 2),
        total: fmtFixed(lateral.plus(PI.mul(r1.pow(2).plus(r2.pow(2)))), 2),
      };
    },
    formulaDescription:
      'Slant s = √(h² + (R − r)²). Volume = π × h ÷ 3 × (R² + R × r + r²). Side wall = π × (R + r) × s. Total surface = side wall + π × (R² + r²).',
    formulaLatex: 'V = \\dfrac{\\pi h}{3}\\,(R^{2} + Rr + r^{2})',
    workedExample:
      'With R = 9, r = 4 and h = 12, the slant is √(144 + 25) = 13. The volume is π × 4 × 133 = 1,671.33 cm3, the wall is π × 13 × 13 = 530.93 cm2 and adding the two circles gives 835.66 cm2.',
    faq: [
      {
        question: 'What if the top radius is zero?',
        answer: 'The frustum becomes a complete cone, and the total surface then counts only the base disc and the sloping wall.',
      },
      {
        question: 'What if both radii are equal?',
        answer: 'You have a cylinder: the slant equals the height and the volume is π × r² × h.',
      },
      {
        question: 'Is the height measured along the side?',
        answer:
          'No. Height is the straight vertical distance between the two circles. The tilted length along the wall is the slant height, which the page returns.',
      },
    ],
    scenarios: varied(
      'frustum-of-a-cone-calculator',
      7,
      [
        { name: 'r1', lo: 5, hi: 80, step: 0.5 },
        { name: 'r2', lo: 1, hi: 4.5, step: 0.5 },
        { name: 'h', lo: 3, hi: 70, step: 0.5 },
      ],
      [],
      (v) => `radii ${v.r1}/${v.r2} tall ${v.h}`,
    ),
    introOutputs: ['total'],
    relatedSlugs: ['cone-surface-area-calculator', 'cylinder-surface-area-calculator', 'volume-calculator'],
    checks: [
      { inputs: {}, expect: { vol: '1,671.33', slant: '13.00', lateral: '530.93', total: '835.66' } },
      { inputs: { r1: 6, r2: 0, h: 8 }, expect: { vol: '301.59', slant: '10.00', lateral: '188.50', total: '301.59' } },
      { inputs: { r1: 5, r2: 5, h: 10 }, expect: { vol: '785.40', slant: '10.00', lateral: '314.16', total: '471.24' } },
      { inputs: { r1: 14.5, r2: 3.2, h: 7.75 }, expect: { vol: '2,166.02', slant: '13.70', lateral: '761.93', total: '1,454.62' } },
    ],
  },
  {
    slug: 'rectangular-pyramid-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Solid shapes',
    title: 'Rectangular Pyramid Calculator: Volume, Faces and Edge Length',
    h1: 'Rectangular Pyramid Calculator',
    metaDescription: 'Work out the volume, sloping face area, total surface and slanted edge of a pyramid with a rectangular base centred under the apex.',
    about:
      'A right rectangular pyramid stands on a rectangle with its tip directly above the centre, so it has two pairs of matching triangular faces. The two pairs lean at different angles when the base is not square. Enter the base length and width plus the vertical height. The page gives the volume, the combined area of the four triangles, the surface including the base, and how long each corner edge runs from base corner to apex.',
    inputs: [num('l', 'Base length (cm)', 16, 0.01, 100000), num('w', 'Base width (cm)', 12, 0.01, 100000), num('h', 'Height (cm)', 8, 0.01, 100000)],
    outputs: [
      out('vol', 'Volume (cm3)', true),
      out('lateral', 'Area of the four triangles (cm2)'),
      out('total', 'Total surface (cm2)'),
      out('edge', 'Corner edge length (cm)'),
    ],
    calculate: (i) => {
      const l = toD(i.l);
      const w = toD(i.w);
      const h = toD(i.h);
      const onLength = h.pow(2).plus(w.div(2).pow(2)).sqrt();
      const onWidth = h.pow(2).plus(l.div(2).pow(2)).sqrt();
      const lateral = l.mul(onLength).plus(w.mul(onWidth));
      return {
        vol: fmtFixed(l.mul(w).mul(h).div(3), 2),
        lateral: fmtFixed(lateral, 2),
        total: fmtFixed(lateral.plus(l.mul(w)), 2),
        edge: fmtFixed(h.pow(2).plus(l.div(2).pow(2)).plus(w.div(2).pow(2)).sqrt(), 2),
      };
    },
    formulaDescription:
      'Volume = l × w × h ÷ 3. The two triangle pairs have heights √(h² + (w ÷ 2)²) on the length sides and √(h² + (l ÷ 2)²) on the width sides, so the four faces total l × s1 + w × s2. Corner edge = √(h² + (l ÷ 2)² + (w ÷ 2)²).',
    formulaLatex: 'V = \\dfrac{l\\,w\\,h}{3}',
    workedExample:
      'A 16 by 12 base with height 8 has volume 16 × 12 × 8 ÷ 3 = 512 cm3. The face heights are 10 and 11.31, so the four triangles cover 16 × 10 + 12 × 11.31 = 295.76 cm2, the total is 487.76 cm2 and each corner edge is 12.81 cm.',
    faq: [
      {
        question: 'Why divide the box volume by three?',
        answer: 'Three identical pyramids fit together to make a box of the same base and height, a classic result that holds for any pyramid or cone.',
      },
      {
        question: 'What if the base is a square?',
        answer: 'Set length and width equal. The two pairs of faces then match and the shape is a square pyramid like those of Giza.',
      },
      {
        question: 'Does the apex have to sit over the centre?',
        answer: 'For this page, yes. An off-centre apex still has the same volume but its faces need different heights.',
      },
    ],
    scenarios: varied(
      'rectangular-pyramid-calculator',
      7,
      [
        { name: 'l', lo: 6, hi: 150, step: 0.5 },
        { name: 'w', lo: 3, hi: 90, step: 0.5 },
        { name: 'h', lo: 2, hi: 120, step: 0.5 },
      ],
      [],
      (v) => `base ${v.l} by ${v.w}, apex ${v.h}`,
    ),
    introOutputs: ['edge'],
    relatedSlugs: ['volume-calculator', 'regular-tetrahedron-calculator', 'frustum-of-a-cone-calculator'],
    checks: [
      { inputs: {}, expect: { vol: '512.00', lateral: '295.76', total: '487.76', edge: '12.81' } },
      { inputs: { l: 10, w: 10, h: 12 }, expect: { vol: '400.00', lateral: '260.00', total: '360.00', edge: '13.93' } },
      { inputs: { l: 7.5, w: 3, h: 20 }, expect: { vol: '150.00', lateral: '211.47', total: '233.97', edge: '20.40' } },
      { inputs: { l: 40, w: 25, h: 3.5 }, expect: { vol: '1,166.67', lateral: '1,026.83', total: '2,026.83', edge: '23.84' } },
    ],
  },
  {
    slug: 'regular-tetrahedron-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Solid shapes',
    title: 'Regular Tetrahedron Calculator from Edge Length',
    h1: 'Regular Tetrahedron Calculator',
    metaDescription:
      'From one edge of a regular tetrahedron, find the volume, surface area, height and the radii of the sphere around it and the sphere inside it.',
    about:
      'The regular tetrahedron is the simplest Platonic solid: four equilateral triangles meeting three at each corner. A single edge length fixes every other dimension, including the volume, the surface, the vertical height from apex to base and the two special spheres that touch it, one through all four corners and one tangent to all four faces. Type the edge length and the page returns all five measurements together, so a model builder or a student can check every dimension of the solid at once.',
    inputs: [num('a', 'Edge length (cm)', 9, 0.001, 100000)],
    outputs: [
      out('vol', 'Volume (cm3)', true),
      out('area', 'Surface area (cm2)'),
      out('height', 'Height (cm)'),
      out('circ', 'Circumsphere radius (cm)'),
      out('insp', 'Inscribed sphere radius (cm)'),
    ],
    calculate: (i) => {
      const a = toD(i.a);
      return {
        vol: fmtFixed(a.pow(3).mul(D(2).sqrt()).div(12), 2),
        area: fmtFixed(D(3).sqrt().mul(a.pow(2)), 2),
        height: fmtFixed(a.mul(D(2).div(3).sqrt()), 2),
        circ: fmtFixed(a.mul(D(6).sqrt()).div(4), 3),
        insp: fmtFixed(a.mul(D(6).sqrt()).div(12), 3),
      };
    },
    formulaDescription:
      'Volume = a³ × √2 ÷ 12. Surface = √3 × a². Height = a × √(2 ÷ 3). Circumsphere radius = a × √6 ÷ 4. Inscribed sphere radius = a × √6 ÷ 12, exactly one third of the circumradius.',
    formulaLatex: 'V = \\dfrac{a^{3}\\sqrt{2}}{12}',
    workedExample:
      'An edge of 9 cm gives a volume of 729 × 1.41421 ÷ 12 = 85.91 cm3 and a surface of 1.73205 × 81 = 140.30 cm2. The apex stands 7.35 cm above the base, and the two spheres have radii 5.511 and 1.837 cm.',
    faq: [
      {
        question: 'Is the pyramid on a triangle the same thing?',
        answer: 'Only when all six edges match. Any triangular pyramid is a tetrahedron, but the regular one has equal edges and four equilateral faces.',
      },
      {
        question: 'Why is the inscribed radius a third of the circumradius?',
        answer:
          'The centre sits one quarter of the way up from each face, so the inner sphere reaches one quarter of the height and the outer one three quarters.',
      },
      {
        question: 'Can I give the volume and get the edge back?',
        answer: 'Rearrange to a = (12V ÷ √2)^(1/3). This page goes from the edge only.',
      },
    ],
    scenarios: varied('regular-tetrahedron-calculator', 7, [{ name: 'a', lo: 2, hi: 150, step: 0.25 }], [], (v) => `edge ${v.a}`),
    introOutputs: ['circ'],
    relatedSlugs: ['rectangular-pyramid-calculator', 'equilateral-triangle-calculator', 'volume-calculator'],
    checks: [
      { inputs: {}, expect: { vol: '85.91', area: '140.30', height: '7.35', circ: '5.511', insp: '1.837' } },
      { inputs: { a: 1 }, expect: { vol: '0.12', area: '1.73', height: '0.82', circ: '0.612', insp: '0.204' } },
      { inputs: { a: 6.5 }, expect: { vol: '32.36', area: '73.18', height: '5.31', circ: '3.980', insp: '1.327' } },
      { inputs: { a: 120 }, expect: { vol: '203,646.75', area: '24,941.53', height: '97.98', circ: '73.485', insp: '24.495' } },
    ],
  },

  // ---------------------------------------------------------------- coordinate geometry
  {
    slug: 'circle-equation-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Coordinate geometry',
    title: 'Circle Equation Calculator: Standard and General Form',
    h1: 'Circle Equation Calculator',
    metaDescription: 'Turn a centre and radius into the standard and general equations of a circle, with its area and circumference.',
    about:
      'On a coordinate grid a circle is every point at one fixed distance from a centre. Writing that distance condition out gives the centred form, easy to read, and multiplying it out gives the expanded form with x and y squared, which is how it often appears in exam questions. Provide the centre coordinates and the radius. Both equations appear together with the enclosed area and the length of the boundary.',
    inputs: [xy('h', 'Centre x (h)', 3), xy('k', 'Centre y (k)', -2), num('r', 'Radius (r)', 5, 0.001, 100000)],
    outputs: [out('std', 'Standard form', true), out('gen', 'General form'), out('area', 'Area'), out('circ', 'Circumference')],
    calculate: (i) => {
      const h = toD(i.h);
      const k = toD(i.k);
      const r = toD(i.r);
      return {
        std: `${shifted('x', h)} + ${shifted('y', k)} = ${fmtNumber(r.pow(2), 4)}`,
        gen: generalForm(h, k, r.pow(2)),
        area: fmtFixed(PI.mul(r.pow(2)), 2),
        circ: fmtFixed(PI.mul(r).mul(2), 2),
      };
    },
    formulaDescription:
      'Standard form: (x − h)² + (y − k)² = r². Expanding gives x² + y² − 2hx − 2ky + (h² + k² − r²) = 0. Area = π r², circumference = 2 π r.',
    formulaLatex: '(x-h)^{2} + (y-k)^{2} = r^{2}',
    workedExample:
      'Centre (3, −2) and radius 5 give (x − 3)² + (y + 2)² = 25. Expanding, the x term is −6x, the y term is +4y and the constant is 9 + 4 − 25 = −12, so x² + y² − 6x + 4y − 12 = 0, enclosing 78.54 square units with a boundary of 31.42.',
    faq: [
      {
        question: 'How do I go the other way, from general to standard form?',
        answer: 'Complete the square in x and in y. The centre is (−D ÷ 2, −E ÷ 2) for the terms Dx and Ey, and r² = h² + k² − F.',
      },
      {
        question: 'Why does a plus sign appear inside the bracket?',
        answer: 'The bracket holds x minus the centre. A centre at y = −2 gives y − (−2), which simplifies to y + 2.',
      },
      {
        question: 'Can the radius be zero?',
        answer: 'Then the circle shrinks to a single point, so the page requires a positive radius.',
      },
    ],
    scenarios: varied(
      'circle-equation-calculator',
      7,
      [
        { name: 'h', lo: -40, hi: 40, step: 1 },
        { name: 'k', lo: -40, hi: 40, step: 1 },
        { name: 'r', lo: 2, hi: 30, step: 0.5 },
      ],
      [],
      (v) => `centre ${v.h},${v.k} radius ${v.r}`,
    ),
    introOutputs: ['gen'],
    relatedSlugs: ['circle-area-circumference-calculator', 'circle-through-three-points-calculator', 'distance-between-two-points-calculator'],
    checks: [
      { inputs: {}, expect: { std: '(x - 3)² + (y + 2)² = 25', gen: 'x² + y² - 6x + 4y - 12 = 0', area: '78.54', circ: '31.42' } },
      { inputs: { h: 0, k: 0, r: 1 }, expect: { std: 'x² + y² = 1', gen: 'x² + y² - 1 = 0', area: '3.14', circ: '6.28' } },
      { inputs: { h: -4, k: 6.5, r: 2.5 }, expect: { std: '(x + 4)² + (y - 6.5)² = 6.25', gen: 'x² + y² + 8x - 13y + 52 = 0', area: '19.63', circ: '15.71' } },
      { inputs: { h: 1, k: 0, r: 7 }, expect: { std: '(x - 1)² + y² = 49', gen: 'x² + y² - 2x - 48 = 0', area: '153.94', circ: '43.98' } },
    ],
  },
  {
    slug: 'circle-through-three-points-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Coordinate geometry',
    title: 'Circle Through Three Points Calculator: Centre, Radius and Equation',
    h1: 'Circle Through Three Points Calculator',
    metaDescription: 'Find the centre, radius, equation and area of the one circle that passes through three given points, unless they are in a straight line.',
    about:
      'Any three points that do not lie on one line sit on exactly one circle, the circumscribed circle of the triangle they form. Its centre is where the perpendicular bisectors of the sides cross. Type the coordinates of the three points. The page solves for the centre, reports the radius, writes the circle in expanded form and gives the area, and warns you when the points are collinear and no circle exists. Surveyors use the same arithmetic to fit an arc to three staked positions along a curved boundary or road edge.',
    inputs: [
      xy('x1', 'Point 1, x', 3),
      xy('y1', 'Point 1, y', 7),
      xy('x2', 'Point 2, x', 8),
      xy('y2', 'Point 2, y', 2),
      xy('x3', 'Point 3, x', -1),
      xy('y3', 'Point 3, y', -1),
    ],
    outputs: [out('center', 'Centre', true), out('radius', 'Radius'), out('eq', 'Equation of the circle'), out('area', 'Area enclosed')],
    calculate: (i) => {
      const keys = ['center', 'radius', 'eq', 'area'];
      const [x1, y1, x2, y2, x3, y3] = [i.x1, i.y1, i.x2, i.y2, i.x3, i.y3].map(toD);
      const d = x1
        .mul(y2.minus(y3))
        .plus(x2.mul(y3.minus(y1)))
        .plus(x3.mul(y1.minus(y2)))
        .mul(2);
      if (d.isZero()) return say(keys, 'The three points lie on one line');
      const s1 = x1.pow(2).plus(y1.pow(2));
      const s2 = x2.pow(2).plus(y2.pow(2));
      const s3 = x3.pow(2).plus(y3.pow(2));
      const ux = s1
        .mul(y2.minus(y3))
        .plus(s2.mul(y3.minus(y1)))
        .plus(s3.mul(y1.minus(y2)))
        .div(d);
      const uy = s1
        .mul(x3.minus(x2))
        .plus(s2.mul(x1.minus(x3)))
        .plus(s3.mul(x2.minus(x1)))
        .div(d);
      const r2 = x1.minus(ux).pow(2).plus(y1.minus(uy).pow(2));
      return { center: pt(ux, uy), radius: fmtFixed(r2.sqrt(), 4), eq: generalForm(ux, uy, r2), area: fmtFixed(PI.mul(r2), 2) };
    },
    formulaDescription:
      'With D = 2 × (x1(y2 − y3) + x2(y3 − y1) + x3(y1 − y2)), the centre is x = Σ(xi² + yi²)(yj − yk) ÷ D and y = Σ(xi² + yi²)(xk − xj) ÷ D over the cyclic order. The radius is the distance from the centre to any one point. D = 0 means the points are collinear.',
    formulaLatex: 'D = 2\\,[x_1(y_2-y_3) + x_2(y_3-y_1) + x_3(y_1-y_2)]',
    workedExample:
      'The points (3, 7), (8, 2) and (−1, −1) give D = 2 × (3 × 3 + 8 × (−8) + (−1) × 5) = −120 and a centre of (3, 2). Each point is 5 away from it, so the circle is x² + y² − 6x − 4y − 12 = 0 with area 78.54.',
    faq: [
      {
        question: 'Why do collinear points have no circle?',
        answer: 'The perpendicular bisectors of their segments are parallel and never meet, which is the same as a circle of infinite radius.',
      },
      {
        question: 'Does the order of the points matter?',
        answer: 'No. The three points define the same circle in any order.',
      },
      {
        question: 'Where is this used?',
        answer: 'It fits an arc through three surveyed points, such as the curve of an arch, a road bend or a lens edge.',
      },
    ],
    scenarios: rows(
      ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'],
      [
        [0, 5, 5, 0, 0, -5],
        [-3, 4, 4, 5, 6, -2],
        [10, 3, 2, 11, -6, 3],
        [1, 1, 7, 2, 3, 9],
        [-8, -2, 0, 6, 9, 4],
        [12, 0, 0, 12, -12, 0],
      ],
      (v) => `first point ${v[0]},${v[1]}`,
    ),
    introOutputs: ['center'],
    relatedSlugs: ['circle-equation-calculator', 'triangle-centers-from-coordinates-calculator', 'triangle-sss-calculator'],
    checks: [
      { inputs: {}, expect: { center: '(3, 2)', radius: '5.0000', eq: 'x² + y² - 6x - 4y - 12 = 0', area: '78.54' } },
      { inputs: { x1: 0, y1: 0, x2: 4, y2: 0, x3: 0, y3: 3 }, expect: { center: '(2, 1.5)', radius: '2.5000', eq: 'x² + y² - 4x - 3y = 0', area: '19.63' } },
      {
        inputs: { x1: 1.5, y1: -2, x2: 6, y2: 5, x3: -3, y3: 4 },
        expect: { center: '(1.6859, 2.8269)', radius: '4.8305', eq: 'x² + y² - 3.3718x - 5.6538y - 12.5 = 0', area: '73.31' },
      },
      {
        inputs: { x1: 0, y1: 0, x2: 1, y2: 1, x3: 2, y3: 2 },
        expect: {
          center: 'The three points lie on one line',
          radius: 'The three points lie on one line',
          eq: 'The three points lie on one line',
          area: 'The three points lie on one line',
        },
      },
    ],
  },
  {
    slug: 'triangle-centers-from-coordinates-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Coordinate geometry',
    title: 'Triangle Centroid, Circumcentre and Orthocentre from Coordinates',
    h1: 'Triangle Centers from Coordinates',
    metaDescription: 'Give the three corners of a triangle and get its area, centroid, circumcentre and orthocentre as coordinate pairs.',
    about:
      'A triangle has several famous centres, each defined by a different construction. The centroid is the balance point where the medians meet, the circumcentre is the middle of the circle through the corners, and the orthocentre is where the three altitudes cross. All three can be computed directly from corner coordinates, with no drawing. Enter the three vertices to see their positions and the area of the triangle in one place, which suits geometry coursework as well as plotting and mechanics problems where a balance point matters.',
    inputs: [
      xy('ax', 'Corner A, x', 1),
      xy('ay', 'Corner A, y', 2),
      xy('bx', 'Corner B, x', 9),
      xy('by', 'Corner B, y', 4),
      xy('cx', 'Corner C, x', 4),
      xy('cy', 'Corner C, y', 10),
    ],
    outputs: [out('area', 'Area', true), out('cen', 'Centroid'), out('circ', 'Circumcentre'), out('ortho', 'Orthocentre')],
    calculate: (i) => {
      const keys = ['area', 'cen', 'circ', 'ortho'];
      const [ax, ay, bx, by, cx, cy] = [i.ax, i.ay, i.bx, i.by, i.cx, i.cy].map(toD);
      const twice = ax
        .mul(by.minus(cy))
        .plus(bx.mul(cy.minus(ay)))
        .plus(cx.mul(ay.minus(by)));
      if (twice.isZero()) return say(keys, 'The three vertices lie on one line');
      const gx = ax.plus(bx).plus(cx).div(3);
      const gy = ay.plus(by).plus(cy).div(3);
      const d = twice.mul(2);
      const s1 = ax.pow(2).plus(ay.pow(2));
      const s2 = bx.pow(2).plus(by.pow(2));
      const s3 = cx.pow(2).plus(cy.pow(2));
      const ux = s1
        .mul(by.minus(cy))
        .plus(s2.mul(cy.minus(ay)))
        .plus(s3.mul(ay.minus(by)))
        .div(d);
      const uy = s1
        .mul(cx.minus(bx))
        .plus(s2.mul(ax.minus(cx)))
        .plus(s3.mul(bx.minus(ax)))
        .div(d);
      return {
        area: fmtNumber(twice.abs().div(2), 4),
        cen: pt(gx, gy),
        circ: pt(ux, uy),
        ortho: pt(gx.mul(3).minus(ux.mul(2)), gy.mul(3).minus(uy.mul(2))),
      };
    },
    formulaDescription:
      'Area = |xA(yB − yC) + xB(yC − yA) + xC(yA − yB)| ÷ 2. Centroid = the mean of the corners. The circumcentre solves equal distance to all three corners. The orthocentre follows from H = 3G − 2O, the Euler line relation.',
    formulaLatex: 'G = \\left(\\dfrac{x_A+x_B+x_C}{3},\\ \\dfrac{y_A+y_B+y_C}{3}\\right)',
    workedExample:
      'For A(1, 2), B(9, 4), C(4, 10) the area is 29 and the centroid is (4.6667, 5.3333). The circumcentre is (4.431, 5.2759), and tripling the centroid then removing twice the circumcentre puts the orthocentre at (5.1379, 5.4483).',
    faq: [
      {
        question: 'Do the three centres ever coincide?',
        answer:
          'Yes, in an equilateral triangle. In a right triangle the circumcentre is the midpoint of the hypotenuse and the orthocentre is the right-angle corner.',
      },
      {
        question: 'What is the Euler line?',
        answer:
          'The centroid, circumcentre and orthocentre always lie on one straight line, with the centroid twice as far from the orthocentre as from the circumcentre.',
      },
      {
        question: 'What if the corners are collinear?',
        answer: 'There is no triangle: the area is zero and the page says so instead of listing centres.',
      },
    ],
    scenarios: rows(
      ['ax', 'ay', 'bx', 'by', 'cx', 'cy'],
      [
        [-4, -3, 11, 2, 3, 12],
        [0, 0, 14, 0, 5, 7],
        [-7, 6, 2, -5, 8, 9],
        [2, 2, 17, 6, 9, 15],
        [-10, 1, -2, -8, 6, 3],
        [3, -4, 13, -1, 7, 10],
      ],
      (v) => `apex ${v[4]},${v[5]}`,
    ),
    introOutputs: ['circ'],
    relatedSlugs: ['circle-through-three-points-calculator', 'triangle-area-calculator', 'midpoint-calculator'],
    checks: [
      { inputs: {}, expect: { area: '29', cen: '(4.6667, 5.3333)', circ: '(4.431, 5.2759)', ortho: '(5.1379, 5.4483)' } },
      { inputs: { ax: 0, ay: 0, bx: 6, by: 0, cx: 0, cy: 8 }, expect: { area: '24', cen: '(2, 2.6667)', circ: '(3, 4)', ortho: '(0, 0)' } },
      {
        inputs: { ax: -3, ay: 1.5, bx: 5, by: -2, cx: 2, cy: 7 },
        expect: { area: '30.75', cen: '(1.3333, 2.1667)', circ: '(1.9817, 1.9939)', ortho: '(0.0366, 2.5122)' },
      },
      {
        inputs: { ax: 0, ay: 0, bx: 2, by: 2, cx: 5, cy: 5 },
        expect: {
          area: 'The three vertices lie on one line',
          cen: 'The three vertices lie on one line',
          circ: 'The three vertices lie on one line',
          ortho: 'The three vertices lie on one line',
        },
      },
    ],
  },
  {
    slug: 'quadrilateral-area-from-coordinates-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Coordinate geometry',
    title: 'Quadrilateral Area from Coordinates (Shoelace Method)',
    h1: 'Quadrilateral Area from Coordinates',
    metaDescription: 'Use the shoelace method to find the area of any four-sided plot from its corner coordinates, plus the perimeter and both diagonals.',
    about:
      'Land plots, floor plans and map outlines rarely arrive as neat rectangles, but their corners can be surveyed as coordinates. The shoelace method multiplies coordinates crosswise round the outline and halves the difference, which gives the exact area of any simple four-sided shape, convex or dented. List the corners in order around the edge. The page also returns the perimeter and both diagonals, and refuses a crossed order.',
    inputs: [
      xy('x1', 'Corner 1, x', 0),
      xy('y1', 'Corner 1, y', 0),
      xy('x2', 'Corner 2, x', 8),
      xy('y2', 'Corner 2, y', 1),
      xy('x3', 'Corner 3, x', 9),
      xy('y3', 'Corner 3, y', 7),
      xy('x4', 'Corner 4, x', 2),
      xy('y4', 'Corner 4, y', 6),
    ],
    outputs: [out('area', 'Area', true), out('perim', 'Perimeter'), out('d1', 'Diagonal, corner 1 to 3'), out('d2', 'Diagonal, corner 2 to 4')],
    calculate: (i) => {
      const keys = ['area', 'perim', 'd1', 'd2'];
      const p = [
        [toD(i.x1), toD(i.y1)],
        [toD(i.x2), toD(i.y2)],
        [toD(i.x3), toD(i.y3)],
        [toD(i.x4), toD(i.y4)],
      ];
      const crosses = (a: number, b: number, c: number, d: number): boolean =>
        orient(p[a][0], p[a][1], p[b][0], p[b][1], p[c][0], p[c][1]) * orient(p[a][0], p[a][1], p[b][0], p[b][1], p[d][0], p[d][1]) < 0 &&
        orient(p[c][0], p[c][1], p[d][0], p[d][1], p[a][0], p[a][1]) * orient(p[c][0], p[c][1], p[d][0], p[d][1], p[b][0], p[b][1]) < 0;
      if (crosses(0, 1, 2, 3) || crosses(1, 2, 3, 0)) return say(keys, 'The sides cross: list the corners in order around the shape');
      const dist = (a: number, b: number): Dec => p[a][0].minus(p[b][0]).pow(2).plus(p[a][1].minus(p[b][1]).pow(2)).sqrt();
      let sum = ZERO;
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        sum = sum.plus(p[k][0].mul(p[n][1])).minus(p[n][0].mul(p[k][1]));
      }
      return {
        area: fmtNumber(sum.abs().div(2), 4),
        perim: fmtFixed(dist(0, 1).plus(dist(1, 2)).plus(dist(2, 3)).plus(dist(3, 0)), 4),
        d1: fmtFixed(dist(0, 2), 4),
        d2: fmtFixed(dist(1, 3), 4),
      };
    },
    formulaDescription:
      'Area = |Σ (xi × yi+1 − xi+1 × yi)| ÷ 2, going once round the corners and returning to the first. Sides and diagonals use the distance formula √(Δx² + Δy²).',
    formulaLatex: 'A = \\dfrac{1}{2}\\left|\\sum_{i=1}^{4} (x_i y_{i+1} - x_{i+1} y_i)\\right|',
    workedExample:
      'The corners (0,0), (8,1), (9,7), (2,6) give crosswise terms 0, 47, 40 and 0, which total 87, so the area is 43.5. The edges add up to a perimeter of 27.5406 and the diagonals are 11.4018 and 7.8102.',
    faq: [
      {
        question: 'Does the starting corner or direction matter?',
        answer: 'No. Clockwise or anticlockwise gives the same area, because only the absolute value is used.',
      },
      {
        question: 'What happens if I list the corners out of order?',
        answer: 'The sides would cross like a bow tie and the shoelace sum would subtract one lobe from the other, so the page rejects it.',
      },
      {
        question: 'Does it work for a concave shape?',
        answer: 'Yes. The method is exact for any four-sided outline whose sides do not cross.',
      },
    ],
    scenarios: rows(
      ['x1', 'y1', 'x2', 'y2', 'x3', 'y3', 'x4', 'y4'],
      [
        [0, 0, 12, 2, 10, 11, -3, 9],
        [1, 1, 15, 0, 17, 8, 4, 10],
        [-5, -4, 6, -6, 9, 3, -2, 7],
        [2, 0, 9, 5, 4, 12, -4, 6],
        [0, 3, 7, -2, 13, 6, 5, 9],
        [-9, 0, -1, -7, 8, 1, -3, 8],
      ],
      (v) => `corners ${v[0]},${v[1]} ${v[2]},${v[3]} ${v[4]},${v[5]} ${v[6]},${v[7]}`,
    ),
    introOutputs: ['area'],
    relatedSlugs: ['triangle-centers-from-coordinates-calculator', 'distance-between-two-points-calculator', 'area-calculator'],
    checks: [
      { inputs: {}, expect: { area: '43.5', perim: '27.5406', d1: '11.4018', d2: '7.8102' } },
      { inputs: { x1: 0, y1: 0, x2: 4, y2: 0, x3: 4, y3: 3, x4: 0, y4: 3 }, expect: { area: '12', perim: '14.0000', d1: '5.0000', d2: '5.0000' } },
      { inputs: { x1: -2, y1: -1, x2: 5, y2: -3, x3: 6.5, y3: 4, x4: -1, y4: 5 }, expect: { area: '49', perim: '28.0882', d1: '9.8615', d2: '10.0000' } },
      {
        inputs: { x1: 0, y1: 0, x2: 4, y2: 3, x3: 4, y3: 0, x4: 0, y4: 3 },
        expect: {
          area: 'The sides cross: list the corners in order around the shape',
          perim: 'The sides cross: list the corners in order around the shape',
          d1: 'The sides cross: list the corners in order around the shape',
          d2: 'The sides cross: list the corners in order around the shape',
        },
      },
    ],
  },

  // ---------------------------------------------------------------- trigonometry
  {
    slug: 'sine-cosine-tangent-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Trigonometry',
    title: 'Sine, Cosine and Tangent Calculator with Reciprocal Functions',
    h1: 'Sine, Cosine and Tangent Calculator',
    metaDescription:
      'Evaluate sin, cos, tan and their reciprocals csc, sec and cot for any angle in degrees or radians, flagging the angles where a function has no value.',
    about:
      'The six trigonometric functions describe how a point moves round a circle. Sine and cosine are its height and sideways position, tangent is their quotient, and the other three are reciprocals. At certain angles a denominator reaches zero and the function has no value, which many tools hide behind a huge number. Pick degrees or radians and type an angle of any size, positive or negative, to see all six to six decimal places. Tangent and its relatives show the word Undefined at the angles where they blow up, instead of an enormous misleading number, which makes the table safe to copy into homework or a spreadsheet.',
    inputs: [
      num('angle', 'Angle', 35, -1000000, 1000000),
      sel('unit', 'Unit', 'deg', [
        ['deg', 'Degrees'],
        ['rad', 'Radians'],
      ]),
    ],
    outputs: [
      out('sin', 'sin', true),
      out('cos', 'cos'),
      out('tan', 'tan'),
      out('csc', 'csc = 1 ÷ sin'),
      out('sec', 'sec = 1 ÷ cos'),
      out('cot', 'cot = cos ÷ sin'),
    ],
    calculate: (i) => {
      const a = toD(i.angle);
      const t = String(i.unit) === 'rad' ? a : rad(a);
      const s = tidy(D.sin(t));
      const c = tidy(D.cos(t));
      const f = (x: Dec): string => fmtFixed(x, 6);
      const ratio = (n: Dec, d: Dec): string => (d.isZero() ? 'Undefined' : f(n.div(d)));
      return { sin: f(s), cos: f(c), tan: ratio(s, c), csc: ratio(ONE, s), sec: ratio(ONE, c), cot: ratio(c, s) };
    },
    formulaDescription:
      'On the unit circle at angle θ, sin θ is the height and cos θ the horizontal distance. tan θ = sin θ ÷ cos θ, csc θ = 1 ÷ sin θ, sec θ = 1 ÷ cos θ and cot θ = cos θ ÷ sin θ. A radian is 180 ÷ π degrees.',
    formulaLatex: '\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}',
    workedExample:
      'At 35 degrees, sin = 0.573576 and cos = 0.819152, so tan = 0.700208. The reciprocals are csc = 1.743447, sec = 1.220775 and cot = 1.428148.',
    faq: [
      {
        question: 'Why does tan 90 degrees say undefined?',
        answer: 'Its cosine is zero, so the quotient has a zero denominator. The function climbs without limit as the angle nears 90 degrees.',
      },
      {
        question: 'How do I switch between degrees and radians?',
        answer: 'Multiply degrees by π ÷ 180 to get radians. 180 degrees is π radians, about 3.14159.',
      },
      {
        question: 'Can the angle be larger than 360?',
        answer: 'Yes. The functions repeat every full turn, so 1,000 degrees gives the same answer as 280 degrees.',
      },
    ],
    scenarios: varied('sine-cosine-tangent-calculator', 7, [{ name: 'angle', lo: 3, hi: 880, step: 1 }], [], (v) => `${v.angle} degrees`).map((s) => ({
      ...s,
      inputs: { ...s.inputs, unit: 'deg' },
    })),
    introOutputs: ['tan'],
    relatedSlugs: ['inverse-trigonometric-functions-calculator', 'reference-angle-calculator', 'right-triangle-calculator'],
    checks: [
      { inputs: {}, expect: { sin: '0.573576', cos: '0.819152', tan: '0.700208', csc: '1.743447', sec: '1.220775', cot: '1.428148' } },
      { inputs: { angle: 90 }, expect: { sin: '1.000000', cos: '0.000000', tan: 'Undefined', csc: '1.000000', sec: 'Undefined', cot: '0.000000' } },
      {
        inputs: { angle: 2.35619449, unit: 'rad' },
        expect: { sin: '0.707107', cos: '-0.707107', tan: '-1.000000', csc: '1.414214', sec: '-1.414214', cot: '-1.000000' },
      },
      { inputs: { angle: -210 }, expect: { sin: '0.500000', cos: '-0.866025', tan: '-0.577350', csc: '2.000000', sec: '-1.154701', cot: '-1.732051' } },
      { inputs: { angle: 720 }, expect: { sin: '0.000000', cos: '1.000000', tan: '0.000000', csc: 'Undefined', sec: '1.000000', cot: 'Undefined' } },
      { inputs: { angle: 1000 }, expect: { sin: '-0.984808', cos: '0.173648', tan: '-5.671282', csc: '-1.015427', sec: '5.758770', cot: '-0.176327' } },
    ],
  },
  {
    slug: 'inverse-trigonometric-functions-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Trigonometry',
    title: 'Inverse Trigonometric Functions Calculator: Arcsin, Arccos, Arctan',
    h1: 'Inverse Trigonometric Functions Calculator',
    metaDescription: 'Compute arcsine, arccosine or arctangent of a number and read the angle in degrees, radians and degrees-minutes-seconds.',
    about:
      'An inverse trigonometric function runs the ratio backwards: given that a sine is 0.8, which angle produced it? Because the originals repeat, each inverse is restricted to one principal range so the answer is single-valued. Choose arcsine, arccosine or arctangent and type the ratio. You get the angle in decimal degrees, in radians and in degrees, minutes and seconds, along with the range that function can return.',
    inputs: [
      sel('fn', 'Function', 'asin', [
        ['asin', 'Arcsine (sin⁻¹)'],
        ['acos', 'Arccosine (cos⁻¹)'],
        ['atan', 'Arctangent (tan⁻¹)'],
      ]),
      num('v', 'Ratio', 0.8, -1000000, 1000000),
    ],
    outputs: [out('deg', 'Angle in degrees', true), out('rad', 'Angle in radians'), out('dms', 'Degrees, minutes, seconds'), out('span', 'Principal range')],
    calculate: (i) => {
      const keys = ['deg', 'rad', 'dms', 'span'];
      const v = toD(i.v);
      const f = String(i.fn);
      if (f !== 'atan' && v.abs().gt(1)) return say(keys, 'Enter a value from -1 to 1 for arcsine and arccosine');
      const r = f === 'asin' ? v.asin() : f === 'acos' ? v.acos() : v.atan();
      const d = deg(r);
      const span = f === 'acos' ? 'Between 0° and 180°' : f === 'asin' ? 'Between -90° and 90°' : 'Between -90° and 90°, never reaching either end';
      return { deg: fmtFixed(d, 6), rad: fmtFixed(r, 6), dms: dms(d), span };
    },
    formulaDescription:
      'θ = arcsin(v) for −1 ≤ v ≤ 1 returns −90° to 90°. θ = arccos(v) for −1 ≤ v ≤ 1 returns 0° to 180°. θ = arctan(v) for any v returns an angle strictly between −90° and 90°.',
    formulaLatex: '\\theta = \\sin^{-1}(v)',
    workedExample: 'Arcsine of 0.8 is 0.927295 radians, which is 53.130102 degrees or 53° 7′ 48.37″. That is the sharper angle of the 3-4-5 right triangle.',
    faq: [
      {
        question: 'Why can arcsine not take 1.2?',
        answer: 'No angle has a sine above 1 or below −1, so there is nothing to return. Arctangent accepts every real number.',
      },
      {
        question: 'Are there other angles with the same sine?',
        answer: 'Yes. Sine 0.8 also holds at 180° minus the principal angle, and again every 360° after that. The page returns only the principal one.',
      },
      {
        question: 'Is sin⁻¹ the same as 1 ÷ sin?',
        answer: 'No. The superscript −1 means the inverse function. The reciprocal is cosecant.',
      },
    ],
    scenarios: [
      { label: 'asin 0.31', inputs: { fn: 'asin', v: 0.31 } },
      { label: 'acos 0.64', inputs: { fn: 'acos', v: 0.64 } },
      { label: 'atan 7.4', inputs: { fn: 'atan', v: 7.4 } },
      { label: 'asin -0.93', inputs: { fn: 'asin', v: -0.93 } },
      { label: 'acos -0.12', inputs: { fn: 'acos', v: -0.12 } },
      { label: 'atan 0.045', inputs: { fn: 'atan', v: 0.045 } },
    ],
    introOutputs: ['dms'],
    relatedSlugs: ['sine-cosine-tangent-calculator', 'right-triangle-calculator', 'reference-angle-calculator'],
    checks: [
      { inputs: {}, expect: { deg: '53.130102', rad: '0.927295', dms: '53° 7′ 48.37″', span: 'Between -90° and 90°' } },
      { inputs: { fn: 'acos', v: -0.25 }, expect: { deg: '104.477512', rad: '1.823477', dms: '104° 28′ 39.04″', span: 'Between 0° and 180°' } },
      {
        inputs: { fn: 'atan', v: 2.75 },
        expect: { deg: '70.016893', rad: '1.222025', dms: '70° 1′ 0.82″', span: 'Between -90° and 90°, never reaching either end' },
      },
      {
        inputs: { fn: 'atan', v: -1000 },
        expect: { deg: '-89.942704', rad: '-1.569796', dms: '-89° 56′ 33.74″', span: 'Between -90° and 90°, never reaching either end' },
      },
      {
        inputs: { fn: 'asin', v: 1.2 },
        expect: {
          deg: 'Enter a value from -1 to 1 for arcsine and arccosine',
          rad: 'Enter a value from -1 to 1 for arcsine and arccosine',
          dms: 'Enter a value from -1 to 1 for arcsine and arccosine',
          span: 'Enter a value from -1 to 1 for arcsine and arccosine',
        },
      },
      { inputs: { fn: 'acos', v: 1 }, expect: { deg: '0.000000', rad: '0.000000', dms: '0° 0′ 0.00″', span: 'Between 0° and 180°' } },
    ],
  },
  {
    slug: 'reference-angle-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Trigonometry',
    title: 'Reference Angle Calculator: Quadrant, Signs and Reduced Angle',
    h1: 'Reference Angle Calculator',
    metaDescription:
      'Reduce any angle in degrees to its position within one turn, find its quadrant, the acute reference angle and the signs of sin, cos and tan.',
    about:
      'Every angle, however large or negative, ends somewhere on the circle, and its trigonometric values match those of a small acute angle measured back to the horizontal axis: the reference angle. Knowing the quadrant tells you the signs. Enter an angle in degrees, including negatives and multiples of a full turn. The page reduces it to a single turn, names the quadrant, gives the acute angle and lists which of the three main functions are positive.',
    inputs: [num('angle', 'Angle (degrees)', 1297, -1000000, 1000000)],
    outputs: [
      out('norm', 'Position within one turn (degrees)'),
      out('quad', 'Quadrant', true),
      out('ref', 'Reference angle (degrees)'),
      out('signs', 'Signs of sin, cos, tan'),
    ],
    calculate: (i) => {
      const n = turnMod(toD(i.angle));
      let quad: string;
      let ref: Dec;
      let signs: string;
      if (n.isZero()) [quad, ref, signs] = ['On the positive x-axis', ZERO, 'sin 0, cos +1, tan 0'];
      else if (n.eq(90)) [quad, ref, signs] = ['On the positive y-axis', D(90), 'sin +1, cos 0, tan undefined'];
      else if (n.eq(180)) [quad, ref, signs] = ['On the negative x-axis', ZERO, 'sin 0, cos -1, tan 0'];
      else if (n.eq(270)) [quad, ref, signs] = ['On the negative y-axis', D(90), 'sin -1, cos 0, tan undefined'];
      else if (n.lt(90)) [quad, ref, signs] = ['Quadrant I', n, 'sin +, cos +, tan +'];
      else if (n.lt(180)) [quad, ref, signs] = ['Quadrant II', D(180).minus(n), 'sin +, cos -, tan -'];
      else if (n.lt(270)) [quad, ref, signs] = ['Quadrant III', n.minus(180), 'sin -, cos -, tan +'];
      else [quad, ref, signs] = ['Quadrant IV', D(360).minus(n), 'sin -, cos +, tan -'];
      return { norm: fmtNumber(n, 4), quad, ref: fmtNumber(ref, 4), signs };
    },
    formulaDescription:
      'Reduce the angle θ to φ = θ mod 360. The reference angle is φ in quadrant I, 180° − φ in II, φ − 180° in III and 360° − φ in IV. Signs follow the quadrant: sine is positive above the x-axis, cosine to the right of the y-axis.',
    formulaLatex: '\\phi = \\theta \\bmod 360^{\\circ}',
    workedExample:
      '1,297 degrees is three full turns (1,080) plus 217, which lies in quadrant III. The reference angle is 217 − 180 = 37 degrees, and sine and cosine are both negative while tangent is positive.',
    faq: [
      {
        question: 'What is the use of the reference angle?',
        answer: 'Any trig value of the original angle equals that of the reference angle up to a sign, so a table of acute angles is enough.',
      },
      {
        question: 'How are negative angles handled?',
        answer: 'They turn clockwise. Adding whole turns of 360 degrees brings −100 degrees to 260 degrees, which is in quadrant III.',
      },
      {
        question: 'What is reported for angles on an axis?',
        answer: 'Axis angles belong to no quadrant, so the page says which axis it is on and gives the exact values of sine and cosine instead.',
      },
    ],
    scenarios: varied('reference-angle-calculator', 7, [{ name: 'angle', lo: -1900, hi: 1900, step: 0.5 }], [], (v) => `turn ${v.angle}`),
    introOutputs: ['ref'],
    relatedSlugs: ['sine-cosine-tangent-calculator', 'angle-converter-calculator', 'double-angle-half-angle-calculator'],
    checks: [
      { inputs: {}, expect: { norm: '217', quad: 'Quadrant III', ref: '37', signs: 'sin -, cos -, tan +' } },
      { inputs: { angle: -100 }, expect: { norm: '260', quad: 'Quadrant III', ref: '80', signs: 'sin -, cos -, tan +' } },
      { inputs: { angle: 45 }, expect: { norm: '45', quad: 'Quadrant I', ref: '45', signs: 'sin +, cos +, tan +' } },
      { inputs: { angle: 450 }, expect: { norm: '90', quad: 'On the positive y-axis', ref: '90', signs: 'sin +1, cos 0, tan undefined' } },
      { inputs: { angle: -725.5 }, expect: { norm: '354.5', quad: 'Quadrant IV', ref: '5.5', signs: 'sin -, cos +, tan -' } },
      { inputs: { angle: -270 }, expect: { norm: '90', quad: 'On the positive y-axis', ref: '90', signs: 'sin +1, cos 0, tan undefined' } },
      { inputs: { angle: 3000.25 }, expect: { norm: '120.25', quad: 'Quadrant II', ref: '59.75', signs: 'sin +, cos -, tan -' } },
    ],
  },
  {
    slug: 'double-angle-half-angle-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Trigonometry',
    title: 'Double Angle and Half Angle Calculator: sin 2θ, cos 2θ, tan 2θ',
    h1: 'Double Angle and Half Angle Calculator',
    metaDescription: 'Apply the double-angle identities to sin, cos and tan of 2θ and the half-angle identities for sin and cos of θ/2, in degrees.',
    about:
      'The double-angle identities express the trigonometry of 2θ through the functions of θ itself, and the half-angle identities do the reverse, with a plus or minus sign that depends on where θ/2 lies. They appear in integration, wave interference and proofs. Type θ in degrees. The page applies the identities and returns sin 2θ, cos 2θ, tan 2θ, and the sine and cosine of half the angle with the correct sign, all to six decimals.',
    inputs: [num('theta', 'Angle θ (degrees)', 70, -100000, 100000)],
    outputs: [out('s2', 'sin 2θ', true), out('c2', 'cos 2θ'), out('t2', 'tan 2θ'), out('sh', 'sin θ/2'), out('ch', 'cos θ/2')],
    calculate: (i) => {
      const t = toD(i.theta);
      const s = D.sin(rad(t));
      const c = D.cos(rad(t));
      const s2 = tidy(s.mul(c).mul(2));
      const c2 = tidy(c.pow(2).minus(s.pow(2)));
      const half = turnMod(t.div(2));
      const sinSign = half.lte(180) ? 1 : -1;
      const cosSign = half.lte(90) || half.gte(270) ? 1 : -1;
      const f = (x: Dec): string => fmtFixed(x, 6);
      return {
        s2: f(s2),
        c2: f(c2),
        t2: c2.isZero() ? 'Undefined' : f(s2.div(c2)),
        sh: f(tidy(ONE.minus(c).div(2).sqrt().mul(sinSign))),
        ch: f(tidy(ONE.plus(c).div(2).sqrt().mul(cosSign))),
      };
    },
    formulaDescription:
      'sin 2θ = 2 sin θ cos θ. cos 2θ = cos²θ − sin²θ. tan 2θ = sin 2θ ÷ cos 2θ. sin(θ/2) = ± √((1 − cos θ) ÷ 2) and cos(θ/2) = ± √((1 + cos θ) ÷ 2), with the sign taken from the quadrant of θ/2.',
    formulaLatex: '\\sin 2\\theta = 2\\sin\\theta\\cos\\theta',
    workedExample:
      'For θ = 70 degrees, sin = 0.939693 and cos = 0.342020. Then sin 2θ = 0.642788, cos 2θ = −0.766044 and tan 2θ = −0.839100. Half the angle is 35 degrees, giving sin 0.573576 and cos 0.819152.',
    faq: [
      {
        question: 'Why does the half angle need a sign choice?',
        answer: 'Squaring loses the sign. Both the positive and the negative root satisfy the identity, so the quadrant of θ/2 decides which applies.',
      },
      {
        question: 'When is tan 2θ undefined?',
        answer: 'When cos 2θ is zero, such as θ = 45 degrees, where 2θ is a right angle.',
      },
      {
        question: 'Is there a version with tangent only?',
        answer: 'Yes: tan 2θ = 2 tan θ ÷ (1 − tan²θ). It gives the same numbers as the quotient used here.',
      },
    ],
    scenarios: varied('double-angle-half-angle-calculator', 7, [{ name: 'theta', lo: 5, hi: 710, step: 1 }], [], (v) => `theta ${v.theta}`),
    introOutputs: ['sh'],
    relatedSlugs: ['sine-cosine-tangent-calculator', 'reference-angle-calculator', 'inverse-trigonometric-functions-calculator'],
    checks: [
      { inputs: {}, expect: { s2: '0.642788', c2: '-0.766044', t2: '-0.839100', sh: '0.573576', ch: '0.819152' } },
      { inputs: { theta: 45 }, expect: { s2: '1.000000', c2: '0.000000', t2: 'Undefined', sh: '0.382683', ch: '0.923880' } },
      { inputs: { theta: 200 }, expect: { s2: '0.642788', c2: '0.766044', t2: '0.839100', sh: '0.984808', ch: '-0.173648' } },
      { inputs: { theta: -130 }, expect: { s2: '0.984808', c2: '-0.173648', t2: '-5.671282', sh: '-0.906308', ch: '0.422618' } },
      { inputs: { theta: 360 }, expect: { s2: '0.000000', c2: '1.000000', t2: '0.000000', sh: '0.000000', ch: '-1.000000' } },
      { inputs: { theta: 0.5 }, expect: { s2: '0.017452', c2: '0.999848', t2: '0.017455', sh: '0.004363', ch: '0.999990' } },
      { inputs: { theta: 500 }, expect: { s2: '-0.984808', c2: '0.173648', t2: '-5.671282', sh: '-0.939693', ch: '-0.342020' } },
    ],
  },
  {
    slug: 'polar-cartesian-converter-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Trigonometry',
    title: 'Polar and Cartesian Coordinates Converter',
    h1: 'Polar and Cartesian Coordinates Converter',
    metaDescription: 'Convert a point between rectangular (x, y) and polar (distance, angle) coordinates, with the angle in degrees and radians.',
    about:
      'A point on a plane can be located by how far right and up it is, or by how far from the origin and in which direction. Engineers switch between the two all the time: navigation bearings and radar use distance and angle, while graphs and screens use x and y. Pick the direction of the conversion, type the two numbers, and read all five quantities back, with the angle always reported between zero and a full turn.',
    inputs: [
      sel('mode', 'Convert', 'polar', [
        ['polar', 'From x and y to distance and angle'],
        ['cart', 'From distance and angle to x and y'],
      ]),
      num('a', 'First number (x, or distance)', -6, -1000000, 1000000),
      num('b', 'Second number (y, or angle in degrees)', 8, -1000000, 1000000),
    ],
    outputs: [out('x', 'x'), out('y', 'y'), out('r', 'Distance from origin', true), out('deg', 'Angle (degrees)'), out('rad', 'Angle (radians)')],
    calculate: (i) => {
      const a = toD(i.a);
      const b = toD(i.b);
      if (String(i.mode) === 'cart') {
        const t = rad(b);
        const th = turnMod(b);
        return {
          x: fmtNumber(tidy(a.mul(D.cos(t))), 4),
          y: fmtNumber(tidy(a.mul(D.sin(t))), 4),
          r: fmtNumber(a, 4),
          deg: fmtFixed(th, 4),
          rad: fmtFixed(rad(th), 4),
        };
      }
      const r = a.pow(2).plus(b.pow(2)).sqrt();
      if (r.isZero()) return { x: '0', y: '0', r: '0', deg: 'The origin has no angle', rad: 'The origin has no angle' };
      let th = D.atan2(b, a);
      if (th.isNeg()) th = th.plus(PI.mul(2));
      return { x: fmtNumber(a, 4), y: fmtNumber(b, 4), r: fmtNumber(r, 4), deg: fmtFixed(deg(th), 4), rad: fmtFixed(th, 4) };
    },
    formulaDescription:
      'To polar: r = √(x² + y²) and θ = atan2(y, x), taken from 0 to 360 degrees. To rectangular: x = r cos θ and y = r sin θ. atan2 uses the signs of both numbers so the point lands in the right quadrant.',
    formulaLatex: 'x = r\\cos\\theta,\\quad y = r\\sin\\theta',
    workedExample:
      'The point (−6, 8) lies 10 from the origin, since 36 + 64 = 100. It is in the second quadrant, so the angle is 180 − 53.13 = 126.8699 degrees, or 2.2143 radians.',
    faq: [
      {
        question: 'Why not use arctan of y over x?',
        answer: 'That formula cannot tell (−6, 8) from (6, −8), because both ratios are −1.33. atan2 reads both signs and picks the right quadrant.',
      },
      {
        question: 'What angle does the origin have?',
        answer: 'None. A point with zero distance has no direction, and the page says so.',
      },
      {
        question: 'Can the distance be negative?',
        answer: 'Some texts allow it, meaning the opposite direction. Here, give a positive distance and shift the angle by 180 degrees instead.',
      },
    ],
    scenarios: [
      { label: '(12, -5) to polar', inputs: { mode: 'polar', a: 12, b: -5 } },
      { label: '(-2.5, -9) to polar', inputs: { mode: 'polar', a: -2.5, b: -9 } },
      { label: '(0, 17) to polar', inputs: { mode: 'polar', a: 0, b: 17 } },
      { label: '23 at 215 degrees', inputs: { mode: 'cart', a: 23, b: 215 } },
      { label: '4.6 at 301 degrees', inputs: { mode: 'cart', a: 4.6, b: 301 } },
      { label: '9 at 77.5 degrees', inputs: { mode: 'cart', a: 9, b: 77.5 } },
    ],
    introOutputs: ['deg'],
    relatedSlugs: ['sine-cosine-tangent-calculator', 'distance-between-two-points-calculator', 'angle-converter-calculator'],
    checks: [
      { inputs: {}, expect: { x: '-6', y: '8', r: '10', deg: '126.8699', rad: '2.2143' } },
      { inputs: { mode: 'cart', a: 10, b: 126.87 }, expect: { x: '-6', y: '8', r: '10', deg: '126.8700', rad: '2.2143' } },
      { inputs: { mode: 'polar', a: 0, b: -5 }, expect: { x: '0', y: '-5', r: '5', deg: '270.0000', rad: '4.7124' } },
      { inputs: { mode: 'polar', a: 0, b: 0 }, expect: { x: '0', y: '0', r: '0', deg: 'The origin has no angle', rad: 'The origin has no angle' } },
      { inputs: { mode: 'cart', a: 7.5, b: -400 }, expect: { x: '5.7453', y: '-4.8209', r: '7.5', deg: '320.0000', rad: '5.5851' } },
      { inputs: { mode: 'polar', a: 3.5, b: 3.5 }, expect: { x: '3.5', y: '3.5', r: '4.9497', deg: '45.0000', rad: '0.7854' } },
      { inputs: { mode: 'cart', a: 0, b: 33 }, expect: { x: '0', y: '0', r: '0', deg: '33.0000', rad: '0.5760' } },
    ],
  },
  {
    slug: 'angle-converter-calculator',
    category: 'conversion',
    tier: 3,
    subCluster: 'Angle',
    title: 'Angle Converter: Degrees, Radians, Gradians, Turns and Arc Units',
    h1: 'Angle Converter',
    metaDescription: 'Convert an angle between degrees, radians, gradians, full turns, arcminutes and arcseconds, with a degrees-minutes-seconds line.',
    about:
      'Angles are written in several units depending on the trade: degrees on a protractor, radians in calculus, gradians on some survey instruments, turns for rotations, and arcminutes and arcseconds in astronomy and navigation. Choose the unit you have, type the size, and every other unit appears at once. A last line shows the angle split into whole degrees, minutes and seconds, the layout used on charts, maps and coordinate listings in surveying, plus a decimal-degree figure with six places.',
    inputs: [
      num('value', 'Angle', 2.5, -1000000000, 1000000000),
      sel('unit', 'Convert from', 'rad', [
        ['deg', 'Degrees'],
        ['rad', 'Radians'],
        ['grad', 'Gradians'],
        ['turn', 'Turns'],
        ['arcmin', 'Arcminutes'],
        ['arcsec', 'Arcseconds'],
      ]),
    ],
    outputs: [out('deg', 'Degrees', true), out('rad', 'Radians'), out('grad', 'Gradians'), out('turn', 'Turns'), out('dms', 'Degrees, minutes, seconds')],
    calculate: (i) => {
      const v = toD(i.value);
      const unit = String(i.unit);
      const d =
        unit === 'rad'
          ? deg(v)
          : unit === 'grad'
            ? v.mul('0.9')
            : unit === 'turn'
              ? v.mul(360)
              : unit === 'arcmin'
                ? v.div(60)
                : unit === 'arcsec'
                  ? v.div(3600)
                  : v;
      return {
        deg: fmtNumber(d, 6),
        rad: fmtNumber(rad(d), 8),
        grad: fmtNumber(d.div('0.9'), 6),
        turn: fmtNumber(d.div(360), 8),
        dms: dms(d),
      };
    },
    formulaDescription:
      'One full turn is 360 degrees, 2π radians and 400 gradians. So radians = degrees × π ÷ 180, gradians = degrees × 10 ÷ 9, and each degree holds 60 arcminutes or 3,600 arcseconds.',
    formulaLatex: '\\text{rad} = \\text{deg}\\times\\dfrac{\\pi}{180}',
    workedExample:
      '2.5 radians is 2.5 × 180 ÷ π = 143.239449 degrees, which is 159.154943 gradians or 0.39788736 of a turn. Splitting the decimals gives 143° 14′ 22.02″.',
    faq: [
      {
        question: 'Why do scientists prefer radians?',
        answer:
          'In radians the derivative of sine is exactly cosine and arc length equals radius times angle, so the formulas lose their conversion constants.',
      },
      {
        question: 'How big is a gradian?',
        answer: 'A right angle is 100 gradians, so one gradian is 0.9 degrees. The unit is also called a gon.',
      },
      {
        question: 'Why does the seconds figure sometimes carry into the minute?',
        answer: 'The whole angle is rounded to hundredths of a second before splitting, so 59.996 seconds becomes the next minute rather than showing 60.00.',
      },
    ],
    scenarios: [
      { label: '0.7 rad', inputs: { value: 0.7, unit: 'rad' } },
      { label: '237 deg', inputs: { value: 237, unit: 'deg' } },
      { label: '325 grad', inputs: { value: 325, unit: 'grad' } },
      { label: '1.75 turns', inputs: { value: 1.75, unit: 'turn' } },
      { label: '2,480 arcmin', inputs: { value: 2480, unit: 'arcmin' } },
      { label: '47,000 arcsec', inputs: { value: 47000, unit: 'arcsec' } },
    ],
    introOutputs: ['dms'],
    relatedSlugs: ['reference-angle-calculator', 'sine-cosine-tangent-calculator', 'sector-area-arc-length-calculator'],
    checks: [
      { inputs: {}, expect: { deg: '143.239449', rad: '2.5', grad: '159.154943', turn: '0.39788736', dms: '143° 14′ 22.02″' } },
      { inputs: { value: 90, unit: 'deg' }, expect: { deg: '90', rad: '1.57079633', grad: '100', turn: '0.25', dms: '90° 0′ 0.00″' } },
      { inputs: { value: 0.125, unit: 'turn' }, expect: { deg: '45', rad: '0.78539816', grad: '50', turn: '0.125', dms: '45° 0′ 0.00″' } },
      { inputs: { value: 200, unit: 'grad' }, expect: { deg: '180', rad: '3.14159265', grad: '200', turn: '0.5', dms: '180° 0′ 0.00″' } },
      { inputs: { value: 45.5, unit: 'arcmin' }, expect: { deg: '0.758333', rad: '0.01323541', grad: '0.842593', turn: '0.00210648', dms: '0° 45′ 30.00″' } },
      { inputs: { value: -3, unit: 'deg' }, expect: { deg: '-3', rad: '-0.05235988', grad: '-3.333333', turn: '-0.00833333', dms: '-3° 0′ 0.00″' } },
      { inputs: { value: 1, unit: 'arcsec' }, expect: { deg: '0.000278', rad: '0.00000485', grad: '0.000309', turn: '0.00000077', dms: '0° 0′ 1.00″' } },
      {
        inputs: { value: 359.99999, unit: 'deg' },
        expect: { deg: '359.99999', rad: '6.28318513', grad: '399.999989', turn: '0.99999997', dms: '359° 59′ 59.96″' },
      },
    ],
  },

  // ---------------------------------------------------------------- algebra
  {
    slug: 'complex-number-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Complex Number Calculator: Add, Subtract, Multiply and Divide',
    h1: 'Complex Number Calculator',
    metaDescription: 'Add, subtract, multiply or divide two complex numbers and get the answer in a + bi form, with modulus, argument and conjugate.',
    about:
      'A complex number a + bi pairs an ordinary real part with an imaginary part that is a multiple of i, where i squared is minus one. They describe alternating currents, rotations and wave phases. Enter the real and imaginary parts of two numbers and choose the operation. The page returns the outcome in rectangular form, its distance from zero, the angle it makes with the real axis and its mirror image across that axis, the conjugate.',
    inputs: [
      comp('a', 'First number, real part', 3),
      comp('b', 'First number, imaginary part', 4),
      comp('c', 'Second number, real part', 1),
      comp('d', 'Second number, imaginary part', -2),
      sel('op', 'Operation', 'mul', [
        ['add', 'Add'],
        ['sub', 'Subtract'],
        ['mul', 'Multiply'],
        ['div', 'Divide'],
      ]),
    ],
    outputs: [out('res', 'Answer', true), out('mod', 'Modulus'), out('arg', 'Argument'), out('conj', 'Conjugate of the answer')],
    calculate: (i) => {
      const [a, b, c, d] = [i.a, i.b, i.c, i.d].map(toD);
      const op = String(i.op);
      let re: Dec;
      let im: Dec;
      if (op === 'add') [re, im] = [a.plus(c), b.plus(d)];
      else if (op === 'sub') [re, im] = [a.minus(c), b.minus(d)];
      else if (op === 'mul') [re, im] = [a.mul(c).minus(b.mul(d)), a.mul(d).plus(b.mul(c))];
      else {
        const den = c.pow(2).plus(d.pow(2));
        if (den.isZero()) return say(['res', 'mod', 'arg', 'conj'], 'Division by zero');
        [re, im] = [a.mul(c).plus(b.mul(d)).div(den), b.mul(c).minus(a.mul(d)).div(den)];
      }
      const show = (x: Dec, y: Dec): string => `${fmtNumber(x, 4)} ${y.lt(0) ? '-' : '+'} ${fmtNumber(y.abs(), 4)}i`;
      return {
        res: show(re, im),
        mod: fmtNumber(re.pow(2).plus(im.pow(2)).sqrt(), 4),
        arg: re.isZero() && im.isZero() ? 'Undefined' : `${fmtFixed(deg(D.atan2(im, re)), 4)}°`,
        conj: show(re, im.neg()),
      };
    },
    formulaDescription:
      '(a + bi) × (c + di) = (ac − bd) + (ad + bc)i. (a + bi) ÷ (c + di) = ((ac + bd) + (bc − ad)i) ÷ (c² + d²). Modulus = √(re² + im²), argument = atan2(im, re).',
    formulaLatex: '(a+bi)(c+di) = (ac-bd) + (ad+bc)i',
    workedExample:
      '(3 + 4i) × (1 − 2i) expands to 3 − 6i + 4i − 8i², and since i² = −1 this is 11 − 2i. Its modulus is √125 = 11.1803, its argument is −10.3048 degrees and its conjugate is 11 + 2i.',
    faq: [
      {
        question: 'Why does division use the denominator squared sum?',
        answer: 'Multiplying top and bottom by the conjugate of the divisor turns the denominator into the real number c² + d².',
      },
      {
        question: 'What is the argument of a real negative number?',
        answer: '180 degrees, because it points along the negative real axis. Positive reals have argument zero.',
      },
      {
        question: 'Does multiplying by i rotate a number?',
        answer: 'Yes, by 90 degrees anticlockwise. That is why complex numbers describe rotations so neatly.',
      },
    ],
    scenarios: [
      { label: '(5+2i) x (-3+7i)', inputs: { a: 5, b: 2, c: -3, d: 7, op: 'mul' } },
      { label: '(2.5-4i) + (6+1.5i)', inputs: { a: 2.5, b: -4, c: 6, d: 1.5, op: 'add' } },
      { label: '(9+9i) / (1-3i)', inputs: { a: 9, b: 9, c: 1, d: -3, op: 'div' } },
      { label: '(-7+8i) - (2-6i)', inputs: { a: -7, b: 8, c: 2, d: -6, op: 'sub' } },
      { label: '(0.5+0.5i) x (0.5+0.5i)', inputs: { a: 0.5, b: 0.5, c: 0.5, d: 0.5, op: 'mul' } },
      { label: '(11-3i) / (4+4i)', inputs: { a: 11, b: -3, c: 4, d: 4, op: 'div' } },
    ],
    introOutputs: ['arg'],
    relatedSlugs: ['quadratic-formula-calculator', 'polar-cartesian-converter-calculator', 'vector-magnitude-calculator'],
    checks: [
      { inputs: {}, expect: { res: '11 - 2i', mod: '11.1803', arg: '-10.3048°', conj: '11 + 2i' } },
      { inputs: { op: 'add' }, expect: { res: '4 + 2i', mod: '4.4721', arg: '26.5651°', conj: '4 - 2i' } },
      { inputs: { op: 'sub', a: -2.5, b: 0.5, c: 4, d: 7 }, expect: { res: '-6.5 - 6.5i', mod: '9.1924', arg: '-135.0000°', conj: '-6.5 + 6.5i' } },
      { inputs: { op: 'div', a: 7, b: -1, c: 2, d: 3 }, expect: { res: '0.8462 - 1.7692i', mod: '1.9612', arg: '-64.4400°', conj: '0.8462 + 1.7692i' } },
      { inputs: { op: 'div', c: 0, d: 0 }, expect: { res: 'Division by zero', mod: 'Division by zero', arg: 'Division by zero', conj: 'Division by zero' } },
      { inputs: { op: 'mul', a: 0, b: 1, c: 0, d: 1 }, expect: { res: '-1 + 0i', mod: '1', arg: '180.0000°', conj: '-1 + 0i' } },
      { inputs: { op: 'add', a: 2, b: 3, c: -2, d: -3 }, expect: { res: '0 + 0i', mod: '0', arg: 'Undefined', conj: '0 + 0i' } },
    ],
  },
  {
    slug: 'vertex-form-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Vertex Form Calculator: Complete the Square for a Parabola',
    h1: 'Vertex Form Calculator',
    metaDescription: 'Rewrite ax² + bx + c in vertex form a(x − h)² + k and read the vertex, axis of symmetry and minimum or maximum.',
    about:
      'A quadratic written as ax² + bx + c hides its turning point, but completing the square exposes it. The vertex form a(x − h)² + k shows at once where the parabola peaks or bottoms out, and the axis of symmetry runs straight through it. Supply the three coefficients of your quadratic. The page does the completing for you and states the vertex, the line of symmetry, whether the curve opens up or down, and where it cuts the vertical axis.',
    inputs: [comp('a', 'Coefficient a (x²)', 2), comp('b', 'Coefficient b (x)', -12), comp('c', 'Constant c', 19)],
    outputs: [
      out('form', 'Vertex form', true),
      out('vertex', 'Vertex (h, k)'),
      out('axis', 'Axis of symmetry'),
      out('ext', 'Minimum or maximum'),
      out('yint', 'y-intercept'),
    ],
    calculate: (i) => {
      const [a, b, c] = [i.a, i.b, i.c].map(toD);
      if (a.isZero()) return say(['form', 'vertex', 'axis', 'ext', 'yint'], 'The coefficient of x² must not be zero');
      const h = b.neg().div(a.mul(2));
      const k = c.minus(b.pow(2).div(a.mul(4)));
      const lead = a.eq(1) ? '' : a.eq(-1) ? '-' : fmtNumber(a, 4);
      return {
        form: `y = ${lead}${shifted('x', h)}${konst(k)}`,
        vertex: pt(h, k),
        axis: `x = ${fmtNumber(h, 4)}`,
        ext: `${a.gt(0) ? 'Minimum' : 'Maximum'} value ${fmtNumber(k, 4)} at x = ${fmtNumber(h, 4)}`,
        yint: fmtNumber(c, 4),
      };
    },
    formulaDescription: 'h = −b ÷ (2a) and k = c − b² ÷ (4a), so ax² + bx + c = a(x − h)² + k. The parabola opens upward for a > 0 and downward for a < 0.',
    formulaLatex: 'ax^{2}+bx+c = a\\left(x + \\dfrac{b}{2a}\\right)^{2} + c - \\dfrac{b^{2}}{4a}',
    workedExample:
      'For 2x² − 12x + 19, h = 12 ÷ 4 = 3 and k = 19 − 144 ÷ 8 = 1, giving y = 2(x − 3)² + 1. The vertex is (3, 1), the curve opens upward, and its lowest height is 1.',
    faq: [
      {
        question: 'How do I know whether it is a maximum or minimum?',
        answer: 'Look at the sign of a. Positive a opens upward and the vertex is the lowest point; negative a opens downward and it is the highest.',
      },
      {
        question: 'Can I find the roots from vertex form?',
        answer: 'Yes. Set the bracket equal to −k ÷ a and take square roots. If −k ÷ a is negative there are no real roots.',
      },
      {
        question: 'What if b is zero?',
        answer: 'Then h = 0, the vertex lies on the vertical axis and the form is simply a x² + c.',
      },
    ],
    scenarios: [
      { label: 'x² + 6x + 4', inputs: { a: 1, b: 6, c: 4 } },
      { label: '3x² - 18x + 20', inputs: { a: 3, b: -18, c: 20 } },
      { label: '-2x² + 8x - 3', inputs: { a: -2, b: 8, c: -3 } },
      { label: '0.5x² + 5x + 9', inputs: { a: 0.5, b: 5, c: 9 } },
      { label: '4x² - 7x + 2', inputs: { a: 4, b: -7, c: 2 } },
      { label: '-x² - 10x - 30', inputs: { a: -1, b: -10, c: -30 } },
    ],
    introOutputs: ['vertex'],
    relatedSlugs: ['quadratic-formula-calculator', 'two-variable-linear-system-calculator', 'slope-calculator'],
    checks: [
      { inputs: {}, expect: { form: 'y = 2(x - 3)² + 1', vertex: '(3, 1)', axis: 'x = 3', ext: 'Minimum value 1 at x = 3', yint: '19' } },
      { inputs: { a: 1, b: 0, c: -9 }, expect: { form: 'y = x² - 9', vertex: '(0, -9)', axis: 'x = 0', ext: 'Minimum value -9 at x = 0', yint: '-9' } },
      {
        inputs: { a: -0.5, b: 3, c: 1 },
        expect: { form: 'y = -0.5(x - 3)² + 5.5', vertex: '(3, 5.5)', axis: 'x = 3', ext: 'Maximum value 5.5 at x = 3', yint: '1' },
      },
      { inputs: { a: -1, b: 4, c: -4 }, expect: { form: 'y = -(x - 2)²', vertex: '(2, 0)', axis: 'x = 2', ext: 'Maximum value 0 at x = 2', yint: '-4' } },
      {
        inputs: { a: 3, b: 7, c: -2 },
        expect: {
          form: 'y = 3(x + 1.1667)² - 6.0833',
          vertex: '(-1.1667, -6.0833)',
          axis: 'x = -1.1667',
          ext: 'Minimum value -6.0833 at x = -1.1667',
          yint: '-2',
        },
      },
      {
        inputs: { a: 0, b: 1, c: 1 },
        expect: {
          form: 'The coefficient of x² must not be zero',
          vertex: 'The coefficient of x² must not be zero',
          axis: 'The coefficient of x² must not be zero',
          ext: 'The coefficient of x² must not be zero',
          yint: 'The coefficient of x² must not be zero',
        },
      },
    ],
  },
  {
    slug: 'two-variable-linear-system-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Algebra',
    title: 'Two-Variable Linear System Calculator (Cramer Rule)',
    h1: 'Two-Variable Linear System Calculator',
    metaDescription: 'Solve two linear equations in x and y with determinants, and see whether the lines cross, never meet or coincide.',
    about:
      'Two straight-line equations in x and y can describe lines that cross at one point, run parallel without ever meeting, or lie on top of each other. Cramer rule settles which, by comparing three determinants built from the coefficients. Type each equation in the form ax + by = c. The page tells you which case applies, gives the crossing point when it exists and reports the main determinant that decides the matter.',
    inputs: [
      comp('a1', 'Equation 1: coefficient of x', 4),
      comp('b1', 'Equation 1: coefficient of y', 3),
      comp('c1', 'Equation 1: right side', 26),
      comp('a2', 'Equation 2: coefficient of x', 2),
      comp('b2', 'Equation 2: coefficient of y', -5),
      comp('c2', 'Equation 2: right side', -6),
    ],
    outputs: [out('kind', 'Type of solution', true), out('x', 'x'), out('y', 'y'), out('det', 'Main determinant')],
    calculate: (i) => {
      const [a1, b1, c1, a2, b2, c2] = [i.a1, i.b1, i.c1, i.a2, i.b2, i.c2].map(toD);
      const det = a1.mul(b2).minus(a2.mul(b1));
      const dx = c1.mul(b2).minus(c2.mul(b1));
      const dy = a1.mul(c2).minus(a2.mul(c1));
      if (det.isZero()) {
        return { kind: dx.isZero() && dy.isZero() ? 'Infinitely many solutions (same line)' : 'No solution (parallel lines)', x: '-', y: '-', det: '0' };
      }
      return { kind: 'One solution', x: fmtFixed(dx.div(det), 4), y: fmtFixed(dy.div(det), 4), det: fmtNumber(det, 4) };
    },
    formulaDescription:
      'With D = a1 b2 − a2 b1, x = (c1 b2 − c2 b1) ÷ D and y = (a1 c2 − a2 c1) ÷ D. D = 0 means the lines are parallel: they coincide if both numerators are also zero, otherwise they never meet.',
    formulaLatex: 'x = \\dfrac{c_1 b_2 - c_2 b_1}{a_1 b_2 - a_2 b_1}',
    workedExample:
      'For 4x + 3y = 26 and 2x − 5y = −6, D = 4 × (−5) − 2 × 3 = −26. Then x = (26 × (−5) − (−6) × 3) ÷ −26 = 4.3077 and y = (4 × (−6) − 2 × 26) ÷ −26 = 2.9231.',
    faq: [
      {
        question: 'What does a zero determinant mean?',
        answer: 'The two lines have the same slope. They are either identical or parallel, and the other determinants tell which.',
      },
      {
        question: 'Can I use equations written as y = mx + b?',
        answer: 'Yes. Rewrite as −m x + y = b, so the coefficient of x is −m, the coefficient of y is 1 and the right side is b.',
      },
      {
        question: 'Why not use substitution?',
        answer: 'It works equally well by hand. Determinants are easier to automate and extend to three variables.',
      },
    ],
    scenarios: rows(
      ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'],
      [
        [7, -2, 31, 3, 5, 13],
        [1.5, 4, 9, -2, 0.5, 14],
        [6, 11, 80, 9, -4, 7],
        [2, 2, 14, 5, -1, 8],
        [-3, 8, 20, 4, 9, -6],
        [10, -7, 33, 1, 6, 25],
      ],
      (v) => `${v[0]}x+${v[1]}y=${v[2]} ; ${v[3]}x+${v[4]}y=${v[5]}`,
    ),
    introOutputs: ['x'],
    relatedSlugs: ['matrix-determinant-3x3-calculator', 'slope-calculator', 'vertex-form-calculator'],
    checks: [
      { inputs: {}, expect: { kind: 'One solution', x: '4.3077', y: '2.9231', det: '-26' } },
      { inputs: { a1: 1, b1: 1, c1: 10, a2: 1, b2: -1, c2: 2 }, expect: { kind: 'One solution', x: '6.0000', y: '4.0000', det: '-2' } },
      { inputs: { a1: 2, b1: 4, c1: 6, a2: 1, b2: 2, c2: 3 }, expect: { kind: 'Infinitely many solutions (same line)', x: '-', y: '-', det: '0' } },
      { inputs: { a1: 2, b1: 4, c1: 6, a2: 1, b2: 2, c2: 5 }, expect: { kind: 'No solution (parallel lines)', x: '-', y: '-', det: '0' } },
      { inputs: { a1: 0.5, b1: -1.5, c1: 2.25, a2: 3, b2: 0.75, c2: -4 }, expect: { kind: 'One solution', x: '-0.8846', y: '-1.7949', det: '4.875' } },
      { inputs: { a1: 0, b1: 0, c1: 0, a2: 0, b2: 0, c2: 0 }, expect: { kind: 'Infinitely many solutions (same line)', x: '-', y: '-', det: '0' } },
    ],
  },
  {
    slug: 'polygonal-number-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Sequences',
    title: 'Polygonal Number Calculator: Triangular, Square, Pentagonal and More',
    h1: 'Polygonal Number Calculator',
    metaDescription: 'Find the nth polygonal number for any number of sides, with its name, the gap from the previous term and the next one.',
    about:
      'Polygonal numbers count dots arranged in nested regular polygons that share one corner. With three sides they are the triangular numbers 1, 3, 6, 10, with four sides they are squares, and the pattern continues through pentagons, hexagons and beyond. Choose the number of sides and the position in the list. You get the exact term, the name of the family, how much it grew from the previous term and the term that follows it.',
    inputs: [whole('s', 'Number of sides (3 to 100)', 8, 3, 100), whole('n', 'Position n (1 to 1,000,000)', 37, 1, 1000000)],
    outputs: [out('val', 'Polygonal number', true), out('kind', 'Family'), out('step', 'Added to the previous term'), out('nxt', 'Next term')],
    calculate: (i) => {
      const s = bi(i.s);
      const n = bi(i.n);
      const P = (k: bigint): bigint => ((s - 2n) * k * k - (s - 4n) * k) / 2n;
      return {
        val: big(P(n)),
        kind: POLYGON_NAMES[Number(s)] ?? `${s}-gonal`,
        step: big(P(n) - P(n - 1n)),
        nxt: big(P(n + 1n)),
      };
    },
    formulaDescription:
      'P(s, n) = ((s − 2) × n² − (s − 4) × n) ÷ 2. Each term adds (s − 2) × (n − 1) + 1 to the one before. Triangular numbers are n(n + 1) ÷ 2 and square numbers are n².',
    formulaLatex: 'P(s,n) = \\dfrac{(s-2)\\,n^{2} - (s-4)\\,n}{2}',
    workedExample: 'The 37th octagonal number is (6 × 1,369 − 4 × 37) ÷ 2 = 4,033. It exceeds the 36th by 6 × 36 + 1 = 217, and the 38th is 4,256.',
    faq: [
      {
        question: 'What is the 100th triangular number?',
        answer: '100 × 101 ÷ 2 = 5,050, the sum 1 + 2 + … + 100 that Gauss is said to have found as a schoolboy.',
      },
      {
        question: 'Why does the first term always equal 1?',
        answer: 'The first polygon is a single dot at the shared corner, whatever the number of sides.',
      },
      {
        question: 'Are polygonal numbers ever the same for two families?',
        answer: 'Yes. 36 is both triangular and square, and 1 appears in every family.',
      },
    ],
    scenarios: varied(
      'polygonal-number-calculator',
      7,
      [
        { name: 's', lo: 3, hi: 40, step: 1 },
        { name: 'n', lo: 15, hi: 4800, step: 1 },
      ],
      [],
      (v) => `${v.s} sides, term ${v.n}`,
    ),
    introOutputs: ['nxt'],
    relatedSlugs: ['arithmetic-sequence-calculator', 'regular-polygon-calculator', 'fibonacci-number-calculator'],
    checks: [
      { inputs: {}, expect: { val: '4,033', kind: 'octagonal', step: '217', nxt: '4,256' } },
      { inputs: { s: 3, n: 100 }, expect: { val: '5,050', kind: 'triangular', step: '100', nxt: '5,151' } },
      { inputs: { s: 4, n: 12 }, expect: { val: '144', kind: 'square', step: '23', nxt: '169' } },
      { inputs: { s: 6, n: 1 }, expect: { val: '1', kind: 'hexagonal', step: '1', nxt: '6' } },
      { inputs: { s: 25, n: 1000 }, expect: { val: '11,489,500', kind: '25-gonal', step: '22,978', nxt: '11,512,501' } },
      { inputs: { s: 12, n: 999999 }, expect: { val: '4,999,986,000,009', kind: 'dodecagonal', step: '9,999,981', nxt: '4,999,996,000,000' } },
    ],
  },

  // ---------------------------------------------------------------- number theory
  {
    slug: 'extended-euclidean-algorithm-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Extended Euclidean Algorithm Calculator: GCD and Bezout Coefficients',
    h1: 'Extended Euclidean Algorithm Calculator',
    metaDescription: 'Find the greatest common divisor of two whole numbers together with Bezout coefficients x and y so that ax + by = gcd.',
    about:
      'Euclid repeated division finds the greatest common divisor, and running the same steps backwards shows how to build that divisor from the two starting numbers: some whole multiple of one plus some whole multiple of the other. Those multipliers are the Bezout coefficients, and they underlie modular inverses and many cryptography routines. Give two positive whole numbers. The page returns the divisor, the identity, the least common multiple and the quotients of each division step.',
    inputs: [whole('a', 'First number a', 4807, 1, 1000000000000), whole('b', 'Second number b', 1729, 1, 1000000000000)],
    outputs: [
      out('g', 'Greatest common divisor', true),
      out('bez', 'Bezout identity'),
      out('lcm', 'Least common multiple'),
      out('steps', 'Division steps'),
      out('quot', 'Quotients in order'),
    ],
    calculate: (i) => {
      const a = bi(i.a);
      const b = bi(i.b);
      let [r0, r1, s0, s1, t0, t1] = [a, b, 1n, 0n, 0n, 1n];
      const quotients: bigint[] = [];
      while (r1 !== 0n) {
        const q = r0 / r1;
        [r0, r1] = [r1, r0 - q * r1];
        [s0, s1] = [s1, s0 - q * s1];
        [t0, t1] = [t1, t0 - q * t1];
        quotients.push(q);
      }
      return {
        g: big(r0),
        bez: `${big(a)} × (${big(s0)}) + ${big(b)} × (${big(t0)}) = ${big(r0)}`,
        lcm: big((a / r0) * b),
        steps: String(quotients.length),
        quot: quotients.map(String).join(', '),
      };
    },
    formulaDescription:
      'Divide repeatedly: r(k−1) = q(k) × r(k) + r(k+1) until the remainder is zero. The last non-zero remainder is gcd(a, b). Tracking coefficients with s(k+1) = s(k−1) − q × s(k) gives a × s + b × t = gcd. lcm = a ÷ gcd × b.',
    formulaLatex: 'a\\,x + b\\,y = \\gcd(a,b)',
    workedExample:
      '4,807 and 1,729 divide with quotients 2, 1, 3, 1, 1, 4, 2 in seven steps, ending at gcd 19. Working back gives 4,807 × (−41) + 1,729 × 114 = 19, and the least common multiple is 4,807 ÷ 19 × 1,729 = 437,437.',
    faq: [
      {
        question: 'Are the Bezout coefficients unique?',
        answer: 'No. Adding b ÷ gcd to x and subtracting a ÷ gcd from y gives another valid pair. This page reports the smallest pair the algorithm produces.',
      },
      {
        question: 'When is the gcd 1?',
        answer: 'When the numbers are coprime. Then x is the inverse of a modulo b, which the modular inverse page uses.',
      },
      {
        question: 'How many steps can it take?',
        answer: 'Never more than about five times the number of digits of the smaller number. Consecutive Fibonacci numbers are the slowest case.',
      },
    ],
    scenarios: rows(
      ['a', 'b'],
      [
        [2024, 1357],
        [65537, 3120],
        [123456, 7890],
        [9999, 1001],
        [31415926, 2718281],
        [77777, 5040],
      ],
      (v) => `gcd of ${v[0]} and ${v[1]}`,
    ),
    introOutputs: ['quot'],
    relatedSlugs: ['gcd-lcm-calculator', 'modular-inverse-calculator', 'prime-factorization-calculator'],
    checks: [
      { inputs: {}, expect: { g: '19', bez: '4,807 × (-41) + 1,729 × (114) = 19', lcm: '437,437', steps: '7', quot: '2, 1, 3, 1, 1, 4, 2' } },
      { inputs: { a: 1071, b: 462 }, expect: { g: '21', bez: '1,071 × (-3) + 462 × (7) = 21', lcm: '23,562', steps: '3', quot: '2, 3, 7' } },
      { inputs: { a: 17, b: 5 }, expect: { g: '1', bez: '17 × (-2) + 5 × (7) = 1', lcm: '85', steps: '3', quot: '3, 2, 2' } },
      { inputs: { a: 240, b: 46 }, expect: { g: '2', bez: '240 × (-9) + 46 × (47) = 2', lcm: '5,520', steps: '5', quot: '5, 4, 1, 1, 2' } },
      {
        inputs: { a: 600851475143, b: 6857 },
        expect: { g: '6,857', bez: '600,851,475,143 × (0) + 6,857 × (1) = 6,857', lcm: '600,851,475,143', steps: '1', quot: '87625999' },
      },
      {
        inputs: { a: 1000000000000, b: 999999999999 },
        expect: {
          g: '1',
          bez: '1,000,000,000,000 × (1) + 999,999,999,999 × (-1) = 1',
          lcm: '999,999,999,999,000,000,000,000',
          steps: '2',
          quot: '1, 999999999999',
        },
      },
      { inputs: { a: 12, b: 12 }, expect: { g: '12', bez: '12 × (0) + 12 × (1) = 12', lcm: '12', steps: '1', quot: '1' } },
    ],
  },
  {
    slug: 'modular-inverse-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Modular Inverse Calculator: a⁻¹ mod m',
    h1: 'Modular Inverse Calculator',
    metaDescription: 'Find the multiplicative inverse of a number modulo m, check it by multiplication, and see Euler totient of the modulus.',
    about:
      'In clock arithmetic with modulus m, the inverse of a is the number that multiplies with a to leave remainder 1. It exists only when a and m share no common factor. Inverses let you divide in modular arithmetic and appear in RSA keys and checksum schemes. Give a and m. The page finds the inverse with the extended Euclidean method, proves it with a multiplication, and reports the gcd and the count of invertible residues.',
    inputs: [whole('a', 'Number a', 1234, 1, 1000000000000), whole('m', 'Modulus m', 9973, 2, 1000000000000)],
    outputs: [out('inv', 'Inverse of a modulo m', true), out('gcd', 'gcd(a, m)'), out('phi', 'Invertible residues, φ(m)'), out('chk', 'Check')],
    calculate: (i) => {
      const a = bi(i.a);
      const m = bi(i.m);
      let [r0, r1, s0, s1] = [a, m, 1n, 0n];
      while (r1 !== 0n) {
        const q = r0 / r1;
        [r0, r1] = [r1, r0 - q * r1];
        [s0, s1] = [s1, s0 - q * s1];
      }
      const phi = big(totient(m));
      if (r0 !== 1n) return { inv: `No inverse exists (gcd is ${big(r0)})`, gcd: big(r0), phi, chk: 'Not applicable' };
      const inv = ((s0 % m) + m) % m;
      return { inv: big(inv), gcd: '1', phi, chk: `${big(a)} × ${big(inv)} mod ${big(m)} = ${(a * inv) % m}` };
    },
    formulaDescription:
      'a⁻¹ mod m exists exactly when gcd(a, m) = 1. The extended Euclidean algorithm gives a × x + m × y = 1, so a⁻¹ ≡ x (mod m). The number of residues with an inverse is Euler totient φ(m).',
    formulaLatex: 'a\\cdot a^{-1} \\equiv 1 \\pmod m',
    workedExample:
      'Modulo 9,973 (a prime), the inverse of 1,234 is 2,271, because 1,234 × 2,271 = 2,802,414 = 281 × 9,973 + 1. Since 9,973 is prime every residue from 1 to 9,972 is invertible, so φ = 9,972.',
    faq: [
      {
        question: 'Why do 6 and 9 have no inverse?',
        answer: 'They share the factor 3, so every multiple of 6 leaves a remainder divisible by 3 modulo 9, never 1.',
      },
      {
        question: 'How is this used in RSA?',
        answer: 'The private exponent is the inverse of the public exponent modulo φ(n), which is exactly this computation with a large modulus.',
      },
      {
        question: 'Can a be larger than m?',
        answer: 'Yes. Only a mod m matters, so the page effectively reduces it first.',
      },
    ],
    scenarios: rows(
      ['a', 'm'],
      [
        [127, 3001],
        [555, 7919],
        [88, 1000003],
        [2024, 65537],
        [31337, 100003],
        [4096, 99991],
      ],
      (v) => `${v[0]} mod ${v[1]}`,
    ),
    introOutputs: ['inv'],
    relatedSlugs: ['extended-euclidean-algorithm-calculator', 'modular-exponentiation-calculator', 'modulo-calculator'],
    checks: [
      { inputs: {}, expect: { inv: '2,271', gcd: '1', phi: '9,972', chk: '1,234 × 2,271 mod 9,973 = 1' } },
      { inputs: { a: 17, m: 3120 }, expect: { inv: '2,753', gcd: '1', phi: '768', chk: '17 × 2,753 mod 3,120 = 1' } },
      { inputs: { a: 6, m: 9 }, expect: { inv: 'No inverse exists (gcd is 3)', gcd: '3', phi: '6', chk: 'Not applicable' } },
      { inputs: { a: 3, m: 7 }, expect: { inv: '5', gcd: '1', phi: '6', chk: '3 × 5 mod 7 = 1' } },
      {
        inputs: { a: 999999999989, m: 1000000000000 },
        expect: { inv: '90,909,090,909', gcd: '1', phi: '400,000,000,000', chk: '999,999,999,989 × 90,909,090,909 mod 1,000,000,000,000 = 1' },
      },
      { inputs: { a: 10, m: 2 }, expect: { inv: 'No inverse exists (gcd is 2)', gcd: '2', phi: '1', chk: 'Not applicable' } },
      { inputs: { a: 20000, m: 9973 }, expect: { inv: '6,464', gcd: '1', phi: '9,972', chk: '20,000 × 6,464 mod 9,973 = 1' } },
    ],
  },
  {
    slug: 'modular-exponentiation-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Modular Exponentiation Calculator: a^b mod m',
    h1: 'Modular Exponentiation Calculator',
    metaDescription: 'Compute a raised to the power b modulo m exactly, with the number of multiplications and the Fermat reduction for prime moduli.',
    about:
      'Raising a number to a huge power and then taking a remainder would overflow any calculator, yet modular exponentiation is the workhorse of public-key cryptography. Repeated squaring keeps every intermediate value below the modulus, so even a twelve-digit exponent takes only about forty multiplications. Type the base, the exponent and the modulus. The page gives the remainder, the multiplication count, the Fermat shortcut when it applies and the digit length of the full power. That last figure shows how hopeless the direct route would be: a modest-looking base and exponent can already hide a number with thousands of digits, yet the remainder arrives instantly and exactly.',
    inputs: [whole('b', 'Base', 12, 1, 1000000000000), whole('e', 'Exponent', 345, 0, 1000000000000), whole('m', 'Modulus', 1009, 2, 1000000000000)],
    outputs: [
      out('res', 'Remainder', true),
      out('steps', 'Multiplications by repeated squaring'),
      out('red', 'Shortcut for a prime modulus'),
      out('digits', 'Digits in the full power'),
    ],
    calculate: (i) => {
      const b = bi(i.b);
      const e = bi(i.e);
      const m = bi(i.m);
      const bits = e.toString(2);
      const ones = bits.split('1').length - 1;
      const mults = e > 0n ? bits.length + ones - 2 : 0;
      const prime = isPrimeBig(m);
      const red = !prime
        ? 'The modulus is not prime, so no shortcut applies'
        : b % m === 0n
          ? 'The base is a multiple of the modulus'
          : `Prime modulus: the exponent reduces to ${big(e % (m - 1n))}`;
      const digits = D(e.toString())
        .mul(D.log10(D(b.toString())))
        .floor()
        .plus(1);
      return { res: big(modPow(b, e, m)), steps: String(mults), red, digits: big(BigInt(digits.toFixed(0))) };
    },
    formulaDescription:
      'Square the base repeatedly and multiply into the answer wherever the exponent has a binary 1, reducing modulo m each time. For prime m and a not divisible by m, Fermat little theorem gives a^b ≡ a^(b mod (m − 1)). The full power has floor(b × log10 a) + 1 digits.',
    formulaLatex: 'a^{b} \\bmod m',
    workedExample:
      '12^345 mod 1,009 equals 336. The exponent 345 is 101011001 in binary, so repeated squaring needs 12 multiplications. Because 1,009 is prime the exponent could be reduced mod 1,008 but 345 is already smaller, and the untouched power would have 373 digits.',
    faq: [
      {
        question: 'Why not compute the power first?',
        answer: 'The full power can have billions of digits. Reducing after each multiplication keeps numbers small and gives the same remainder.',
      },
      {
        question: 'What does the Fermat shortcut say?',
        answer: 'For a prime modulus p, a^(p−1) leaves remainder 1, so exponents can be reduced modulo p − 1 before computing.',
      },
      {
        question: 'Is the digit count exact?',
        answer: 'It is the exact digit length of the full power, found from the logarithm, even though the power itself is never built.',
      },
    ],
    scenarios: rows(
      ['b', 'e', 'm'],
      [
        [7, 128, 1013],
        [3, 4096, 999983],
        [45, 10007, 20011],
        [19, 65537, 3233],
        [2, 1000003, 1000000007],
        [100, 77, 391],
      ],
      (v) => `${v[0]}^${v[1]} mod ${v[2]}`,
    ),
    introOutputs: ['res'],
    relatedSlugs: ['modular-inverse-calculator', 'modulo-calculator', 'exponent-calculator'],
    checks: [
      { inputs: {}, expect: { res: '336', steps: '12', red: 'Prime modulus: the exponent reduces to 345', digits: '373' } },
      { inputs: { b: 2, e: 10, m: 1000 }, expect: { res: '24', steps: '4', red: 'The modulus is not prime, so no shortcut applies', digits: '4' } },
      { inputs: { b: 7, e: 0, m: 13 }, expect: { res: '1', steps: '0', red: 'Prime modulus: the exponent reduces to 0', digits: '1' } },
      { inputs: { b: 10, e: 100, m: 97 }, expect: { res: '9', steps: '8', red: 'Prime modulus: the exponent reduces to 4', digits: '101' } },
      {
        inputs: { b: 123456789, e: 987654321, m: 1000000007 },
        expect: { res: '652,541,198', steps: '45', red: 'Prime modulus: the exponent reduces to 987,654,321' },
      },
      { inputs: { b: 5, e: 117, m: 19 }, expect: { res: '1', steps: '10', red: 'Prime modulus: the exponent reduces to 9', digits: '82' } },
      { inputs: { b: 14, e: 50, m: 7 }, expect: { res: '0', steps: '7', red: 'The base is a multiple of the modulus', digits: '58' } },
      { inputs: { b: 3, e: 100000, m: 561 }, expect: { res: '375', steps: '21', red: 'The modulus is not prime, so no shortcut applies', digits: '47,713' } },
    ],
  },
  {
    slug: 'collatz-sequence-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Collatz Sequence Calculator: Steps to Reach 1 and Peak Value',
    h1: 'Collatz Sequence Calculator',
    metaDescription: 'Run the 3n + 1 rule from any starting number and see how many steps it takes to reach 1, the highest point and the opening terms.',
    about:
      'Start with any positive whole number. If it is even, halve it; if odd, triple it and add one. Repeat. The Collatz conjecture says you always end at 1, and nobody has proved it, although every number tested so far does. The trajectory can climb far above the start before falling. Enter a starting number and the page runs the rule to the end, counting steps and odd moves, tracking the peak and listing the opening ten terms for a quick look at its shape.',
    inputs: [whole('n', 'Starting number', 27, 1, 1000000000000000)],
    outputs: [out('steps', 'Steps to reach 1', true), out('peak', 'Highest value reached'), out('odd', 'Odd steps (3n + 1)'), out('first', 'First terms')],
    calculate: (i) => {
      let n = bi(i.n);
      let steps = 0;
      let odd = 0;
      let peak = n;
      const first: bigint[] = [n];
      while (n !== 1n) {
        if (n % 2n === 0n) n /= 2n;
        else {
          n = 3n * n + 1n;
          odd++;
        }
        steps++;
        if (n > peak) peak = n;
        if (first.length < 10) first.push(n);
      }
      return { steps: big(BigInt(steps)), peak: big(peak), odd: big(BigInt(odd)), first: `${first.map(big).join(', ')}${steps >= 10 ? ' …' : ''}` };
    },
    formulaDescription:
      'n → n ÷ 2 when n is even, n → 3n + 1 when n is odd, repeated until n = 1. Steps counts every move, and each odd step is later followed by at least one halving.',
    formulaLatex: 'n \\mapsto \\begin{cases} n/2 & n \\text{ even}\\\\ 3n+1 & n \\text{ odd}\\end{cases}',
    workedExample:
      'Starting at 27, the sequence runs 27, 82, 41, 124, 62, 31, 94, 47, 142, 71 and onward. It takes 111 steps, 41 of them odd, and soars to 9,232 before collapsing to 1.',
    faq: [
      {
        question: 'Has the conjecture been proved?',
        answer: 'No. It has been verified by computer for every start up to about 2^68, but no proof is known.',
      },
      {
        question: 'Why start at 27 so often?',
        answer: 'Small though it is, 27 needs 111 steps and peaks above 9,000, an unusually long and high path for its size.',
      },
      {
        question: 'Does the step count mean the longest chain?',
        answer: 'It is the stopping time for that start. Under one million, the start 837,799 takes the most steps, 524.',
      },
    ],
    scenarios: varied('collatz-sequence-calculator', 7, [{ name: 'n', lo: 40, hi: 99999, step: 1 }], [], (v) => `start ${v.n}`),
    introOutputs: ['peak'],
    relatedSlugs: ['fibonacci-number-calculator', 'digital-root-calculator', 'number-of-divisors-calculator'],
    checks: [
      { inputs: {}, expect: { steps: '111', peak: '9,232', first: '27, 82, 41, 124, 62, 31, 94, 47, 142, 71 …', odd: '41' } },
      { inputs: { n: 1 }, expect: { steps: '0', peak: '1', first: '1', odd: '0' } },
      { inputs: { n: 6 }, expect: { steps: '8', peak: '16', first: '6, 3, 10, 5, 16, 8, 4, 2, 1', odd: '2' } },
      { inputs: { n: 97 }, expect: { steps: '118', peak: '9,232', first: '97, 292, 146, 73, 220, 110, 55, 166, 83, 250 …', odd: '43' } },
      {
        inputs: { n: 837799 },
        expect: {
          steps: '524',
          peak: '2,974,984,576',
          first: '837,799, 2,513,398, 1,256,699, 3,770,098, 1,885,049, 5,655,148, 2,827,574, 1,413,787, 4,241,362, 2,120,681 …',
          odd: '195',
        },
      },
    ],
  },
  {
    slug: 'digital-root-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Digital Root Calculator: Digit Sum and Divisibility by 3 and 9',
    h1: 'Digital Root Calculator',
    metaDescription: 'Add the digits of a whole number, repeat until one digit is left, and use the digital root to test divisibility by 3 and 9.',
    about:
      'Add the digits of a number, then add the digits of that total, and keep going until a single digit remains: that digit is the digital root. It equals the remainder on division by nine, with nine standing in for zero, which gives a quick divisibility test for both three and nine and the old accountant trick of casting out nines to check sums. Enter a whole number to see the digit total, the root, the rounds needed and the divisibility verdict.',
    inputs: [whole('n', 'Whole number', 8675309123, 1, 1000000000000000)],
    outputs: [out('sum', 'Sum of the digits', true), out('root', 'Digital root'), out('pers', 'Rounds of digit-adding'), out('div', 'Divisibility by 3 and 9')],
    calculate: (i) => {
      let digits = toD(i.n).toFixed(0);
      const total = [...digits].reduce((a, c) => a + Number(c), 0);
      let rounds = 0;
      while (digits.length > 1) {
        digits = String([...digits].reduce((a, c) => a + Number(c), 0));
        rounds++;
      }
      const root = Number(digits);
      return {
        sum: big(BigInt(total)),
        root: String(root),
        pers: String(rounds),
        div: root === 9 ? 'Divisible by 9 and by 3' : root === 3 || root === 6 ? 'Divisible by 3, not by 9' : 'Not divisible by 3',
      };
    },
    formulaDescription: 'Digital root = 1 + (n − 1) mod 9 for n ≥ 1. A number is divisible by 3 when its digit sum is, and by 9 when its digital root is 9.',
    formulaLatex: 'dr(n) = 1 + ((n-1) \\bmod 9)',
    workedExample:
      '8,675,309,123 has digits adding to 44, then 4 + 4 = 8. The digital root is 8 after two rounds, and since 8 is not 3, 6 or 9 the number is not divisible by 3.',
    faq: [
      {
        question: 'Why does the digit sum keep the remainder mod 9?',
        answer: 'Every power of ten leaves remainder 1 modulo 9, so a number and its digit sum differ by a multiple of nine.',
      },
      {
        question: 'Can a digital root be zero?',
        answer: 'Only for zero itself. Any positive multiple of nine has digital root 9.',
      },
      {
        question: 'What are casting out nines?',
        answer: 'A check on arithmetic: digital roots of the operands must combine, by the same operation, into the digital root of the answer.',
      },
    ],
    scenarios: varied('digital-root-calculator', 7, [{ name: 'n', lo: 1200, hi: 900000000000, step: 1 }], [], (v) => `number ${v.n}`),
    introOutputs: ['pers'],
    relatedSlugs: ['collatz-sequence-calculator', 'modulo-calculator', 'number-of-divisors-calculator'],
    checks: [
      { inputs: {}, expect: { sum: '44', root: '8', pers: '2', div: 'Not divisible by 3' } },
      { inputs: { n: 5 }, expect: { sum: '5', root: '5', pers: '0', div: 'Not divisible by 3' } },
      { inputs: { n: 999999999999999 }, expect: { sum: '135', root: '9', pers: '2', div: 'Divisible by 9 and by 3' } },
      { inputs: { n: 1000000 }, expect: { sum: '1', root: '1', pers: '1', div: 'Not divisible by 3' } },
      { inputs: { n: 39 }, expect: { sum: '12', root: '3', pers: '2', div: 'Divisible by 3, not by 9' } },
      { inputs: { n: 777 }, expect: { sum: '21', root: '3', pers: '2', div: 'Divisible by 3, not by 9' } },
      { inputs: { n: 493193 }, expect: { sum: '29', root: '2', pers: '3', div: 'Not divisible by 3' } },
    ],
  },
  {
    slug: 'pythagorean-triple-generator-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Pythagorean Triple Generator: Euclid Formula from m and n',
    h1: 'Pythagorean Triple Generator',
    metaDescription:
      'Generate a whole-number right triangle from Euclid formula with m, n and an optional scale, and see its perimeter, area and whether it is primitive.',
    about:
      'A Pythagorean triple is a set of three whole numbers where the squares of the two shorter ones add up to the square of the longest, like 3, 4, 5. Euclid showed that choosing two whole numbers m larger than n produces one: the legs are m² − n² and 2mn and the hypotenuse is m² + n². Supply m, n and a multiplier. You get the triple in order, the perimeter, the area and a note on whether it is primitive.',
    inputs: [whole('m', 'm (the larger seed)', 12, 2, 100000), whole('n', 'n (the smaller seed)', 5, 1, 100000), whole('k', 'Scale factor k', 1, 1, 1000)],
    outputs: [out('trip', 'Triple (leg, leg, hypotenuse)', true), out('perim', 'Perimeter'), out('area', 'Area'), out('kind', 'Primitive or scaled')],
    calculate: (i) => {
      const keys = ['trip', 'perim', 'area', 'kind'];
      const m = bi(i.m);
      const n = bi(i.n);
      const k = bi(i.k);
      if (n >= m) return say(keys, 'm must be larger than n');
      const a = k * (m * m - n * n);
      const b = k * 2n * m * n;
      const c = k * (m * m + n * n);
      const g = gcdBig(gcdBig(a, b), c);
      const [lo, hi] = a < b ? [a, b] : [b, a];
      return {
        trip: `${big(lo)}, ${big(hi)}, ${big(c)}`,
        perim: big(a + b + c),
        area: big((a * b) / 2n),
        kind: g === 1n ? 'Primitive triple' : `Scaled triple (common factor ${big(g)})`,
      };
    },
    formulaDescription:
      'For whole numbers m > n > 0, a = k(m² − n²), b = k × 2mn, c = k(m² + n²) satisfy a² + b² = c². The triple is primitive, with no common factor, when m and n are coprime, of opposite parity, and k = 1.',
    formulaLatex: 'a=m^{2}-n^{2},\\quad b=2mn,\\quad c=m^{2}+n^{2}',
    workedExample:
      'With m = 12 and n = 5, a = 144 − 25 = 119, b = 120 and c = 169. Indeed 119² + 120² = 28,561 = 169². The perimeter is 408, the area is 7,140, and since 12 and 5 are coprime with opposite parity the triple is primitive.',
    faq: [
      {
        question: 'Does Euclid formula give every triple?',
        answer: 'Every primitive triple appears once for some m and n, and every other triple is a multiple k of a primitive one.',
      },
      {
        question: 'Why is 16, 30, 34 not primitive?',
        answer: 'Seeds 5 and 3 are both odd, so all three sides come out even and share a factor of 2. It is twice the primitive triple 8, 15, 17.',
      },
      {
        question: 'Is the order of legs fixed?',
        answer: 'The page lists the shorter leg first, whichever of the two formulas produced it.',
      },
    ],
    scenarios: rows(
      ['m', 'n', 'k'],
      [
        [8, 3, 1],
        [15, 4, 1],
        [21, 10, 2],
        [32, 7, 1],
        [40, 9, 3],
        [55, 18, 1],
      ],
      (v) => `m ${v[0]} n ${v[1]} k ${v[2]}`,
    ),
    introOutputs: ['trip'],
    relatedSlugs: ['pythagorean-theorem-calculator', 'right-triangle-calculator', 'gcd-lcm-calculator'],
    checks: [
      { inputs: {}, expect: { trip: '119, 120, 169', perim: '408', area: '7,140', kind: 'Primitive triple' } },
      { inputs: { m: 2, n: 1 }, expect: { trip: '3, 4, 5', perim: '12', area: '6', kind: 'Primitive triple' } },
      { inputs: { m: 3, n: 1, k: 4 }, expect: { trip: '24, 32, 40', perim: '96', area: '384', kind: 'Scaled triple (common factor 8)' } },
      { inputs: { m: 5, n: 3 }, expect: { trip: '16, 30, 34', perim: '80', area: '240', kind: 'Scaled triple (common factor 2)' } },
      { inputs: { m: 9, n: 3 }, expect: { trip: '54, 72, 90', perim: '216', area: '1,944', kind: 'Scaled triple (common factor 18)' } },
      {
        inputs: { m: 4, n: 4 },
        expect: { trip: 'm must be larger than n', perim: 'm must be larger than n', area: 'm must be larger than n', kind: 'm must be larger than n' },
      },
      {
        inputs: { m: 1000, n: 1, k: 7 },
        expect: { trip: '14,000, 6,999,993, 7,000,007', perim: '14,014,000', area: '48,999,951,000', kind: 'Scaled triple (common factor 7)' },
      },
    ],
  },
  {
    slug: 'next-prime-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Number theory',
    title: 'Next Prime and Previous Prime Calculator with Primality Test',
    h1: 'Next Prime and Previous Prime Calculator',
    metaDescription: 'Test whether a whole number is prime, find the nearest prime above and below it, and see the gap to the next one.',
    about:
      'Primes thin out as numbers grow, so the closest prime to a given number can sit surprisingly far away. This page tests the number you type by trial division, naming its smallest factor if it is composite, and then searches in both directions for the nearest primes. That helps when picking a hash table size, a modulus for a checksum or the next prime in a number-theory exercise. Numbers can run up to one trillion in size, and zero or one are handled gracefully too.',
    inputs: [whole('n', 'Whole number', 1000000, 0, 1000000000000)],
    outputs: [
      out('status', 'Is it prime?', true),
      out('nxt', 'Next prime above'),
      out('prev', 'Previous prime below'),
      out('dist', 'Distance to the next prime'),
    ],
    calculate: (i) => {
      const n = bi(i.n);
      const f = n < 2n ? 0n : smallestFactor(n);
      let up = n + 1n;
      while (!isPrimeBig(up)) up++;
      let down = n - 1n;
      while (down >= 2n && !isPrimeBig(down)) down--;
      return {
        status: n < 2n ? 'Neither prime nor composite' : f === n ? 'Prime' : `Composite (smallest factor ${big(f)})`,
        nxt: big(up),
        prev: down >= 2n ? big(down) : 'None (no prime below 2)',
        dist: big(up - n),
      };
    },
    formulaDescription:
      'A number n above 1 is prime if no integer from 2 to √n divides it. The search steps through candidates above and below n, testing each by trial division on 6k ± 1 values. By Bertrand postulate a prime always lies between n and 2n.',
    formulaLatex: 'n \\text{ is prime} \\iff \\nexists\\, d \\in [2,\\sqrt n]:\\ d \\mid n',
    workedExample: '1,000,000 is even, so it is composite with smallest factor 2. The nearest primes are 999,983 below and 1,000,003 above, which is 3 away.',
    faq: [
      {
        question: 'Is 1 a prime?',
        answer: 'No. A prime has exactly two divisors, and 1 has only one. Treating 1 as prime would break unique factorisation.',
      },
      {
        question: 'How big can a gap between primes get?',
        answer: 'Arbitrarily large: n! + 2 up to n! + n are all composite. In practice, gaps near a million average about 14.',
      },
      {
        question: 'Why only up to a trillion?',
        answer:
          'Trial division needs up to a million checks at that size, which a browser handles instantly. Larger numbers would call for probabilistic tests.',
      },
    ],
    scenarios: varied('next-prime-calculator', 7, [{ name: 'n', lo: 1500, hi: 900000000000, step: 1 }], [], (v) => `around ${v.n}`),
    introOutputs: ['nxt'],
    relatedSlugs: ['prime-factorization-calculator', 'number-of-divisors-calculator', 'gcd-lcm-calculator'],
    checks: [
      { inputs: {}, expect: { status: 'Composite (smallest factor 2)', nxt: '1,000,003', prev: '999,983', dist: '3' } },
      { inputs: { n: 97 }, expect: { status: 'Prime', nxt: '101', prev: '89', dist: '4' } },
      { inputs: { n: 1 }, expect: { status: 'Neither prime nor composite', nxt: '2', prev: 'None (no prime below 2)', dist: '1' } },
      { inputs: { n: 2 }, expect: { status: 'Prime', nxt: '3', prev: 'None (no prime below 2)', dist: '1' } },
      { inputs: { n: 0 }, expect: { status: 'Neither prime nor composite', nxt: '2', prev: 'None (no prime below 2)', dist: '2' } },
      { inputs: { n: 999999999989 }, expect: { status: 'Prime', nxt: '1,000,000,000,039', prev: '999,999,999,961', dist: '50' } },
      { inputs: { n: 561 }, expect: { status: 'Composite (smallest factor 3)', nxt: '563', prev: '557', dist: '2' } },
    ],
  },

  // ---------------------------------------------------------------- vectors and matrices
  {
    slug: 'cross-product-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Vectors',
    title: 'Cross Product Calculator: Vector Product, Parallelogram Area and Unit Normal',
    h1: 'Cross Product Calculator',
    metaDescription: 'Compute the cross product of two 3D vectors, with its length (the parallelogram area), the triangle area and the unit normal.',
    about:
      'The cross product of two vectors in space is a third vector perpendicular to both, pointing by the right-hand rule. Its length equals the area of the parallelogram the two vectors span, which makes it the standard tool for surface normals, torque and rotational problems. Provide the components of vectors a and b. The page returns the product vector, its magnitude, half of that as the triangle area, and the unit normal.',
    inputs: [
      comp('ax', 'a, x component', 2),
      comp('ay', 'a, y component', -1),
      comp('az', 'a, z component', 3),
      comp('bx', 'b, x component', 4),
      comp('by', 'b, y component', 5),
      comp('bz', 'b, z component', -2),
    ],
    outputs: [out('cross', 'a × b', true), out('mag', 'Length of a × b (parallelogram area)'), out('tri', 'Triangle area'), out('unit', 'Unit normal')],
    calculate: (i) => {
      const [ax, ay, az, bx, by, bz] = [i.ax, i.ay, i.az, i.bx, i.by, i.bz].map(toD);
      const cx = ay.mul(bz).minus(az.mul(by));
      const cy = az.mul(bx).minus(ax.mul(bz));
      const cz = ax.mul(by).minus(ay.mul(bx));
      const sq = cx.pow(2).plus(cy.pow(2)).plus(cz.pow(2));
      if (sq.isZero()) return { cross: vec3(cx, cy, cz), mag: '0', tri: '0', unit: 'The vectors are parallel, so there is no unit normal' };
      const m = sq.sqrt();
      return {
        cross: vec3(cx, cy, cz),
        mag: fmtNumber(m, 4),
        tri: fmtNumber(m.div(2), 4),
        unit: vec3(cx.div(m), cy.div(m), cz.div(m), (v) => fmtFixed(v, 4)),
      };
    },
    formulaDescription:
      'a × b = (ay bz − az by, az bx − ax bz, ax by − ay bx). Its length is |a| |b| sin θ, the area of the parallelogram. The triangle on a and b has half that area.',
    formulaLatex: '\\vec a \\times \\vec b = (a_y b_z - a_z b_y,\\ a_z b_x - a_x b_z,\\ a_x b_y - a_y b_x)',
    workedExample:
      'For a = (2, −1, 3) and b = (4, 5, −2), the product is (−1 × −2 − 3 × 5, 3 × 4 − 2 × −2, 2 × 5 − (−1) × 4) = (−13, 16, 14). Its length is √621 = 24.9199, so the triangle has area 12.4599.',
    faq: [
      {
        question: 'Does the order of the vectors matter?',
        answer: 'Yes. Swapping them reverses the direction, so a × b = −(b × a). The length is unchanged.',
      },
      {
        question: 'What does a zero cross product mean?',
        answer: 'The vectors are parallel (or one is zero), so they span no area and no unique perpendicular direction exists.',
      },
      {
        question: 'Is there a cross product in two dimensions?',
        answer: 'Not as a vector. Treat the 2D vectors as having z = 0 and the result points along z with the signed area as its only component.',
      },
    ],
    scenarios: rows(
      ['ax', 'ay', 'az', 'bx', 'by', 'bz'],
      [
        [3, 7, -2, -5, 1, 4],
        [0.5, 2.5, 6, 8, -3, 1.5],
        [-9, 4, 4, 2, 2, -7],
        [12, 0, -3, 1, 10, 6],
        [-1, -6, 5, 7, 3, -8],
        [4, 9, 2, -4, 0.5, 11],
      ],
      (v) => `first vector ${v[0]},${v[1]},${v[2]}`,
    ),
    introOutputs: ['unit'],
    relatedSlugs: ['dot-product-calculator', 'vector-projection-calculator', 'vector-magnitude-calculator'],
    checks: [
      { inputs: {}, expect: { cross: '(-13, 16, 14)', mag: '24.9199', tri: '12.4599', unit: '(-0.5217, 0.6421, 0.5618)' } },
      { inputs: { ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0 }, expect: { cross: '(0, 0, 1)', mag: '1', tri: '0.5', unit: '(0.0000, 0.0000, 1.0000)' } },
      {
        inputs: { ax: 1.5, ay: 2, az: -4, bx: -3, by: 0.5, bz: 8 },
        expect: { cross: '(18, 0, 6.75)', mag: '19.224', tri: '9.612', unit: '(0.9363, 0.0000, 0.3511)' },
      },
      {
        inputs: { ax: 2, ay: 4, az: 6, bx: 1, by: 2, bz: 3 },
        expect: { cross: '(0, 0, 0)', mag: '0', tri: '0', unit: 'The vectors are parallel, so there is no unit normal' },
      },
      {
        inputs: { ax: 0, ay: 0, az: 0, bx: 1, by: 2, bz: 3 },
        expect: { cross: '(0, 0, 0)', mag: '0', tri: '0', unit: 'The vectors are parallel, so there is no unit normal' },
      },
    ],
  },
  {
    slug: 'vector-projection-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Vectors',
    title: 'Vector Projection Calculator: Component of a Along b',
    h1: 'Vector Projection Calculator',
    metaDescription: 'Project vector a onto vector b in 3D and get the scalar component, the projected vector and the perpendicular remainder.',
    about:
      'Projecting a onto b asks how much of a points in the direction of b. The answer comes in two flavours: a signed length along b, and the vector that length describes. Whatever is left over is perpendicular to b. This split into parallel and perpendicular parts is used for work done by a force along a path, for shadows, and for building orthogonal bases. Enter both vectors to get the three pieces and the length of b.',
    inputs: [
      comp('ax', 'a, x component', 5),
      comp('ay', 'a, y component', -2),
      comp('az', 'a, z component', 4),
      comp('bx', 'b, x component', 2),
      comp('by', 'b, y component', 3),
      comp('bz', 'b, z component', 6),
    ],
    outputs: [
      out('scalar', 'Scalar projection of a on b', true),
      out('proj', 'Projection vector'),
      out('rej', 'Perpendicular part of a'),
      out('lenb', 'Length of b'),
    ],
    calculate: (i) => {
      const keys = ['scalar', 'proj', 'rej', 'lenb'];
      const [ax, ay, az, bx, by, bz] = [i.ax, i.ay, i.az, i.bx, i.by, i.bz].map(toD);
      const bb = bx.pow(2).plus(by.pow(2)).plus(bz.pow(2));
      if (bb.isZero()) return say(keys, 'Vector b must not be the zero vector');
      const dot = ax.mul(bx).plus(ay.mul(by)).plus(az.mul(bz));
      const lb = bb.sqrt();
      const f = dot.div(bb);
      const [px, py, pz] = [bx.mul(f), by.mul(f), bz.mul(f)];
      return {
        scalar: fmtFixed(dot.div(lb), 4),
        proj: vec3(px, py, pz),
        rej: vec3(ax.minus(px), ay.minus(py), az.minus(pz)),
        lenb: fmtNumber(lb, 4),
      };
    },
    formulaDescription:
      'Scalar projection = (a · b) ÷ |b|. Projection vector = ((a · b) ÷ |b|²) × b. The perpendicular part is a minus the projection, and it has zero dot product with b.',
    formulaLatex: '\\operatorname{proj}_{\\vec b}\\vec a = \\dfrac{\\vec a\\cdot\\vec b}{|\\vec b|^{2}}\\,\\vec b',
    workedExample:
      'For a = (5, −2, 4) and b = (2, 3, 6): a · b = 10 − 6 + 24 = 28 and |b| = 7. The scalar projection is 4 and the vector is (28 ÷ 49) × b = (1.1429, 1.7143, 3.4286), leaving (3.8571, −3.7143, 0.5714) at right angles to b.',
    faq: [
      {
        question: 'Can the scalar projection be negative?',
        answer: 'Yes. A negative value means a leans against the direction of b, with an angle between them above 90 degrees.',
      },
      {
        question: 'Is projecting a on b the same as b on a?',
        answer: 'No. They share the dot product but divide by different lengths, so the results generally differ.',
      },
      {
        question: 'How do I check the split?',
        answer: 'Add the projection and the perpendicular part to recover a, and confirm the perpendicular part dotted with b is zero.',
      },
    ],
    scenarios: rows(
      ['ax', 'ay', 'az', 'bx', 'by', 'bz'],
      [
        [6, -3, 8, 1, 2, -2],
        [-4, 9, 0.5, 3, 3, 1],
        [10, 5, -7, -2, 6, 4],
        [2.5, -8, 3, 0, 5, 12],
        [-6, -1, 9, 7, -4, 2],
        [1, 11, -5, 8, 1, 3],
      ],
      (v) => `onto ${v[3]},${v[4]},${v[5]}`,
    ),
    introOutputs: ['proj'],
    relatedSlugs: ['dot-product-calculator', 'cross-product-calculator', 'vector-magnitude-calculator'],
    checks: [
      { inputs: {}, expect: { scalar: '4.0000', proj: '(1.1429, 1.7143, 3.4286)', rej: '(3.8571, -3.7143, 0.5714)', lenb: '7' } },
      { inputs: { ax: 3, ay: 4, az: 0, bx: 1, by: 0, bz: 0 }, expect: { scalar: '3.0000', proj: '(3, 0, 0)', rej: '(0, 4, 0)', lenb: '1' } },
      { inputs: { ax: 1, ay: 2, az: 3, bx: -2, by: 1, bz: 0 }, expect: { scalar: '0.0000', proj: '(0, 0, 0)', rej: '(1, 2, 3)', lenb: '2.2361' } },
      {
        inputs: { ax: -1.5, ay: 0.5, az: 2, bx: 0.5, by: -2, bz: 1.25 },
        expect: { scalar: '0.3111', proj: '(0.0645, -0.2581, 0.1613)', rej: '(-1.5645, 0.7581, 1.8387)', lenb: '2.4109' },
      },
      {
        inputs: { ax: 1, ay: 1, az: 1, bx: 0, by: 0, bz: 0 },
        expect: {
          scalar: 'Vector b must not be the zero vector',
          proj: 'Vector b must not be the zero vector',
          rej: 'Vector b must not be the zero vector',
          lenb: 'Vector b must not be the zero vector',
        },
      },
    ],
  },
  {
    slug: 'matrix-2x2-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Matrices',
    title: '2x2 Matrix Calculator: Determinant, Inverse and Eigenvalues',
    h1: '2x2 Matrix Calculator',
    metaDescription: 'Enter a two-by-two matrix to get its determinant, trace, inverse and eigenvalues, including complex pairs.',
    about:
      'A two-by-two matrix is small enough that every important property has a closed form. The determinant says whether it flips or flattens the plane, the trace is the sum of the diagonal, the inverse undoes the matrix when it exists, and the eigenvalues are the stretch factors along special directions. Type the four entries row by row. The page lists all four results and switches to a complex pair when the matrix rotates rather than stretches.',
    inputs: [comp('a', 'Row 1, column 1', 4), comp('b', 'Row 1, column 2', 7), comp('c', 'Row 2, column 1', 2), comp('d', 'Row 2, column 2', 6)],
    outputs: [out('det', 'Determinant', true), out('trace', 'Trace'), out('inv', 'Inverse'), out('eig', 'Eigenvalues')],
    calculate: (i) => {
      const [a, b, c, d] = [i.a, i.b, i.c, i.d].map(toD);
      const det = a.mul(d).minus(b.mul(c));
      const tr = a.plus(d);
      const f = (x: Dec): string => fmtNumber(x, 4);
      const inv = det.isZero()
        ? 'Singular: the determinant is zero, so there is no inverse'
        : `[[${f(d.div(det))}, ${f(b.neg().div(det))}], [${f(c.neg().div(det))}, ${f(a.div(det))}]]`;
      const disc = tr.pow(2).minus(det.mul(4));
      const eig = disc.gte(0)
        ? `${fmtFixed(tr.plus(disc.sqrt()).div(2), 4)} and ${fmtFixed(tr.minus(disc.sqrt()).div(2), 4)}`
        : `${fmtFixed(tr.div(2), 4)} ± ${fmtFixed(disc.neg().sqrt().div(2), 4)}i`;
      return { det: f(det), trace: f(tr), inv, eig };
    },
    formulaDescription:
      'det = ad − bc, trace = a + d. Inverse = (1 ÷ det) × [[d, −b], [−c, a]]. Eigenvalues solve λ² − trace × λ + det = 0, so λ = (trace ± √(trace² − 4 det)) ÷ 2.',
    formulaLatex: 'A^{-1} = \\dfrac{1}{ad-bc}\\begin{pmatrix} d & -b\\\\ -c & a\\end{pmatrix}',
    workedExample:
      'For [[4, 7], [2, 6]], det = 24 − 14 = 10 and trace = 10. The inverse is [[0.6, −0.7], [−0.2, 0.4]]. The eigenvalues solve λ² − 10λ + 10 = 0, giving 8.8730 and 1.1270.',
    faq: [
      {
        question: 'When is a matrix singular?',
        answer: 'When the determinant is zero. It then collapses the plane onto a line and cannot be undone.',
      },
      {
        question: 'What do complex eigenvalues mean?',
        answer: 'The transformation rotates every direction, so no real line keeps its direction. A quarter-turn matrix has eigenvalues ±i.',
      },
      {
        question: 'How do the eigenvalues connect to the determinant?',
        answer: 'Their product is the determinant and their sum is the trace.',
      },
    ],
    scenarios: rows(
      ['a', 'b', 'c', 'd'],
      [
        [3, -2, 5, 1],
        [7, 1, -4, 2],
        [0.5, 3, 2, 1.5],
        [-6, 4, 9, -3],
        [2, 8, -1, 5],
        [9, 0, 3, 11],
      ],
      (v) => `top row ${v[0]} and ${v[1]}`,
    ),
    introOutputs: ['inv'],
    relatedSlugs: ['matrix-determinant-3x3-calculator', 'quadratic-formula-calculator', 'two-variable-linear-system-calculator'],
    checks: [
      { inputs: {}, expect: { det: '10', trace: '10', inv: '[[0.6, -0.7], [-0.2, 0.4]]', eig: '8.8730 and 1.1270' } },
      { inputs: { a: 1, b: 2, c: 3, d: 4 }, expect: { det: '-2', trace: '5', inv: '[[-2, 1], [1.5, -0.5]]', eig: '5.3723 and -0.3723' } },
      {
        inputs: { a: 2, b: 4, c: 1, d: 2 },
        expect: { det: '0', trace: '4', inv: 'Singular: the determinant is zero, so there is no inverse', eig: '4.0000 and 0.0000' },
      },
      { inputs: { a: 0, b: -1, c: 1, d: 0 }, expect: { det: '1', trace: '0', inv: '[[0, 1], [-1, 0]]', eig: '0.0000 ± 1.0000i' } },
      { inputs: { a: 3, b: 0.5, c: -1.5, d: 2 }, expect: { det: '6.75', trace: '5', inv: '[[0.2963, -0.0741], [0.2222, 0.4444]]', eig: '2.5000 ± 0.7071i' } },
      { inputs: { a: 2, b: 0, c: 0, d: 2 }, expect: { det: '4', trace: '4', inv: '[[0.5, 0], [0, 0.5]]', eig: '2.0000 and 2.0000' } },
    ],
  },
  {
    slug: 'matrix-determinant-3x3-calculator',
    category: 'math',
    tier: 3,
    subCluster: 'Matrices',
    title: '3x3 Matrix Determinant Calculator with Cofactors',
    h1: '3x3 Matrix Determinant Calculator',
    metaDescription: 'Calculate the determinant of a three-by-three matrix by cofactor expansion, with its trace, invertibility and first-row cofactors.',
    about:
      'The determinant of a three-by-three matrix is the signed volume of the box its rows span. It is zero exactly when the rows lie in one plane, which is when the matrix cannot be inverted and a linear system has no single answer. Expansion along the first row combines three small two-by-two determinants called minors. Type the nine entries to get the determinant, the trace, the invertibility verdict and the three cofactors used in the expansion.',
    inputs: [
      comp('a11', 'Row 1, column 1', 2),
      comp('a12', 'Row 1, column 2', -1),
      comp('a13', 'Row 1, column 3', 3),
      comp('a21', 'Row 2, column 1', 4),
      comp('a22', 'Row 2, column 2', 0),
      comp('a23', 'Row 2, column 3', 1),
      comp('a31', 'Row 3, column 1', -2),
      comp('a32', 'Row 3, column 2', 5),
      comp('a33', 'Row 3, column 3', 6),
    ],
    outputs: [out('det', 'Determinant', true), out('trace', 'Trace'), out('status', 'Invertible?'), out('cof', 'First-row cofactors C11, C12, C13')],
    calculate: (i) => {
      const [a, b, c, d, e, f, g, h, k] = [i.a11, i.a12, i.a13, i.a21, i.a22, i.a23, i.a31, i.a32, i.a33].map(toD);
      const c11 = e.mul(k).minus(f.mul(h));
      const c12 = d.mul(k).minus(f.mul(g)).neg();
      const c13 = d.mul(h).minus(e.mul(g));
      const det = a.mul(c11).plus(b.mul(c12)).plus(c.mul(c13));
      const fmt = (x: Dec): string => fmtNumber(x, 6);
      return {
        det: fmt(det),
        trace: fmt(a.plus(e).plus(k)),
        status: det.isZero() ? 'Singular (no inverse)' : 'Invertible',
        cof: `${fmt(c11)}, ${fmt(c12)}, ${fmt(c13)}`,
      };
    },
    formulaDescription:
      'det = a11 × C11 + a12 × C12 + a13 × C13, where C1j = (−1)^(1+j) times the determinant left after deleting row 1 and column j. Equivalently the rule of Sarrus: add the three down-right diagonals and subtract the three down-left ones.',
    formulaLatex: '\\det A = a_{11}C_{11} + a_{12}C_{12} + a_{13}C_{13}',
    workedExample:
      'For rows (2, −1, 3), (4, 0, 1), (−2, 5, 6), the cofactors are C11 = −5, C12 = −26 and C13 = 20. Then det = 2 × (−5) + (−1) × (−26) + 3 × 20 = 76. The trace is 8 and the matrix is invertible.',
    faq: [
      {
        question: 'What does the sign alternation do?',
        answer: 'Cofactors follow a checkerboard of plus and minus signs starting with plus at the top left, which keeps the expansion consistent.',
      },
      {
        question: 'Why is the 1-2-3, 4-5-6, 7-8-9 matrix singular?',
        answer: 'Its rows form an arithmetic progression, so the third row equals twice the second minus the first. The rows are not independent.',
      },
      {
        question: 'Does expanding along another row change the answer?',
        answer: 'No. Any row or column gives the same determinant, if the right signs are used.',
      },
    ],
    scenarios: rows(
      ['a11', 'a12', 'a13', 'a21', 'a22', 'a23', 'a31', 'a32', 'a33'],
      [
        [3, 2, -1, 0, 4, 5, 1, -3, 2],
        [7, 0, 2, -1, 6, 3, 4, 1, -5],
        [1.5, 2, 0, 3, -2.5, 4, 0, 1, 6],
        [5, -4, 2, 2, 8, -1, -3, 0, 7],
        [9, 1, 1, 0, 2, 5, 6, -2, 3],
        [-2, 3, 7, 4, 1, -6, 8, 5, 0],
      ],
      (v) => `diagonal ${v[0]}, ${v[4]}, ${v[8]}`,
    ),
    introOutputs: ['cof'],
    relatedSlugs: ['matrix-2x2-calculator', 'two-variable-linear-system-calculator', 'cross-product-calculator'],
    checks: [
      { inputs: {}, expect: { det: '76', trace: '8', status: 'Invertible', cof: '-5, -26, 20' } },
      {
        inputs: { a11: 1, a12: 0, a13: 0, a21: 0, a22: 1, a23: 0, a31: 0, a32: 0, a33: 1 },
        expect: { det: '1', trace: '3', status: 'Invertible', cof: '1, 0, 0' },
      },
      {
        inputs: { a11: 1, a12: 2, a13: 3, a21: 4, a22: 5, a23: 6, a31: 7, a32: 8, a33: 9 },
        expect: { det: '0', trace: '15', status: 'Singular (no inverse)', cof: '-3, 6, -3' },
      },
      {
        inputs: { a11: 0.5, a12: 1.5, a13: -2, a21: 3, a22: 0.25, a23: 4, a31: -1, a32: 2, a33: 1 },
        expect: { det: '-26.875', trace: '1.75', status: 'Invertible', cof: '-7.75, -7, 6.25' },
      },
      {
        inputs: { a11: 6, a12: 1, a13: 1, a21: 4, a22: -2, a23: 5, a31: 2, a32: 8, a33: 7 },
        expect: { det: '-306', trace: '11', status: 'Invertible', cof: '-54, -18, 36' },
      },
    ],
  },
];

export default function generate(): CalculatorConfig[] {
  return SPECS.map(defineCalculator);
}
