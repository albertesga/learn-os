/** Lower case and without accents, to search the way people type. */
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/** «24 de diciembre de 2026», from a `YYYY-MM-DD` day. */
export const longDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
