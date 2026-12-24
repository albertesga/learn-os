/** «1 repaso», «3 repasos», «1.115 tarjetas». */
export const counted = (n: number, one: string, many: string) => `${n.toLocaleString('es')} ${n === 1 ? one : many}`;
