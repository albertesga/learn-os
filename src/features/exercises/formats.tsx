import type { ReactNode } from 'react';
import type { Format } from '@/lib/ipc/lesson';

/** Name, one-line description and drawing of the formats offered in "Practicar". */
interface FormatInfo {
  name: string;
  description: string;
  picture: ReactNode;
}

const fill = { fill: 'currentColor', stroke: 'none' } as const;

export const FORMAT_INFO: Partial<Record<Format, FormatInfo>> = {
  match: {
    name: 'Emparejar',
    description: 'Une cada término con su significado.',
    picture: <><path d="M20 22h70M20 62h70M150 22h70M150 62h70" strokeWidth="16" /><path d="M92 22 148 62M92 62l56-40" strokeWidth="5" /></>,
  },
  listen: {
    name: 'Escucha y elige',
    description: 'Reconoce la expresión de oído.',
    picture: <path d="M90 30v24M106 18v48M122 8v68M138 22v40M154 32v20" strokeWidth="9" />,
  },
  dictation: {
    name: 'Dictado',
    description: 'Escribe la frase que oyes.',
    picture: <><path d="M50 24v36M66 14v56M82 28v28" strokeWidth="8" /><path d="M112 58h90M112 34h60" strokeWidth="7" /></>,
  },
  order_words: {
    name: 'Ordena la frase',
    description: 'Construye la frase palabra a palabra.',
    picture: <><rect x="18" y="12" width="60" height="24" rx="8" {...fill} /><rect x="86" y="12" width="44" height="24" rx="8" {...fill} /><path d="M18 66h200" strokeWidth="5" /><rect x="138" y="30" width="66" height="24" rx="8" strokeWidth="5" transform="rotate(-9 170 42)" /></>,
  },
  translate: {
    name: 'Escribe la traducción',
    description: 'Se corrige sola y admite erratas leves.',
    picture: <><rect x="18" y="18" width="204" height="48" rx="12" strokeWidth="6" /><path d="M40 32v20M56 42h60" strokeWidth="7" /></>,
  },
  say: {
    name: 'Dilo en inglés',
    description: 'Di la frase entera antes de verla.',
    picture: <><path d="M24 12h112v42H66L44 72V54H24z" {...fill} /><path d="M160 24q14 18 0 36M182 14q22 28 0 56" strokeWidth="7" /></>,
  },
  speak: {
    name: 'Tarea oral',
    description: 'Prepárate, habla y compara con un modelo.',
    picture: <><rect x="58" y="6" width="28" height="44" rx="14" {...fill} /><path d="M44 36q0 26 28 26t28-26M72 62v16" strokeWidth="6" /><path d="M132 22h84M132 42h84M132 62h50" strokeWidth="7" /></>,
  },
  timeline: {
    name: 'Línea del tiempo',
    description: 'Coloca los hechos en orden.',
    picture: <><path d="M14 42h212" strokeWidth="7" /><g {...fill}><circle cx="44" cy="42" r="15" /><circle cx="116" cy="42" r="15" /><circle cx="190" cy="42" r="15" /></g></>,
  },
  century: {
    name: '¿En qué siglo?',
    description: 'Sitúa el hecho en la escala.',
    picture: <><path d="M16 56h208M16 44v24M58 48v16M100 48v16M142 48v16M184 48v16M224 44v24" strokeWidth="6" /><path d="M128 34 112 8h32z" {...fill} /></>,
  },
  who: {
    name: 'Pistas',
    description: 'Adivina con las mínimas pistas.',
    picture: <><circle cx="120" cy="28" r="18" {...fill} /><path d="M80 78q0-28 40-28t40 28z" {...fill} /><path d="M178 20q14-14 24 0 6 12-12 20M190 56v1" strokeWidth="7" /></>,
  },
  before: {
    name: '¿Qué fue antes?',
    description: 'Dos hechos, una decisión rápida.',
    picture: <><rect x="24" y="14" width="80" height="56" rx="12" {...fill} /><rect x="136" y="14" width="80" height="56" rx="12" strokeWidth="6" /></>,
  },
  device: {
    name: 'Caza el recurso',
    description: 'Reconoce la técnica en un ejemplo.',
    picture: <><path d="M20 24h200M20 44h56M172 44h48M20 64h120" strokeWidth="7" /><rect x="82" y="33" width="84" height="22" rx="8" {...fill} /></>,
  },
  true_false: {
    name: 'Verdadero o falso',
    description: 'Detecta la definición cambiada.',
    picture: <><circle cx="76" cy="42" r="32" {...fill} /><path d="m60 42 11 11 22-22" className="stroke-domain-soft" strokeWidth="7" /><circle cx="164" cy="42" r="30" strokeWidth="6" /><path d="m154 32 20 20M174 32l-20 20" strokeWidth="6" /></>,
  },
  minute: {
    name: 'Argumento de un minuto',
    description: 'Defiende una idea con cronómetro.',
    picture: <><circle cx="120" cy="44" r="33" strokeWidth="7" /><path d="M120 44V26M108 5h24" strokeWidth="7" /></>,
  },
  technique: {
    name: '¿Qué técnica es?',
    description: 'Lee el ejemplo y nombra el mecanismo.',
    picture: <><path d="M30 14h120v40H70l-22 18V54H30z" {...fill} /><path d="M182 26q14-16 26 0 6 14-14 22M194 64v1" strokeWidth="7" /></>,
  },
  punchlines: {
    name: 'Tres remates',
    description: 'Una premisa, tres finales tuyos.',
    picture: <path d="M20 18h90M20 42h130M20 66h180" strokeWidth="12" />,
  },
};
