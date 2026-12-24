/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/index.css', 'utf8');
const [light, dark] = css.split('@media (prefers-color-scheme: dark)') as [string, string];

const colours = (block: string) => Object.fromEntries([...block.matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]));
const domains = (block: string) =>
  Object.fromEntries(
    [...block.matchAll(/\.(d-[\w-]+) \{([^}]+)\}/g)].map((m) => [m[1]!, Object.fromEntries([...m[2]!.matchAll(/--(d[\w-]*): (#[0-9a-f]{6});/g)].map((v) => [v[1]!, v[2]!]))]),
  );

/** WCAG 2 relative luminance and contrast ratio. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const mix = (top: string, under: string, alpha: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(top.slice(i, i + 2), 16) * alpha + parseInt(under.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, '0')).join('')}`;

const base = colours(light);
const themes = {
  claro: { c: base, d: domains(light) },
  oscuro: { c: { ...base, ...colours(dark) }, d: Object.fromEntries(Object.entries(domains(light)).map(([k, v]) => [k, { ...v, ...domains(dark)[k] }])) },
};

describe.each(Object.entries(themes))('contraste en modo %s (mínimo 4,5:1)', (_, { c, d }) => {
  const pairs: [string, string, string][] = [
    ['texto', c.foreground!, c.background!],
    ['texto sobre gris', c.foreground!, c.muted!],
    ['texto secundario', c['muted-foreground']!, c.background!],
    ['texto secundario sobre gris', c['muted-foreground']!, c.muted!],
    ['botón principal', c['primary-foreground']!, c.primary!],
    ['acento', c['accent-foreground']!, c.accent!],
    ['error', c.destructive!, c['destructive-soft']!],
    ['aviso', c['warning-foreground']!, c['warning-soft']!],
    ['acierto', c['success-foreground']!, c['success-soft']!],
    ['información', c['info-foreground']!, c['info-soft']!],
    ['barra lateral', c['rail-foreground']!, c.rail!],
  ];
  it.each(pairs)('%s', (_name, a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5));

  it.each(Object.entries(d))('dominio %s', (_name, v) => {
    expect(contrast(v['d-on']!, v.d!)).toBeGreaterThanOrEqual(4.5);
    // Example box of a new card: `bg-domain-on/8` over the colour of the domain.
    expect(contrast(v['d-on']!, mix(v['d-on']!, v.d!, 0.08))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(v['d-text']!, v['d-soft']!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(v['d-text']!, c.background!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.foreground!, v['d-soft']!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c['muted-foreground']!, v['d-soft']!)).toBeGreaterThanOrEqual(4.5);
  });
});

it('encuentra los nueve colores de dominio en los dos modos', () => {
  expect(Object.keys(domains(light))).toHaveLength(9);
  expect(Object.keys(domains(dark)).sort()).toEqual(Object.keys(domains(light)).sort());
});
