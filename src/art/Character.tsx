/** Original characters, drawn from parts. Each has its own face, hair, clothes and job. */
import type { ReactNode } from 'react';

export type Mood = 'sure' | 'happy' | 'shock' | 'sad' | 'think' | 'nervous';
interface Look {
  name: string; job: string; skin: string; hair: string; top: string; trim: string;
  head: 'round' | 'tall' | 'wide' | 'soft';
  style: 'bun' | 'bob' | 'curls' | 'short' | 'spikes' | 'long' | 'braids' | 'bald' | 'waves' | 'puffs' | 'wrap' | 'side';
  hat?: 'chef' | 'cap' | 'captain' | 'beret' | 'hard' | 'straw' | 'top' | 'band';
  wear?: 'apron' | 'tie' | 'scarf' | 'straps' | 'coat' | 'stripes' | 'badge' | 'bow';
  face?: 'glasses' | 'round' | 'beard' | 'tache' | 'freckles' | 'rings' | 'patch';
}
const S = ['#f6d2b0', '#e9b48a', '#c98a5b', '#9a6238', '#6d4326', '#fbe3cd'];
const L = (name: string, job: string, skin: number, hair: string, top: string, trim: string, head: Look['head'], style: Look['style'], hat?: Look['hat'], wear?: Look['wear'], face?: Look['face']): Look => ({ name, job, skin: S[skin]!, hair, top, trim, head, style, hat, wear, face });
export const CAST: Look[] = [
  L('Mo Tam', 'baker', 1, '#3a2418', '#fff3dc', '#d9432a', 'round', 'short', 'chef', 'apron', 'tache'),
  L('Lulu Fong', 'florist', 5, '#1d1a22', '#3f8f5b', '#ffd166', 'soft', 'bob', undefined, 'apron', 'freckles'),
  L('Captain Ravi', 'ferry captain', 3, '#1b1b1f', '#1f3a78', '#ffd166', 'wide', 'short', 'captain', 'badge', 'beard'),
  L('Ada Bright', 'engineer', 4, '#20130c', '#e6862b', '#20315f', 'round', 'puffs', 'hard', 'straps'),
  L('Mr Pip', 'postman', 0, '#b5532a', '#2f6fb0', '#ffe3a3', 'tall', 'side', 'cap', 'tie', 'freckles'),
  L('Nana Wu', 'tea seller', 1, '#d9d6de', '#8a4d8f', '#f3c1d9', 'soft', 'bun', undefined, 'scarf', 'round'),
  L('Zed', 'skater', 2, '#2ab0a5', '#2b2b38', '#f4f06b', 'tall', 'spikes', 'band', 'stripes'),
  L('Professor Oak-Li', 'librarian', 1, '#4a4a55', '#6b4a2f', '#e8d7b5', 'tall', 'side', undefined, 'bow', 'glasses'),
  L('Bea Marlow', 'farmer', 0, '#e0a83a', '#4f7f3a', '#f6e7b2', 'round', 'braids', 'straw', 'straps', 'freckles'),
  L('Kofi', 'drummer', 4, '#120d0a', '#c93a22', '#ffcf4d', 'wide', 'curls', undefined, 'stripes'),
  L('Inspector Lam', 'inspector', 5, '#26222e', '#3d4660', '#ffb627', 'tall', 'short', undefined, 'tie', 'tache'),
  L('Mina Park', 'coder', 5, '#5b2a6e', '#1c1f3a', '#5de0c2', 'soft', 'long', undefined, 'stripes', 'glasses'),
  L('Old Tobin', 'clock maker', 0, '#efece6', '#5d4632', '#d8a94b', 'wide', 'bald', undefined, 'tie', 'beard'),
  L('Suki', 'artist', 1, '#ef5d8f', '#f7f0ff', '#6a5acd', 'round', 'bob', 'beret', 'scarf'),
  L('Dayo', 'runner', 3, '#1a120d', '#1f9c8f', '#ffffff', 'tall', 'short', 'band', 'stripes'),
  L('Madam Quill', 'judge', 2, '#8c8794', '#2a2233', '#ffffff', 'soft', 'waves', undefined, 'bow', 'rings'),
  L('Finn Reed', 'fisher', 0, '#c96f2c', '#f0c23b', '#1f3a78', 'wide', 'waves', undefined, 'straps', 'beard'),
  L('Asha', 'doctor', 3, '#17110e', '#ffffff', '#2b9bb3', 'soft', 'long', undefined, 'coat', 'rings'),
  L('Bruno', 'pizza cook', 1, '#2a1a12', '#d9432a', '#ffffff', 'wide', 'curls', undefined, 'apron', 'tache'),
  L('Tess Hale', 'pilot', 5, '#7a3b1d', '#4b5a34', '#e8c07a', 'round', 'bob', 'cap', 'scarf', 'freckles'),
  L('Hasan', 'tailor', 2, '#221812', '#2c5f73', '#f2d6a2', 'tall', 'wrap', undefined, 'tie', 'beard'),
  L('Coco Lin', 'candy maker', 1, '#f0a3c4', '#ffd9ec', '#b8336a', 'soft', 'puffs', undefined, 'apron'),
  L('Guard Otto', 'guard', 0, '#50352a', '#6e1f2a', '#e9c46a', 'wide', 'bald', 'cap', 'badge', 'tache'),
  L('Wren', 'magician', 4, '#2e1f55', '#3b1f66', '#f6d64f', 'tall', 'long', 'top', 'bow'),
  L('Gigi Moon', 'star watcher', 2, '#c9c3f2', '#1d2a55', '#ffe066', 'round', 'curls', undefined, 'scarf', 'round'),
  L('Pepper', 'mechanic', 3, '#8c2f1b', '#4c5b66', '#ff9f1c', 'soft', 'braids', undefined, 'straps', 'patch'),
  L('Uncle Bao', 'noodle cook', 5, '#2b2b2b', '#f4f4ee', '#c93a22', 'wide', 'bald', 'band', 'apron', 'round'),
  L('Ivy Stone', 'reporter', 0, '#2d1b12', '#e3b23c', '#30343f', 'soft', 'side', undefined, 'coat', 'glasses'),
];
const INK = '#1f2a5a';
const HEAD: Record<Look['head'], ReactNode> = {
  round: <ellipse cx={60} cy={58} rx={29} ry={30} />, tall: <path d="M34 50q0-26 26-26t26 26v14q0 26-26 26t-26-26z" />,
  wide: <path d="M28 54q0-26 32-26t32 26v8q0 28-32 28t-32-28z" />, soft: <path d="M32 50q0-24 28-24t28 24q0 22-12 32-8 7-16 7t-16-7q-12-10-12-32z" />,
};
function Hair({ l, back }: { l: Look; back?: boolean }) {
  const p = { fill: l.hair, stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
  if (back) switch (l.style) {
    case 'long': return <path d="M26 54q-4-36 34-36t34 36v44q-10 6-16 0v-40h-36v40q-8 6-16 0z" {...p} />;
    case 'bob': return <path d="M26 56q-2-36 34-36t34 36v22q-8 8-14 2h-40q-8 6-14-2z" {...p} />;
    case 'bun': return <><circle cx={60} cy={16} r={13} {...p} /><path d="M29 52q0-30 31-30t31 30l-6 8h-50z" {...p} /></>;
    case 'braids': return <><path d="M28 60q-10 14-4 40l9-2q-2-22 3-34zM92 60q10 14 4 40l-9-2q2-22-3-34z" {...p} /><circle cx={28} cy={101} r={4} fill={l.trim} stroke={INK} strokeWidth={2} /><circle cx={92} cy={101} r={4} fill={l.trim} stroke={INK} strokeWidth={2} /></>;
    case 'puffs': return <><circle cx={27} cy={36} r={15} {...p} /><circle cx={93} cy={36} r={15} {...p} /></>;
    case 'curls': return <g {...p}>{[[34, 38], [30, 54], [46, 25], [62, 20], [78, 26], [87, 39], [90, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} />)}</g>;
    case 'waves': return <path d="M25 70q-4-14 3-22-3-28 32-30 35 2 32 30 7 8 3 22-6 6-12 0l-4-20h-38l-4 20q-6 6-12 0z" {...p} />;
    default: return null;
  }
  switch (l.style) {
    case 'bald': return null;
    case 'spikes': return <path d="M31 48l-3-16 11 5 2-17 12 10 8-16 8 16 12-10 1 17 11-4-4 15q-28-14-58 0z" {...p} />;
    case 'short': return <path d="M31 50q-3-28 29-28t29 28q-6-12-16-13-16 4-32 1-6 3-10 12z" {...p} />;
    case 'side': return <path d="M31 52q-4-32 30-31 30 1 28 31-4-14-12-16-22 6-36-2-6 6-10 18z" {...p} />;
    case 'wrap': return <path d="M29 46q0-30 31-30t31 30q-14-10-31-10t-31 10zM36 34q22-16 46-2M44 22q20 4 40 18" {...p} fill={l.trim} />;
    case 'braids': case 'puffs': return <path d="M31 48q0-26 29-26t29 26q-12-14-29-14t-29 14z" {...p} />;
    default: return <path d="M31 50q0-28 29-28t29 28q-4-12-14-15-12 8-30 5-9 2-14 10z" {...p} />;
  }
}
function Hat({ l }: { l: Look }) {
  const p = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const, fill: l.trim };
  switch (l.hat) {
    case 'chef': return <path d="M36 34v-10q-14-2-10-14 6-10 18-5 6-9 16-9t16 9q12-5 18 5 4 12-10 14v10q-24-6-48 0z" {...p} fill="#fff" />;
    case 'cap': return <><path d="M31 36q0-20 29-20t29 20z" {...p} fill={l.top} /><path d="M28 36q32-8 68 2-2 6-8 5-26-8-58-2z" {...p} /></>;
    case 'captain': return <><path d="M28 30q-6-16 32-16t32 16l-5 6h-54z" {...p} fill="#fff" /><path d="M33 35h54v7q-27-6-54 0z" {...p} fill={l.top} /><circle cx={60} cy={26} r={5} {...p} /></>;
    case 'beret': return <><path d="M28 34q-4-18 28-19 40-1 38 17-34-6-66 2z" {...p} fill="#c93a22" /><path d="M60 15v-6" stroke={INK} strokeWidth={3} /></>;
    case 'hard': return <><path d="M32 36q0-22 28-22t28 22z" {...p} /><path d="M25 38q35-8 70 0v-4q-35-8-70 0zM56 14h8v18h-8z" {...p} /></>;
    case 'straw': return <><path d="M38 34q0-20 22-20t22 20z" {...p} fill="#f2cf74" /><path d="M14 38q46-14 92 0-46 8-92 0z" {...p} fill="#f2cf74" /><path d="M38 30q22-5 44 0v5q-22-5-44 0z" fill="#c93a22" stroke={INK} strokeWidth={2} /></>;
    case 'top': return <><path d="M40 32l-3-32h46l-3 32z" {...p} fill={l.top} /><path d="M26 35q34-8 68 0-34 8-68 0z" {...p} fill={l.top} /><path d="M39 24h42v7h-41z" {...p} /></>;
    case 'band': return <path d="M31 42q29-12 58 0v-7q-29-12-58 0z" {...p} />;
    default: return null;
  }
}
function Wear({ l }: { l: Look }) {
  const p = { stroke: INK, strokeWidth: 2.5, fill: l.trim, strokeLinejoin: 'round' as const };
  switch (l.wear) {
    case 'apron': return <path d="M42 106h36l6 36h-48zM44 107l-4-13M76 107l4-13" {...p} />;
    case 'tie': return <path d="M55 98h10l-2 7 5 21-8 9-8-9 5-21z" {...p} />;
    case 'scarf': return <><path d="M38 92q22 14 44 0l3 9q-25 14-50 0z" {...p} /><path d="M70 102l12 26-11 4-8-26z" {...p} /></>;
    case 'straps': return <path d="M38 97l9-3 2 26h22l2-26 9 3 2 45h-48z" {...p} />;
    case 'coat': return <path d="M44 96l16 24 16-24 12 8v38h-22l-6-20-6 20h-22v-38z" {...p} fill="#fff" />;
    case 'stripes': return <path d="M27 114q33 10 66 0M24 126q36 10 72 0" fill="none" stroke={l.trim} strokeWidth={6} />;
    case 'badge': return <><path d="M76 110l4 7 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z" {...p} /><path d="M60 98v44" stroke={INK} strokeWidth={2} /></>;
    case 'bow': return <path d="M60 101l-14-7v15zM60 101l14-7v15z" {...p} />;
    default: return null;
  }
}
function Face({ mood, l }: { mood: Mood; l: Look }) {
  const eye = (x: number) => mood === 'shock' ? <g key={x}><circle cx={x} cy={57} r={7} fill="#fff" stroke={INK} strokeWidth={2} /><circle cx={x} cy={57} r={2.6} fill={INK} /></g>
    : mood === 'happy' ? <path key={x} d={`M${x - 5} 58q5-7 10 0`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    : <g key={x} className="blink"><ellipse cx={x + (mood === 'think' ? 2 : mood === 'nervous' ? -2 : 0)} cy={mood === 'think' ? 55 : 57} rx={3.4} ry={4.4} fill={INK} /></g>;
  const brow = { sure: ['M42 47l12 3', 'M78 47l-12 3'], happy: ['M42 47q6-4 11-1', 'M78 47q-6-4-11-1'], shock: ['M41 42q6-5 12-2', 'M79 42q-6-5-12-2'], sad: ['M42 50l11-5', 'M78 50l-11-5'], think: ['M42 47h11', 'M67 43q6-4 11 0'], nervous: ['M42 50l11-5', 'M78 50l-11-5'] }[mood];
  const mouth = { sure: <path d="M51 74q10 6 19-3" />, happy: <path d="M48 71q12 15 24 0z" fill="#fff" />, shock: <ellipse cx={60} cy={76} rx={5.5} ry={7} fill="#7a1f1f" />, sad: <path d="M51 78q9-8 18 0" />, think: <path d="M54 76h11" />, nervous: <path d="M49 76q3-4 5 0t5 0 5 0 6 0" /> }[mood];
  return (
    <g fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
      {eye(48)}{eye(72)}{brow.map((d) => <path key={d} d={d} />)}<path d="M60 61q4 5-1 6" />{mouth}
      {(mood === 'happy' || l.face === 'freckles') && <g fill="#e8745c" stroke="none" opacity={0.5}><circle cx={40} cy={67} r={4} /><circle cx={80} cy={67} r={4} /></g>}
      {mood === 'nervous' && <path d="M90 40q6 9 0 12-6-3 0-12z" fill="#8fd3f4" strokeWidth={2} />}
      {l.face === 'glasses' && <path d="M39 50h18v14h-18zM63 50h18v14h-18zM57 55h6" strokeWidth={2.4} />}{l.face === 'round' && <><circle cx={48} cy={57} r={9} strokeWidth={2.4} /><circle cx={72} cy={57} r={9} strokeWidth={2.4} /><path d="M57 57h6" /></>}
      {l.face === 'tache' && <path d="M60 69q-8-3-13 3 8 1 13-1 5 2 13 1-5-6-13-3z" fill={l.hair} strokeWidth={2} />}
      {l.face === 'beard' && <path d="M33 66q3 6 12 3 15-5 30 0 9 3 12-3 0 27-27 29-27-2-27-29zM51 75q9 5 18 0" fill={l.hair} fillRule="evenodd" strokeWidth={2} />}
      {l.face === 'rings' && <g fill={l.trim} strokeWidth={2}><circle cx={31} cy={72} r={4} /><circle cx={89} cy={72} r={4} /></g>}{l.face === 'patch' && <path d="M74 66l9-4 3 7-9 4z" fill="#f3e3c3" strokeWidth={2} />}
    </g>
  );
}
export function Person({ who, mood = 'sure', className = '' }: { who: number; mood?: Mood; className?: string }) {
  const l = CAST[who % CAST.length]!;
  return (
    <svg viewBox="0 0 120 142" className={`person ${className}`} role="img" aria-label={`${l.name}, ${l.job}, looks ${mood === 'think' ? 'thoughtful' : mood === 'shock' ? 'shocked' : mood}`}>
      <g className={`idle mood-${mood}`} style={{ animationDelay: `${(who % 7) * -0.6}s` }}>
        <Hair l={l} back />
        <path d="M18 144q0-42 28-50h28q28 8 28 50z" fill={l.top} stroke={INK} strokeWidth={3} /><path d="M50 82h20v15q-10 8-20 0z" fill={l.skin} stroke={INK} strokeWidth={2.5} />
        <Wear l={l} />
        <g fill={l.skin} stroke={INK} strokeWidth={3}><ellipse cx={30} cy={60} rx={5} ry={7} /><ellipse cx={90} cy={60} rx={5} ry={7} />{HEAD[l.head]}</g>
        <Face mood={mood} l={l} /><Hair l={l} /><Hat l={l} />
      </g>
    </svg>
  );
}
export function Hoot({ mood = 'think', className = '' }: { mood?: Mood; className?: string }) {
  const wide = mood === 'shock' ? 13 : 11;
  return (
    <svg viewBox="0 0 120 142" className={`person ${className}`} role="img" aria-label="Hoot the owl">
      <g className="idle" stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
        <path d="M24 60q-14 40 8 66l14-10M96 60q14 40-8 66l-14-10" fill="#7a4e2d" className="wing" /><path d="M26 58q0-34 34-34t34 34v38q0 36-34 36t-34-36z" fill="#a86b3c" />
        <path d="M27 40l-6-22 22 11M93 40l6-22-22 11" fill="#7a4e2d" /><path d="M40 78q20-12 40 0 4 44-20 48-24-4-20-48z" fill="#ffe7bd" />
        <path d="M48 90q4 5 8 0M64 90q4 5 8 0M52 103q4 5 8 0M60 103q4 5 8 0M56 115q4 4 8 0" fill="none" strokeWidth={2.4} />
        <circle cx={44} cy={56} r={17} fill="#fff" /><circle cx={76} cy={56} r={17} fill="#fff" />
        {mood === 'happy' ? <path d="M35 58q9-11 18 0M67 58q9-11 18 0" fill="none" strokeWidth={4} /> : <g className="blink" stroke="none"><circle cx={46} cy={mood === 'think' ? 52 : 57} r={wide * 0.62} fill={INK} /><circle cx={74} cy={mood === 'think' ? 52 : 57} r={wide * 0.62} fill={INK} /><circle cx={48} cy={mood === 'think' ? 50 : 54} r={2} fill="#fff" /><circle cx={76} cy={mood === 'think' ? 50 : 54} r={2} fill="#fff" /></g>}
        <path d="M54 66l6 11 6-11z" fill="#ffb627" /><path d="M28 34q32-24 64 0l-6 5q-26-14-52 0zM46 22q14-26 28 0z" fill="#1f2a5a" /><path d="M44 26q16-8 32 0" stroke="#ffb627" strokeWidth={4} fill="none" />
        <path d="M46 132v6M54 134v6M66 134v6M74 132v6" stroke="#ffb627" strokeWidth={4} />
      </g>
    </svg>
  );
}
export function DrSure({ mood = 'sure', className = '' }: { mood?: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 120 142" className={`person ${className}`} role="img" aria-label="Doctor Sure, the inventor">
      <g className="idle" stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 144q2-44 32-50h28q30 6 32 50z" fill="#f4f7ff" /><path d="M44 95l16 26 16-26" fill="#6a3fa0" /><path d="M56 99h8l3 26-7 8-7-8z" fill="#ffb627" />
        <path d="M36 44q-4-34 24-40 34 2 26 42" fill="#7fe0d0" /><path d="M36 28l-14-12 16 2-6-14 18 12M84 28l14-12-16 2 6-14-18 12" fill="#7fe0d0" />
        <path d="M34 50q0-24 26-24t26 24v16q0 26-26 28-26-2-26-28z" fill="#f6d2b0" /><path d="M31 48h58" strokeWidth={4} /><circle cx={47} cy={53} r={11} fill="#d9f3ff" /><circle cx={73} cy={53} r={11} fill="#d9f3ff" />
        <circle cx={47} cy={54} r={mood === 'shock' ? 2 : 3.6} fill={INK} /><circle cx={73} cy={54} r={mood === 'shock' ? 2 : 3.6} fill={INK} />
        {mood === 'sad' ? <path d="M50 80q10-8 20 0M40 38l14-4M80 38l-14-4" fill="none" /> : mood === 'happy' ? <path d="M48 74q12 14 24 0z" fill="#fff" /> : mood === 'shock' ? <ellipse cx={60} cy={79} rx={6} ry={7} fill="#7a1f1f" /> : <path d="M46 74q14 12 28-2l-3 7q-10 7-20 1zM40 36l14 5M80 36l-14 5" fill="#fff" />}
        <path d="M60 60q5 7-1 8" fill="none" /><path d="M72 112h20v16h-20z" fill="#ffd166" /><path d="M76 118h12M76 123h8" strokeWidth={2} />
      </g>
    </svg>
  );
}
