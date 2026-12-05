import type { StampArt } from '@/domain/model';

export function Icon({ name }: { name: 'mail' | 'book' | 'map' | 'lock' | 'check' | 'arrow' | 'compass' | 'pin' | 'close' }) {
  const paths = {
    mail: 'M3 6h18v12H3z M3 6l9 7 9-7', book: 'M5 3h14v18H5z M8 3v18 M11 9h5m-5 4h4',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
    lock: 'M6 10h12v10H6z M8 10V7a4 4 0 1 1 8 0v3 m-4 4v2',
    check: 'm5 12 4 4L20 6', arrow: 'M5 12h14m-6-6 6 6-6 6',
    compass: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M16 7l-2.5 7L7 17l2.5-7z',
    pin: 'M12 21c4-4 7-7 7-11a7 7 0 1 0-14 0c0 4 3 7 7 11z M12 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
    close: 'm5 5 14 14M19 5 5 19',
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function Contours({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth=".8">
      {Array.from({ length: 17 }, (_, index) => {
        const n = index * 13;
        return <path key={index} d={`M${780 - n * 1.6},${-95 - n} C${640 - n},${-35 - n} ${608 - n * 1.35},${167 - n * .41} ${652 - n * 1.6},${258 - n * .12} S${914 - n * .75},${330 + n * .48} ${865 - n * .75},${465 + n * .7} S${704 - n},${530 + n * 1.1} ${744 - n * 1.48},${670 + n}`} />;
      })}
      {Array.from({ length: 11 }, (_, index) => {
        const n = index * 15;
        return <path key={index} d={`M${-90 - n},${402 - n * .66} C${-30 - n},${286 - n * .55} ${61 + n},${315 - n * .95} ${100 + n * 1.34},${426 - n * .48} S${127 + n * 1.22},${547 - n * .27} ${265 + n * 1.2},${595 - n * .45}`} />;
      })}
    </g>
  </svg>;
}
export function CompassRose({ className }: { className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
    <circle cx="50" cy="50" r="32" stroke="currentColor" strokeWidth=".7" strokeDasharray="1 3" />
    <circle cx="50" cy="50" r="28" stroke="currentColor" strokeWidth=".6" />
    <path d="m50 17 6 27 27 6-27 6-6 27-6-27-27-6 27-6z" stroke="currentColor" strokeWidth="1.2" />
    <path d="M50 17v33L17 50l27-6z M50 50l33 0-27 6-6 27z" fill="currentColor" />
    <path d="m32 32 36 36m0-36L32 68" stroke="currentColor" strokeWidth=".6" />
    <text x="50" y="12" textAnchor="middle" fill="currentColor" fontSize="8">N</text>
  </svg>;
}
export function Peaks({ className }: { className?: string }) {
  return <svg viewBox="0 0 620 226" className={className} fill="none" aria-hidden="true">
    <path d="M2 205 65 155l18-25 24 11 40-46 30-11 29-42 35 34 20 9 24 31 18-15 40-62 30-10 29-28 31 49 22 27 22-5 32 40 21-8 28 39 51 53H2z" fill="currentColor" opacity=".1" />
    <g stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M2 205 65 155l18-25 24 11 40-46 30-11 29-42 35 34 20 9 24 31 18-15 40-62 30-10 29-28 31 49 22 27 22-5 32 40 21-8 28 39 51 53" />
      <path d="m206 42-13 52-25 30 12 4-46 66m72-152 13 49 36 55 34 19m-48-89-3 21 22 31m-83-44 5 23-31 50m252-156-20 64-36 30 14 7-39 46m81-147 16 64 8 34 35 40m-118-100-8 39-32 44 15 10m104-86 19 47 29 27m14-78 17 62 29 35m-257-37-13 24 28 23m108-79 18 42 36 24" />
      <path opacity=".55" d="m2 207 86-27 70-5 73 8 61 14 76-11 40 9 102-7 100 23m-549-43 39 7m13-23 29 3m20-54 22-8m49 22 15 3m90-47 16-11m21 74 25 28m39-69 17 26m31 24 19 10M7 215l142-19 81 5 60 13 90-12 70 11 92-12 71 17" />
    </g>
  </svg>;
}
export function Stamp({ art, title }: { art: StampArt; title: string }) {
  return <svg className={'stamp stamp-' + art} viewBox="0 0 240 175" role="img" aria-label={'Estampa: ' + title}>
    <g stroke="currentColor" strokeWidth="2" fill="none">
      {art === 'start' && <><rect x="13" y="13" width="214" height="149" rx="4" strokeDasharray="4 3" /><rect x="20" y="20" width="200" height="135" /><path d="M83 72 120 47l37 25v30H83z M83 72l37 24 37-24m-63-8 26-18 25 18" /></>}
      {art === 'signal' && <><path d="M120 7 230 86 120 167 10 86z M120 16 216 86 120 157 24 86z" /><path d="M94 88h8m6 0h16m6 0h8m5 0h8m-33-51v20m-14 12a20 20 0 0 1 28 0m-37-9a33 33 0 0 1 46 0" /></>}
      {art === 'stars' && <><ellipse cx="120" cy="85" rx="90" ry="74" /><ellipse cx="120" cy="85" rx="84" ry="68" strokeDasharray="2 4" /><path d="m74 84 29-27 25 15 32-39m-42 64v-8m-4 4h8m39-12v-8m-4 4h8" /><circle cx="74" cy="84" r="3" /><circle cx="103" cy="57" r="3" /><circle cx="128" cy="72" r="3" /><circle cx="160" cy="33" r="3" /></>}
      {art === 'summit' && <><path d="M36 35 120 13l84 22v97l-84 31-84-31z M43 41 120 21l77 20v86l-77 27-77-27z" /><path d="m64 94 30-37 14 12 21-32 45 57H64zm53-40 12 8 10-6" /></>}
      {art === 'memory' && <><path d="M27 20h186v135H27z M33 26h174v123H33z" strokeDasharray="5 3" /><path d="M83 49h74v55H83z m0 49 23-27 13 8 13-17 25 31" /><circle cx="140" cy="64" r="5" /></>}
      {art === 'secret' && <><ellipse cx="120" cy="92" rx="94" ry="66" /><path d="M120 73c-14-20-36 3 0 25 36-22 14-45 0-25z" /></>}
      {art === 'aura' && <><path d="M120 11 137 37l31-6 10 27 28 14-12 29 12 26-25 15-16 18-31-1-14 10-14-10-31 1-16-18-25-15 12-26-12-29 28-14 10-27 31 6z" /><circle cx="120" cy="75" r="18" /><path d="M120 43v9m0 46v8m-32-31h9m46 0h9m-55-23 7 7m32 32 7 7m-46 0 7-7m32-32 7-7" /></>}
      {art === 'honor' && <><path d="M34 24h172v126H34z M42 32h156v110H42z M99 61l42 30m-42 0 42-30m-33-4 24 38m0-38-24 38" />
        <circle cx="120" cy="76" r="27" strokeDasharray="2 4" /></>}
      {art === 'compass' && <><path d="M46 144a75 65 0 1 1 148 0Z M56 138a65 55 0 1 1 128 0Z M120 43l7 26 22 7-22 7-7 19-7-19-22-7 22-7Z" /></>}
    </g>
    <text x="120" y={art === 'signal' ? 114 : 127} fill="currentColor" textAnchor="middle" fontSize={title.length > 18 ? 12 : 16}>{title}</text>
  </svg>;
}
const quadrants = ['M4 5 16 18 28 5', 'M27 4 14 16 27 28', 'M4 27 16 14 28 27', 'M5 4 18 16 5 28'];
export function Glyph({ value }: { value: string }) {
  if (!/^(?:X[0-3][1-7]|G[0-8][1-3])$/.test(value)) return <span>{value}</span>;
  const kind = value[0], index = +value[1], count = +value[2];
  const boundaries = ['M27 5v22H5', 'M5 5v22h22V5', 'M5 5v22h22', 'M5 5h22v22H5',
    'M5 5h22v22H5z', 'M27 5H5v22h22', 'M5 5h22v22', 'M5 27V5h22v22', 'M27 5H5v22'];
  const labels = ['abierta arriba', 'abierta a la derecha', 'abierta abajo', 'abierta a la izquierda'];
  return <svg viewBox="0 0 32 32" className="glyph" role="img" aria-label={kind === 'X' ? 'Marca ' + labels[index] + ', número ' + count : 'Casilla ' + (index + 1) + ', ' + count + ' puntos'}>
    <path d={kind === 'X' ? quadrants[index] : boundaries[index]} fill="none" stroke="currentColor" strokeWidth="1.6" />
    {kind === 'X' ? <text x={index === 1 ? 23 : index === 3 ? 9 : 16} y={index === 0 ? 11 : index === 2 ? 29 : 19} textAnchor="middle" fontSize="10" fill="currentColor">{count}</text>
      : Array.from({ length: count }, (_, i) => <circle cx={16 + (i - (count - 1) / 2) * 5} cy="16" r="1.3" fill="currentColor" key={i} />)}
  </svg>;
}
