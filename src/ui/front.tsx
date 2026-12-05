'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { CompassRose, Contours, Icon, Peaks, Stamp } from './art';
import { Envelope } from './envelope';
import { bogotaDate, requestAtlas } from './client';
import { JournalMap } from './journal-map';
import type { Earned, Visit, VisitMission } from '@/domain/model';

const Challenge = dynamic(() => import('./challenge').then(module => module.Challenge), {
  loading: () => <p role="status" className="sheet">Abriendo correspondencia…</p>,
});
type Page = 'letter' | 'map' | 'passport' | 'mail' | 'mission' | 'final' | 'memory';
const tabs = [{ id: 'map', label: 'Nuestro camino', icon: 'map' }, { id: 'passport', label: 'Mi pasaporte', icon: 'book' },
  { id: 'mail', label: 'Correspondencia', icon: 'mail' }] as const;

export function Front({ initial, preview = false }: { initial: Visit; preview?: boolean }) {
  const [visit, setVisit] = useState(initial);
  const [page, setPage] = useState<Page>(initial.opened ? 'map' : 'letter');
  const [missionId, setMissionId] = useState<string>();
  const [replay, setReplay] = useState(false);
  const [stamp, setStamp] = useState<Earned>();
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const time = useRef({ value: Date.parse(initial.serverTime), tick: 0 });
  const revision = useRef(initial.revision);
  const [now, setNow] = useState(time.current.value);
  const compassTaps = useRef(0);
  const journal = useRef<HTMLDivElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const displayMission = visit.missions.find(item => item.id === missionId);

  function go(next: Page) {
    setPage(next);
    setError('');
    window.scrollTo(0, 0);
    requestAnimationFrame(() => navigation.current?.focus());
  }
  function accept(snapshot: Visit) {
    if (snapshot.revision < revision.current) return;
    revision.current = snapshot.revision;
    time.current = { value: Date.parse(snapshot.serverTime), tick: performance.now() };
    setNow(time.current.value);
    setVisit(snapshot);
  }
  useEffect(() => {
    if (preview) return;
    time.current.tick = performance.now();
    const timer = window.setInterval(() => setNow(time.current.value + performance.now() - time.current.tick), 1000);
    const sync = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch('/api/atlas', { cache: 'no-store' });
        if (response.ok) accept(await response.json());
        else if (response.status === 401) setExpired(true);
      } catch { /* An action reports network failures explicitly. */ }
    };
    const interval = window.setInterval(sync, 20000);
    window.addEventListener('focus', sync);
    return () => { window.clearInterval(timer); window.clearInterval(interval); window.removeEventListener('focus', sync); };
  }, [preview]);
  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (page === 'final') gsap.timeline()
      .from('.final-art', { scale: .92, opacity: .15, duration: .86, ease: 'power2.out' })
      .from('.final-rose', { rotation: -82, duration: .78, ease: 'power2.out' }, '<')
      .from('.final-copy', { y: 15, opacity: 0, duration: .47 }, '-=.29');
    if (page === 'passport') gsap.from('.passport-cover', { rotateY: -9, opacity: .65, duration: .44 });
    if (page === 'mission') gsap.from('.challenge', { y: 13, opacity: .66, duration: .32 });
  }, { scope: journal, dependencies: [page], revertOnUpdate: true });

  async function update(action: string, fields: Record<string, unknown> = {}) {
    if (preview) throw new Error('Previsualización de solo lectura.');
    const updated = await requestAtlas<Visit>(action, fields);
    if (updated.stamps.length > visit.stamps.length) {
      setStamp(updated.stamps.find(item => !visit.stamps.some(old => old.at === item.at && old.title === item.title)));
    } else if (updated.achievements.length > visit.achievements.length) {
      setStamp(updated.achievements.find(item => !visit.achievements.some(old => old.title === item.title)));
    }
    accept(updated);
  }
  function safe(action: string, fields: Record<string, unknown> = {}) {
    return update(action, fields).catch(error => setError((error as Error).message));
  }
  async function select(next: VisitMission) {
    setMissionId(next.id);
    if (next.status === 'available') {
      if (preview) { go('mission'); return; }
      try { await update('start', { id: next.id }); }
      catch (error) { setError((error as Error).message); return; }
    }
    go('mission');
  }
  function showFinal() { go('final'); if (!preview && visit.trip) safe('reveal'); }
  function showMemory() { go('memory'); if (!preview) safe('memory'); }

  if (expired) return <Envelope headline="Tu sesión terminó." message="Abre de nuevo tu invitación privada o pídele a tu compañero un enlace nuevo." />;
  if (!visit.opened || replay) return <Envelope headline={visit.profile.headline} message={visit.profile.dedication}
    date={bogotaDate(visit.profile.date + 'T12:00:00-05:00') + ' de ' + visit.profile.date.slice(0, 4)}
    name={visit.profile.name} title={visit.profile.title} onOpen={async () => {
      if (!replay) await update('open');
      setReplay(false); go('letter');
    }} footer={<><span>Correspondencia personal</span>
      <VisitToggle className="privacy" checked={visit.notices} change={flag => safe('preferences', { id: 'notices', flag })}>
        Avisar a mi compañero de mis avances</VisitToggle>{error && <span role="alert">{error}</span>}</>} />;

  return <div className="journal" ref={journal}>
    <header className="journal-header"><div className="journal-header-inner">
      <button className="journal-brand" onClick={() => go('map')}><CompassRose /><span>{visit.profile.title}</span></button>
      <nav aria-label="Secciones de la expedición">{tabs.map(tab => <button key={tab.id} onClick={() => go(tab.id)}
        aria-current={page === tab.id ? 'page' : undefined}><Icon name={tab.icon} /><span>{tab.label}</span></button>)}</nav>
    </div></header>
    <main ref={navigation} tabIndex={-1} className="journal-main">
      {error && <p className="journal-error" role="alert">{error}</p>}
      {page === 'map' && <>
        <div className="journal-heading"><div><h1>Nuestro camino</h1><p>El mapa se dibuja a medida que abrimos las cartas.</p></div>
          <span className="map-progress">{visit.stamps.filter(item => item.art !== 'memory').length} de {visit.missions.length} estampas</span>
        </div>
        <JournalMap missions={visit.missions} select={item => void select(item)} compass={() => {
          const icon = journal.current?.querySelector('.map-rose svg');
          if (icon && !matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.to(icon, { rotation: '+=90', duration: .42, overwrite: true });
          if (++compassTaps.current === 4 && !preview) {
            if (visit.compass) setStamp(visit.achievements.find(entry => entry.dedication === visit.compass));
            else safe('compass');
          }
        }} />
        {visit.trip !== undefined && <div className="journal-actions"><button className="primary" onClick={showFinal}>Abrir la última carta</button>
          {visit.memory && <button className="secondary" onClick={showMemory}>{visit.memory.title}</button>}</div>}
      </>}
      {page === 'letter' && <article className="sheet letter-sheet">
        <CompassRose className="letter-mark" /><time>{bogotaDate(visit.opened)}</time>
        <h1>Una carta para ti</h1><div className="prose">{visit.initial?.split('\n\n').map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        <p className="signature">{visit.profile.signature}</p><button className="primary" onClick={() => go('map')}>Ir a nuestro camino</button>
      </article>}
      {page === 'mission' && displayMission && <Challenge key={displayMission.id + (displayMission.step?.position ?? '')}
        mission={displayMission} close={() => go('map')} update={update} currentTime={now} preview={preview} />}
      {page === 'mission' && !displayMission && <section className="sheet">
        <h1>El camino cambió</h1><p>Vuelve al mapa para consultar la correspondencia disponible.</p>
        <button className="quiet" onClick={() => go('map')}>Volver al camino</button>
      </section>}
      {page === 'passport' && <>
        <div className="journal-heading"><div><h1>Mi pasaporte</h1><p>Lo que hemos descubierto juntos.</p></div><button className="quiet print-button" onClick={() => print()}>Guardar o imprimir</button></div>
        <div className="passport-layout">
          <div className="passport-cover"><CompassRose /><span>Pasaporte de expedición</span><h2>{visit.profile.name || 'Mi exploradora'}</h2>
            {visit.profile.photo && <PrivatePhoto id={visit.profile.photo} alt="Retrato del pasaporte" />}
            <p>Número {visit.profile.number}</p><time>{bogotaDate(visit.profile.date + 'T12:00:00-05:00')}</time>
          </div>
          <div className="passport-paper">
            {[...visit.stamps, ...visit.achievements].map((item, i) => <button className="stamp-slot" key={item.title + i} onClick={() => setStamp(item)}>
              <Stamp art={item.art} title={item.title} /><time>{bogotaDate(item.at)}</time>
            </button>)}
            {Array.from({ length: Math.max(0, visit.missions.length - visit.stamps.filter(item => item.art !== 'memory').length) }, (_, i) =>
              <div className="stamp-slot empty-stamp" key={i}><span>Espacio para estampa</span></div>)}
          </div>
        </div>
      </>}
      {page === 'mail' && <section className="sheet mail-sheet"><h1>Correspondencia</h1>
        <ul className="archive">
          <li><button onClick={() => go('letter')}><Icon name="mail" /> Carta de cumpleaños <time>{bogotaDate(visit.opened)}</time></button></li>
          {visit.missions.filter(item => item.letter).map(item => <li key={item.id}><button onClick={() => void select(item)}><Icon name="mail" /> {item.title}<time>{bogotaDate(item.received ?? item.opens)}</time></button></li>)}
        </ul>
        <button className="quiet" onClick={() => setReplay(true)}>Volver a abrir el sobre</button>
        {visit.trip !== undefined && <button className="quiet" onClick={showFinal}>La última carta</button>}
        {visit.memory && <button className="quiet" onClick={showMemory}>{visit.memory.title}</button>}
        <details className="preferences"><summary>Preferencias de la expedición</summary>
          <VisitToggle checked={visit.notices} disabled={preview} change={flag => safe('preferences', { id: 'notices', flag })}>Avisar a mi compañero de mis avances</VisitToggle>
          <VisitToggle checked={visit.sound} disabled={preview} change={flag => safe('preferences', { id: 'sound', flag })}>Sonido de estampado</VisitToggle>
        </details>
      </section>}
      {page === 'final' && <>
        <section className="final-hero"><Contours className="cover-contours" /><Peaks className="final-art" /><CompassRose className="final-rose" />
          <div className="final-copy"><p>La última correspondencia</p><h1>{visit.trip?.destination || 'Destino nosotros'}</h1></div>
        </section>
        <section className="sheet trip-sheet">
          {visit.finalDedication && <blockquote>{visit.finalDedication}</blockquote>}
          {visit.trip ? <>
            {visit.trip.photo && <PrivatePhoto id={visit.trip.photo} alt="Fotografía del destino" />}
            {visit.trip.letter && <p className="prose">{visit.trip.letter}</p>}
            <dl className="trip-facts">{[['Salida', visit.trip.departure], ['Duración', visit.trip.duration], ['Ruta', visit.trip.route], ['Alojamiento', visit.trip.lodging]].filter(([, text]) => text).map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
            {visit.trip.itinerary && <><h2>Itinerario</h2><p className="prose">{visit.trip.itinerary}</p></>}
            {!!visit.trip.gear.length && <><h2>Lo que llevamos</h2><div className="pack-list">{visit.trip.gear.map(item =>
              <VisitToggle key={item} checked={visit.packed.includes(item)} disabled={preview} change={flag => safe('pack', { value: item, flag })}>{item}</VisitToggle>)}</div></>}
            {visit.trip.alternate && <details><summary>Plan alternativo</summary><p className="prose">{visit.trip.alternate}</p></details>}
          </> : <p>Tu compañero todavía está preparando los detalles de la aventura. Aquí aparecerá la información cuando esté confirmada.</p>}
          <button className="quiet" onClick={() => go('passport')}>Ver mi pasaporte</button>
        </section>
      </>}
      {page === 'memory' && visit.memory && <article className="sheet letter-sheet"><h1>{visit.memory.title}</h1>
        <p className="prose">{visit.memory.letter}</p><div className="memory-photos">{visit.memory.photos.map((id, i) => <PrivatePhoto key={id} id={id} alt={'Recuerdo de la expedición ' + (i + 1)} />)}</div>
        <p>{visit.memory.dedication}</p><button className="quiet" onClick={() => go('passport')}>Guardar mi pasaporte</button>
      </article>}
    </main>
    {stamp && <StampDialog item={stamp} sound={visit.sound} onClose={() => {
      if (visit.trip !== undefined && stamp.art === 'summit' && page === 'mission') showFinal();
      setStamp(undefined);
    }} />}
  </div>;
}

function VisitToggle({ checked, change, disabled, children, className }: {
  checked: boolean; change: (next: boolean) => Promise<void>; disabled?: boolean; children: React.ReactNode; className?: string;
}) {
  const [pending, setPending] = useState<boolean | null>(null);
  return <label className={className}><input type="checkbox" checked={pending ?? checked} disabled={disabled || pending !== null}
    onChange={async event => {
      const value = event.target.checked;
      setPending(value);
      try { await change(value); } finally { setPending(null); }
    }} />{children}</label>;
}

function PrivatePhoto({ id, alt }: { id: string; alt: string }) {
  const [unavailable, setUnavailable] = useState(false);
  // Private images use an authenticated route and must keep the session cookie.
  return unavailable ? <p>La imagen no está disponible.</p> : <img src={'/api/media/' + id} alt={alt} loading="lazy" onError={() => setUnavailable(true)} />;
}

function StampDialog({ item, sound, onClose }: { item: Earned; sound: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    return () => { dialog.current?.close(); };
  }, []);
  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.timeline().from('.stamp-impression', { scale: 1.55, y: -34, rotate: -13, opacity: .25, duration: .47, ease: 'power3.in' })
      .to('.stamp-impression', { scaleX: 1.06, scaleY: .96, duration: .1, repeat: 1, yoyo: true })
      .from('.stamp-text', { opacity: 0, y: 7, duration: .36 }, '-=.06');
  }, { scope: dialog });
  return <dialog ref={dialog} className="stamp-dialog" onCancel={onClose}>
    <form method="dialog" onSubmit={onClose}>
      <div className="stamp-impression"><Stamp title={item.title} art={item.art} /></div>
      <div className="stamp-text"><h2>{item.title}</h2><time>{bogotaDate(item.at)}</time>
        <p>{item.dedication}</p>{item.reward && <p>{item.reward}</p>}</div>
      <button className="primary" onClick={() => { if (sound) playStamp(); }}>Cerrar estampa</button>
    </form>
  </dialog>;
}
function playStamp() {
  try {
    const audio = new AudioContext(), oscillator = audio.createOscillator(), volume = audio.createGain();
    oscillator.frequency.setValueAtTime(123, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(53, audio.currentTime + .085);
    volume.gain.setValueAtTime(.19, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .13);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.onended = () => { void audio.close(); };
    oscillator.start(); oscillator.stop(audio.currentTime + .14);
  } catch { /* Stamps work without audio. */ }
}
