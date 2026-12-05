'use client';
import { useEffect, useRef, useState } from 'react';
import { Glyph, Icon } from './art';
import { bogotaDate } from './client';
import { Morse } from './morse';
import type { VisitMission } from '@/domain/model';

export type Update = (action: string, fields?: Record<string, unknown>) => Promise<void>;
const helpInstructions = 'Se abrirá un borrador en WhatsApp. Puedes editarlo y decidir si lo envías.';
const secondsAt = (date: string | undefined | null, now: number) => date ? Math.max(0, Math.ceil((Date.parse(date) - now) / 1000)) : 0;

export function Challenge({ mission, update, close, currentTime, preview }: {
  mission: VisitMission; update: Update; close: () => void; currentTime: number; preview?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState('');
  const [code, setCode] = useState('');
  const [showHint, setShowHint] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [mission.id]);
  async function perform(action: string, value?: string) {
    setBusy(true);
    setError('');
    try { await update(action, { id: mission.id, value, position: mission.step?.position }); if (action === 'answer') setAnswer(''); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  const { step, assistance } = mission;
  const withheld = !!assistance && !step?.manual;
  const fallback = secondsAt(mission.fallbackAt, currentTime);
  return <article className={'challenge sheet scene-' + (withheld ? 'unknown' : mission.scene || 'sealed')}>
    <button className="quiet back" onClick={close}>Volver al camino</button>
    {mission.scene === 'stars' && <div className="candle" aria-hidden="true"><i /><b /></div>}
    <header><time>{bogotaDate(mission.opens, true)}</time><h1 ref={heading} tabIndex={-1}>{mission.title || 'Correspondencia sellada'}</h1></header>
    {mission.status === 'sealed' && <p><Icon name="lock" /> Esta carta se abre a partir de la fecha indicada, cuando completes las estaciones que la preceden.</p>}
    {mission.letter && <p className="prose">{mission.letter}</p>}
    {mission.status === 'complete' && <div className="reward-copy"><p>{mission.reward}</p><blockquote>{mission.dedication}</blockquote>
      {mission.solved?.length ? <details className="manual"><summary>Volver a leer las pistas</summary>
        {mission.solved.map((item, index) => <CipherDisplay key={index} encoded={item.encoded} format={item.format} />)}
      </details> : null}</div>}
    {step && <>
      <p className="dispatch-number">Pista {step.position} de {step.total}</p>
      <h2>{step.prompt}</h2>
      {step.format === 'morse' && step.manual ? <Morse key={step.encoded} encoded={step.encoded} />
        : <CipherDisplay encoded={step.encoded} format={step.format} />}
      {assistance && (!step.manual || step.physical && !step.confirmed) && <section className="assistance">
        <h3>Tu compañero scout</h3><p>{assistance.intro}</p>
        {assistance.url && <><blockquote>{assistance.joke}</blockquote>
          <p>{helpInstructions}</p>
          <a className="primary" href={preview ? undefined : assistance.url} target="_blank" rel="noopener noreferrer"
            onClick={() => { if (!preview) void perform('help'); }}>{assistance.action}</a>
        </>}
        <button className="quiet" disabled={busy || mission.requested} onClick={() => void perform('help')}>Pedir ayuda sin WhatsApp</button>
        {mission.requested && <p className="notice" role="status">La central tiene tu solicitud. Tu compañero puede autorizar el manual desde su escritorio.</p>}
        <form className="answer-form" onSubmit={event => { event.preventDefault(); void perform('code', code); }}>
          <label htmlFor="help-code">Código de asistencia</label>
          <div><input id="help-code" autoCapitalize="characters" autoComplete="off" value={code} onChange={event => setCode(event.target.value)} maxLength={30} required />
            <button className="secondary" disabled={busy}>Validar código</button></div>
        </form>
        {mission.fallbackAt && !step.manual && <button className="quiet" onClick={() => void perform('fallback')} disabled={busy || fallback > 0}>
          {fallback ? 'Ayuda automática en ' + Math.ceil(fallback / 60) + ' min' : 'Consultar la ayuda automática'}
        </button>}
      </section>}
      {step.manual && <details className="manual" open>
        <summary>Manual de campo — {step.manual.name}</summary>
        <p>{step.manual.description}</p>
        {step.manual.table.length > 0 && <><p>Ejemplo: A se escribe <Glyph value={step.manual.example} />.</p>
          <dl className="cipher-table">{step.manual.table.map(([letter, symbol]) => <div key={letter}><dt>{letter}</dt><dd><Glyph value={symbol} /></dd></div>)}</dl></>}
        {step.manual.hint && <><button className="quiet" onClick={() => setShowHint(value => !value)}>{showHint ? 'Guardar pista' : 'Leer una pista más'}</button>
          {showHint && <p>{step.manual.hint}</p>}</>}
        {assistance?.reply && <p className="notice">{assistance.reply}</p>}
      </details>}
      {(!withheld || step.physical) && <form className="answer-form" onSubmit={event => { event.preventDefault(); void perform('answer', answer); }}>
        {step.confirmed ? <p>Tu compañero confirmó la actividad.</p> : <label htmlFor="mission-answer">Tu respuesta</label>}
        <div>{!step.confirmed && <input id="mission-answer" value={answer} onChange={event => setAnswer(event.target.value)} maxLength={500} autoComplete="off" required />}
          <button className="primary" disabled={busy}>{step.confirmed ? 'Continuar' : 'Comprobar respuesta'}</button></div>
      </form>}
      {step.physical && <button className="quiet" disabled={busy} onClick={() => void perform('skipPhysical')}>Continuar sin hacer la actividad</button>}
    </>}
    {error && <p className="feedback" role="alert">{error}</p>}
  </article>;
}

function CipherDisplay({ encoded, format }: { encoded: string; format: 'text' | 'morse' | 'glyph' }) {
  if (!encoded) return null;
  if (format !== 'glyph') return <pre className="cipher-text">{encoded}</pre>;
  return <div className="cipher-glyphs">{encoded.split(' / ').map((word, i) =>
    <span key={i}>{word.split(' ').map((glyph, j) => <Glyph key={j} value={glyph} />)}</span>)}</div>;
}
