import { cn } from '@/lib/utils';
import { sceneOf, type SceneKey } from '@/lib/domainTheme';

function Arches({ x, y, n, w, h }: { x: number; y: number; n: number; w: number; h: number }) {
  const p = w * 0.17;
  const r = (w - 2 * p) / 2;
  return Array.from({ length: n }, (_, k) => {
    const a = x + k * w;
    return (
      <g key={k}>
        <path fill="#f8dcc6" d={`M${a} ${y}h${w}v${h}h${-p}V${y + h * 0.3 + r}a${r} ${r} 0 0 0 ${-2 * r} 0V${y + h}h${-p}z`} />
        <path fill="#c98d6c" opacity=".55" d={`M${a + w - p} ${y + h}V${y + h * 0.3 + r}q0 ${-r * 0.5} ${-r * 0.3} ${-r * 0.75}v${h - (h * 0.3 + r) + r * 0.75}z`} />
      </g>
    );
  });
}

function Bubble({ x, y, w, h, fill, shadow, ink, text, right }: { x: number; y: number; w: number; h: number; fill: string; shadow: string; ink: string; text: string; right?: boolean }) {
  return (
    <g>
      <path fill={shadow} opacity=".5" d={`M${x + 10} ${y + 12}h${w}v${h}h${-w}z`} />
      <rect x={x} y={y} width={w} height={h} rx="26" fill={fill} />
      <path fill={fill} d={`M${right ? x + w - 70 : x + 36} ${y + h - 4}h40l${right ? 26 : -26} 40z`} />
      <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" fontWeight="700" fontSize="34" fill={ink} className="font-display">
        {text}
      </text>
    </g>
  );
}

const English = () => (
  <>
    <circle cx="930" cy="130" r="210" fill="#4661f2" />
    <path d="M430 560Q640 390 860 450T1200 380V560z" fill="#2239b8" />
    <path d="M560 560Q800 470 1000 500T1200 460V560z" fill="#182a8f" />
    <Bubble x={640} y={70} w={250} h={96} fill="#fff" shadow="#182a8f" ink="#2f4be0" text="find out" />
    <Bubble x={900} y={190} w={240} h={96} fill="#ffcf4a" shadow="#182a8f" ink="#171c33" text="give up" right />
    <Bubble x={600} y={262} w={340} h={96} fill="#ff7d66" shadow="#182a8f" ink="#171c33" text="come up with" />
    <Bubble x={930} y={372} w={210} h={86} fill="#dfe5ff" shadow="#0f1c66" ink="#2f4be0" text="pick up" right />
  </>
);

const History = () => (
  <>
    <circle cx="860" cy="170" r="120" fill="#f28b5b" />
    <circle cx="860" cy="170" r="180" fill="#f28b5b" opacity=".25" />
    <path d="M300 560Q430 390 600 370t300-60 300 20V560z" fill="#9c301b" />
    <Arches x={560} y={250} n={9} w={74} h={120} />
    <path fill="#fff0e2" d="M552 236h680v16H552z" />
    <Arches x={560} y={370} n={9} w={74} h={190} />
    <path fill="#fff0e2" d="M552 362h680v14H552z" />
    <path d="M420 560q200-70 420-40t380-20v60z" fill="#6e2010" />
    {[[600, 470], [640, 490], [1090, 460], [1130, 478]].map(([x = 0, y = 0]) => (
      <path key={x} fill="#3d1810" d={`M${x} ${y + 70}q-22-60 0-130 22 70 0 130z`} />
    ))}
  </>
);

const Rhetoric = () => (
  <>
    {[['#0f7d76', 330], ['#149088', 265], ['#25a79d', 200], ['#5cc9bf', 135]].map(([fill, r]) => (
      <circle key={r} cx="860" cy="215" r={r} fill={String(fill)} />
    ))}
    <path fill="#f7f3e8" d="M770 300h190l-18 200H788z" />
    <path fill="#cfc8b2" d="M900 300h60l-18 200h-50z" />
    <path fill="#fff" d="M750 280h230v26H750z" />
    <path d="M865 280V200" stroke="#122a29" strokeWidth="9" />
    <rect x="843" y="128" width="44" height="82" rx="22" fill="#122a29" />
    <path d="M848 160h34M848 176h34" stroke="#5cc9bf" strokeWidth="4" />
    {[560, 660, 760, 880, 990, 1100, 1180].map((x, k) => (
      <g key={x} fill={k % 2 ? '#063f3c' : '#04302e'}>
        <circle cx={x} cy={470 + (k % 2) * 12} r="36" />
        <path d={`M${x - 66} 570q0-66 66-66t66 66z`} />
      </g>
    ))}
  </>
);

