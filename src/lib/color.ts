// Colour arithmetic shared by tables and charts. Port of football_stuff's
// charts/qb_form.py helpers (_mix, _luminance, _ink_on, cell_fill).
import tokens from './chart-tokens.json';

const c = tokens.color;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `color` mixed into `base`: 0 gives `base`, 1 gives `color`. */
export function mix(base: string, color: string, share: number): string {
  const a = rgb(base), b = rgb(color);
  return '#' + a.map((v, i) => Math.round((1 - share) * v + share * b[i]).toString(16).padStart(2, '0')).join('');
}

function luminance(hex: string) {
  const lin = rgb(hex).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** Text or background colour, whichever contrasts more with `fill`. */
export function inkOn(fill: string): string {
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  return contrast(c.text, fill) >= contrast(c.background, fill) ? c.text : c.background;
}

/** The strongest fill, as a share of the colour mixed in: "much worse" while the value stays legible. */
const MAX_FILL = 0.7;

/**
 * A table cell's fill: positive when `value` beats `reference` in the row's
 * `better` direction, negative when worse, stronger the further it is, full
 * strength from `reach` out. Null for a row with no better direction.
 */
export function cellFill(value: number, reference: number, better: number, reach: number): string | null {
  if (better === 0) return null;
  const signed = ((value - reference) * better) / reach;
  return mix(c.background, signed > 0 ? c.positive : c.negative, Math.min(1, Math.abs(signed)) * MAX_FILL);
}
