'use client';
import { useEffect, useRef, useState } from 'react';

export function Morse({ encoded }: { encoded: string }) {
  const audio = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState('1');
  const [error, setError] = useState('');
  useEffect(() => () => { if (audio.current) void audio.current.close(); }, []);
  async function play(restart = false) {
    setError('');
    try {
      audio.current ??= new AudioContext();
      const ctx = audio.current;
      await ctx.resume();
      if (paused && source.current && !restart) { setPlaying(true); setPaused(false); return; }
      if (source.current) { source.current.onended = null; source.current.stop(); source.current = null; }
      const unit = .12 / Number(speed);
      const pulses: [number, number][] = [];
      let duration = 0;
      for (const word of encoded.split(' / ')) {
        for (const letter of word.split(' ')) {
          for (const mark of letter) {
            const length = mark === '-' ? 3 : 1;
            pulses.push([duration, length * unit]);
            duration += (length + 1) * unit;
          }
          duration += 2 * unit;
        }
        duration += 4 * unit;
      }
      const buffer = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (const [onset, length] of pulses) {
        const start = Math.round(onset * ctx.sampleRate), samples = Math.round(length * ctx.sampleRate);
        for (let i = 0; i < samples && start + i < data.length; i++) {
          const t = i / ctx.sampleRate;
          data[start + i] = .15 * Math.sin(2 * Math.PI * 640 * t) * Math.max(0, Math.min(1, t / .008, (length - t) / .008));
        }
      }
      const node = ctx.createBufferSource();
      source.current = node;
      node.buffer = buffer;
      node.connect(ctx.destination);
      node.onended = () => { if (source.current === node) { source.current = null; setPlaying(false); setPaused(false); } };
      node.start();
      setPlaying(true);
      setPaused(false);
    } catch { setError('El audio no está disponible. Puedes leer los pulsos escritos.'); }
  }
  async function pause() {
    await audio.current?.suspend();
    setPlaying(false);
    setPaused(true);
  }
  return <div className={'radio ' + (playing ? 'radio-live' : '')}>
    <div className="radio-display"><span>Transmisión de campo</span><code>{encoded}</code></div>
    <div className="radio-controls">
      {playing ? <button onClick={pause}>Pausar</button> : <button onClick={() => void play()}>{paused ? 'Continuar' : 'Reproducir'}</button>}
      <button onClick={() => void play(true)}>Repetir</button>
      <label>Velocidad<select value={speed} disabled={playing || paused} onChange={event => setSpeed(event.target.value)}>
        <option value=".7">Lenta</option><option value="1">Normal</option><option value="1.4">Rápida</option>
      </select></label>
    </div>
    {error && <p role="status">{error}</p>}
  </div>;
}