const Humor = () => (
  <>
    <path fill="#ffd45c" d="M880-20 640 520h480z" />
    <ellipse cx="880" cy="506" rx="250" ry="34" fill="#fff0b8" />
    <path fill="#d48f00" d="M400 520h820v60H400z" />
    <path fill="#c22d3b" d="M1060-10h160v580h-120q60-280-40-580z" />
    <path fill="#93192a" d="M1120-10h36q50 300-10 580h-34q50-300 8-580zM1190-10h30v580h-24q26-300-6-580z" />
    <ellipse cx="850" cy="508" rx="52" ry="10" fill="#171c33" />
    <path d="M850 505V210" stroke="#171c33" strokeWidth="10" />
    <g transform="rotate(-24 850 200)">
      <rect x="828" y="120" width="44" height="96" rx="12" fill="#171c33" />
      <rect x="822" y="92" width="56" height="58" rx="28" fill="#5a617c" />
      <path d="M826 112h48M826 128h48" stroke="#171c33" strokeWidth="4" />
    </g>
    <path fill="#7a4a12" d="M940 392h110v14H940zM952 406h12l-10 104h-12zM1026 406h12l12 104h-12z" />
    <path fill="#dff3ff" d="M974 346h34l-5 46h-24z" />
    <path fill="#8fd0f0" d="M976 364h30l-3 28h-24z" />
  </>
);

/** Shelves and a lamp, drawn with the domain's own colours: works for any custom domain. */
const Custom = () => (
  <>
    <circle cx="900" cy="150" r="220" className="fill-domain-on" opacity=".12" />
    <circle cx="900" cy="150" r="140" className="fill-domain-on" opacity=".14" />
    <path d="M430 560Q640 420 860 460T1200 400V560z" fill="#000" opacity=".18" />
    <g className="fill-domain-on">
      <path opacity=".95" d="M600 486h560v18H600z" />
      <path opacity=".95" d="M660 276h500v18H660z" />
      {[[640, 340, 46], [694, 320, 38], [740, 352, 54], [1000, 330, 44], [1052, 346, 60]].map(([x = 0, y = 0, w = 0], k) => (
        <rect key={x} x={x} y={y} width={w} height={486 - y} rx="6" opacity={k % 2 ? 0.55 : 0.8} />
      ))}
      {[[700, 150, 40], [748, 172, 52], [1010, 140, 44], [1062, 166, 38], [1106, 156, 34]].map(([x = 0, y = 0, w = 0], k) => (
        <rect key={x} x={x} y={y} width={w} height={276 - y} rx="6" opacity={k % 2 ? 0.8 : 0.5} />
      ))}
      <path d="M850 486h90l-34-20v-60h-22v60z" />
      <path opacity=".9" d="M836 406h118l-26-62h-66z" />
    </g>
  </>
);

const ART: Record<SceneKey, () => React.JSX.Element> = { english: English, history: History, rhetoric: Rhetoric, humor: Humor, custom: Custom };

/** Crop of each scene for small, wide tiles. */
const MOTIF: Record<SceneKey, string> = {
  english: '590 60 560 190',
  history: '620 90 560 280',
  rhetoric: '580 90 560 220',
  humor: '620 80 560 190',
  custom: '620 130 560 220',
};

/** Decorative scene of a domain. `compact` frames only the main motif, for small tiles. */
export function Scene({ domainId, compact, className }: { domainId: string | null; compact?: boolean; className?: string }) {
  const key = sceneOf(domainId);
  const Art = ART[key];
  return (
    <svg viewBox={compact ? MOTIF[key] : '0 0 1200 560'} preserveAspectRatio={compact ? 'xMidYMid slice' : 'xMaxYMid slice'} aria-hidden="true" data-scene={key} className={cn('pointer-events-none absolute inset-0 size-full', className)}>
      <Art />
    </svg>
  );
}
