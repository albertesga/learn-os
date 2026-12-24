/** Built-in domains with their own colour and scene. The rest get one of a fixed list. */
const BUILT_IN = ['english', 'history', 'rhetoric', 'humor'] as const;
export type SceneKey = (typeof BUILT_IN)[number] | 'custom';
const CUSTOM_COLOURS = 4;

const isBuiltIn = (id: string): id is (typeof BUILT_IN)[number] => (BUILT_IN as readonly string[]).includes(id);

/** Same name, same colour: a custom domain keeps its colour whatever its position or the order of the list. */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + (c.codePointAt(0) ?? 0)) >>> 0, 7);

/** Class that sets the domain colours (`bg-domain`, `text-domain-on`, `bg-domain-soft`, `text-domain-text`). */
export function domainClass(id: string | null | undefined): string {
  if (!id) return 'd-neutral';
  return isBuiltIn(id) ? `d-${id}` : `d-custom-${hash(id) % CUSTOM_COLOURS}`;
}

export const sceneOf = (id: string | null | undefined): SceneKey => (id && isBuiltIn(id) ? id : 'custom');
