'use client';
import { useState } from 'react';
import { requestAtlas, useReady } from '@/ui/client';
import { CompassRose, Contours, Icon } from '@/ui/art';

export default function Entry() {
  const ready = useReady();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function enter() {
    setBusy(true);
    setMessage('');
    try {
      await requestAtlas('exchange', { value: location.hash.slice(1) });
      history.replaceState(null, '', '/entrada');
      location.replace('/');
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  }
  return <main className="access-shell"><Contours className="cover-contours" /><section className="access-sheet">
    <CompassRose className="access-rose" />
    <h1>Correspondencia privada</h1>
    <p>Tu invitación te da acceso a la carta y guarda tu avance en esta expedición.</p>
    <button className="primary" onClick={enter} disabled={!ready || busy}><Icon name="mail" />{busy ? 'Validando…' : 'Usar mi invitación'}</button>
    <p className="feedback" role="alert">{message}</p>
  </section></main>;
}
