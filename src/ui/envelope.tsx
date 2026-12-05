'use client';

import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { CompassRose, Contours, Icon, Peaks } from './art';
import { useReady } from './client';

gsap.registerPlugin(useGSAP);

export function Envelope({ headline, message, date, name, title, onOpen, action, footer }: {
  headline: string; message: string; date?: string; name?: string; title?: string;
  onOpen?: () => Promise<void>; action?: string; footer?: React.ReactNode;
}) {
  const scope = useRef<HTMLElement>(null);
  const ready = useReady();
  const current = useRef<gsap.core.Timeline | null>(null);
  const done = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { contextSafe } = useGSAP({ scope });
  async function finish() {
    if (done.current || !onOpen) return;
    done.current = true;
    setBusy(true);
    try { await onOpen(); }
    catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir la carta.');
      done.current = false;
      setBusy(false);
      current.current?.pause(0);
    }
  }
  const open = contextSafe(() => {
    if (!onOpen || busy) return;
    setError('');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { void finish(); return; }
    setBusy(true);
    current.current?.kill();
    current.current = gsap.timeline({ onComplete: finish, defaults: { ease: 'power2.inOut' } })
      .to('.wax', { scale: 1.07, rotation: -9, duration: .22 })
      .to('.wax', { y: 43, rotation: 25, opacity: 0, duration: .42 })
      .to('.envelope-flap', { rotateX: 168, duration: .76 }, '-=.14')
      .to('.envelope-letter', { yPercent: -64, rotation: -4, duration: .74 }, '-=.17')
      .to('.envelope-stage', { y: 28, duration: .52 }, '<')
      .to('.letter-fold', { scaleY: 1, duration: .44 }, '-=.2')
      .to('.envelope-paper-copy', { opacity: 1, duration: .25 }, '-=.16');
  });
  return <main className="cover" ref={scope}>
    <Contours className="cover-contours" />
    <div className="cover-inner">
      <header className="cover-header">
        <div className="cover-brand"><CompassRose /><span>{title || 'Correspondencia privada'}</span></div>
        {date && <time>{date}</time>}
      </header>
      <div className="cover-content">
        <div className="cover-copy">
          <h1>{headline}</h1>
          <p>{message}</p>
          {onOpen && <div className="cover-actions">
            <button className="primary primary-light" onClick={open} disabled={!ready || busy}><Icon name="mail" />{busy ? 'Abriendo…' : action || 'Abrir mi carta'}</button>
            {busy && !done.current && <button className="quiet skip" onClick={() => { current.current?.kill(); void finish(); }}>Omitir animación</button>}
          </div>}
          {error && <p role="alert" className="cover-error">{error}</p>}
        </div>
        <div className="envelope-area">
          <div className="post-orbit" aria-hidden="true"><CompassRose /><span>Correspondencia de campo</span></div>
          <div className="envelope-stage" aria-hidden="true">
            <div className="envelope-base"><Contours /></div>
            <div className="envelope-letter"><span className="envelope-paper-copy">{name ? 'Para ' + name : 'Para mi persona favorita'}</span><div className="letter-fold" /></div>
            <div className="envelope-pocket"><Contours /><Peaks className="envelope-mountains" /></div>
            <div className="envelope-flap"><Contours /></div>
            <div className="wax"><CompassRose /></div>
            <div className="envelope-address">{name ? 'Para ' + name : 'Para mi exploradora'}</div>
            <div className="envelope-postage"><Icon name="mail" /></div>
          </div>
        </div>
      </div>
      <footer className="cover-footer">{footer || <><span>Correspondencia personal</span><span>Entregar en mano</span></>}</footer>
    </div>
  </main>;
}
