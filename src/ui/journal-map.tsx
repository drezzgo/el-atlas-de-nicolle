'use client';
import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import type { VisitMission } from '@/domain/model';
import { bogotaDate } from './client';
import { CompassRose, Contours, Icon, Peaks } from './art';

const points = [[14, 74], [42, 61], [65, 41], [86, 22]];
const mobile = [[23, 84], [66, 65], [31, 43], [72, 20]];
const segments = ['M84 296 C150 306 190 260 252 244', 'M252 244 C350 207 303 179 390 164', 'M390 164 C510 166 460 78 516 88'];
const vertical = ['M69 336 C95 336 148 319 198 260', 'M198 260 C238 210 93 228 93 172', 'M93 172 C89 122 185 131 216 80'];
export const statusLabels = { sealed: 'Sellada', available: 'Lista para abrir', active: 'En progreso', help: 'Esperando asistencia', complete: 'Completada' };

export function JournalMap({ missions, select, compass }: { missions: VisitMission[]; select: (mission: VisitMission) => void; compass: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const count = missions.filter(item => item.status === 'complete').length;
  useGSAP(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo('[data-drawn]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .8, stagger: .12, ease: 'power1.out' });
    }
  }, { scope: ref, dependencies: [count], revertOnUpdate: true });
  return <div className="map-composition">
    <div className="atlas-map" ref={ref}>
      <Contours className="map-contours" />
      <Peaks className="map-peaks" />
      <button className="map-rose" onClick={compass} aria-label="Girar la brújula"><CompassRose /></button>
      <svg className="map-lines landscape-path" viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true">
        <path className="river" d="M0 347C108 300 193 402 294 326S499 306 600 187" />
        {segments.map((path, i) => <Track key={path} path={path} drawn={count > i} />)}
      </svg>
      <svg className="map-lines portrait-path" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
        <path className="river" d="M0 365C247 350 95 266 300 271M0 370C258 359 94 271 300 276" />
        {vertical.map((path, i) => <Track key={path} path={path} drawn={count > i} />)}
      </svg>
      {missions.slice(0, 4).map((item, i) => <button key={item.id} className={'map-pin pin-' + item.status}
        style={{ '--x': points[i][0] + '%', '--y': points[i][1] + '%', '--mx': mobile[i][0] + '%', '--my': mobile[i][1] + '%' } as React.CSSProperties}
        onClick={() => select(item)} aria-label={(item.title || 'Estación ' + (i + 1)) + ', ' + statusLabels[item.status]}>
        <Icon name={item.status === 'sealed' ? 'lock' : item.status === 'complete' ? 'check' : 'mail'} />
      </button>)}
      <span className="map-note">Cartografía de nuestra expedición</span>
    </div>
    <ol className="map-index">
      {missions.map((item, i) => <li key={item.id}><button className={'map-row row-' + item.status} onClick={() => select(item)}>
        <span className="row-number">{String(i + 1).padStart(2, '0')}</span><span className="row-copy">
          <strong>{item.title || 'Correspondencia sellada'}</strong><small>{bogotaDate(item.opens, true)}</small></span>
        <span className="row-status">{statusLabels[item.status]}</span>
      </button></li>)}
    </ol>
  </div>;
}
function Track({ path, drawn }: { path: string; drawn: boolean }) {
  return <><path d={path} className="trail" />{drawn && <path d={path} className="trail-drawn" pathLength="1" data-drawn />}</>;
}
