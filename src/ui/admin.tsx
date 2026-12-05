'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { CompassRose, Contours, Stamp } from './art';
import { bogotaDate, localDate, requestAtlas, useReady, utcDate } from './client';
import { cipherNames } from '@/domain/ciphers';
import type { Atlas, Delivery, Earned, Mission, Profile, Progress, Trip, Memory, Visit } from '@/domain/model';

const Front = dynamic(() => import('./front').then(module => module.Front));
type Content = Pick<Atlas, 'profile' | 'missions' | 'trip' | 'memory' | 'opened'> & {
  invited: boolean; progress: Record<string, Omit<Progress, 'code'> & { codeExpires?: number }>;
  stamps: Earned[]; achievements: Earned[]; outbox: Delivery[];
};
type Send = (action: string, payload?: Record<string, unknown>) => Promise<void>;
const tabs = ['Invitación', 'Solicitudes', 'Contenido', 'Misiones', 'Viaje', 'Recuerdos', 'Avisos', 'Previsualizar'] as const;

export function AdminLogin() {
  const ready = useReady();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <main className="access-shell"><Contours className="cover-contours" /><section className="access-sheet">
    <CompassRose className="access-rose" /><h1>Escritorio del scout</h1>
    <form onSubmit={async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      setBusy(true); setError('');
      try { await requestAtlas('login', { data }); location.replace('/admin'); }
      catch (error) { setError((error as Error).message); setBusy(false); }
    }}>
      <label htmlFor="admin-email">Correo</label><input id="admin-email" type="email" name="email" autoComplete="username" required />
      <label htmlFor="admin-password">Contraseña</label><input id="admin-password" type="password" name="password" autoComplete="current-password" required />
      <button className="primary" disabled={!ready || busy}>{busy ? 'Validando…' : 'Ingresar'}</button>
    </form>
    {error && <p className="feedback" role="alert">{error}</p>}
  </section></main>;
}
export function Admin({ content }: { content: Content }) {
  const ready = useReady();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Invitación');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  const [qr, setQr] = useState('');
  const [preview, setPreview] = useState<Visit>();
  const [code, setCode] = useState<Record<string, { code: string; message: string }>>({});
  const [newMission, setNewMission] = useState(false);
  const router = useRouter();
  const invited = content.invited || !!link;
  const operations: Send = async (action, payload = {}) => {
    setBusy(true); setMessage(''); setError('');
    try {
      if (action === 'invite') {
        const { link } = await requestAtlas<{ link: string }>(action, payload);
        setLink(link);
        setQr(await (await import('qrcode')).toDataURL(link, { errorCorrectionLevel: 'M', width: 420, margin: 4 }));
      } else if (action === 'issue') {
        const result = await requestAtlas<{ code: string; message: string }>(action, payload);
        setCode(value => ({ ...value, [String(payload.id)]: result }));
      } else if (action === 'preview') {
        setPreview(await requestAtlas<Visit>(action, payload));
        return;
      } else {
        await requestAtlas(action, payload);
        if (action === 'revoke') { setLink(''); setQr(''); }
        if (action === 'revokeHelp' || action === 'approve') setCode(value => { const next = { ...value }; delete next[String(payload.id)]; return next; });
        if (action === 'saveMission') setNewMission(false);
        if (action === 'logout') { location.replace('/admin'); return; }
      }
      setMessage(action === 'testNotification' ? 'El aviso de prueba quedó en la cola.' : 'Cambios guardados.');
      router.refresh();
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  };
  function select(next: typeof tab) { setTab(next); setError(''); setMessage(''); setPreview(undefined); }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); setMessage('Copiado.'); }
    catch { setError('No se pudo copiar. Mantén pulsado el texto para seleccionarlo.'); }
  }
  if (preview) return <><div className="preview-bar"><span>Previsualización privada</span>
    <button className="secondary" onClick={() => setPreview(undefined)}>Volver al escritorio</button></div><Front initial={preview} preview /></>;
  return <div className="admin-shell">
    <header className="admin-header"><div><CompassRose /><h1>Escritorio del scout</h1></div><button className="quiet" disabled={busy} onClick={() => void operations('logout')}>Cerrar sesión</button></header>
    <nav className="admin-nav" aria-label="Administración">{tabs.map(item => <button key={item} aria-current={item === tab ? 'page' : undefined} onClick={() => select(item)}>{item}</button>)}</nav>
    <main className="admin-main">
      <div aria-live="polite" className="admin-feedback">{error || message}</div>
      <section className="sheet admin-section"><h2>{tab}</h2>
      <fieldset className="admin-work" disabled={!ready || busy}>
      {tab === 'Invitación' && <>
        <p>{invited ? 'Hay una invitación activa.' : 'Genera la invitación cuando quieras compartir el atlas.'} Guarda el enlace en un lugar privado.</p>
        <div className="admin-actions">
          <button className="primary" onClick={() => { if (!invited || confirm('¿Generar otra invitación y revocar el enlace actual?')) void operations('invite'); }}>{invited ? 'Regenerar invitación' : 'Generar invitación'}</button>
          {invited && <button className="secondary" onClick={() => { if (confirm('¿Revocar la invitación y cerrar sus sesiones?')) void operations('revoke'); }}>Revocar invitación</button>}
        </div>
        {link && qr && <><label className="field">Enlace privado<input value={link} readOnly /></label>
          <div className="admin-actions"><button className="secondary" onClick={() => void copy(link)}>Copiar enlace</button>
            <a className="secondary" href={qr} download="invitacion-atlas-qr.png">Descargar QR</a>
            <button className="secondary" onClick={() => print()}>Imprimir tarjeta</button></div>
          <article className="invite-print"><CompassRose /><h3>Nuestra próxima aventura</h3><p>{content.profile.title}</p>
            <img src={qr} alt="Código QR de la invitación privada" width="192" height="192" />
            <p>{content.profile.dedication}</p><time>{content.profile.date}</time></article>
        </>}
        <details className="admin-detail"><summary>Progreso y restablecimiento</summary>
          <p>{content.opened ? 'Carta abierta el ' + bogotaDate(content.opened, true) : 'Carta pendiente de apertura'}.</p>
          {content.stamps.map(item => <p key={item.title}>{item.title} — {bogotaDate(item.at, true)}</p>)}
          <form className="admin-fields" onSubmit={event => { event.preventDefault(); void operations('reset', { value: new FormData(event.currentTarget).get('confirm') }); }}>
            <label className="field">Escribe RESTABLECER para borrar el progreso<input name="confirm" required pattern="RESTABLECER" /></label>
            <button className="secondary">Restablecer progreso</button></form>
        </details>
      </>}
      {tab === 'Solicitudes' && <>
        {Object.keys(content.progress).length === 0 && <p>Aún no hay misiones iniciadas.</p>}
        {content.missions.filter(mission => content.progress[mission.id]).map(mission => {
          const progress = content.progress[mission.id], step = mission.steps[progress.step];
          return <article key={mission.id} className="admin-record"><h3>{mission.title}</h3>
            {progress.completed ? <p>Completada el {bogotaDate(progress.completed, true)}.</p> : <>
              <p>{progress.helpAt ? 'Ayuda solicitada el ' + bogotaDate(progress.helpAt, true) : 'En curso'}{progress.manualAt ? ' · Manual autorizado' : ''}</p>
              {step && <p>Clave: {cipherNames[step.kind]}</p>}
              {progress.codeExpires && <p>El código vence el {bogotaDate(new Date(progress.codeExpires).toISOString(), true)}.</p>}
              <div className="admin-actions"><button className="primary" onClick={() => void operations('issue', { id: mission.id })}>Generar código</button>
                <button className="secondary" onClick={() => void operations('approve', { id: mission.id })}>Autorizar manual</button>
                <button className="quiet" onClick={() => void operations('revokeHelp', { id: mission.id })}>Revocar ayuda</button>
                {step?.kind === 'actividad' && <button className="secondary" onClick={() => void operations('confirmPhysical', { id: mission.id })}>Confirmar actividad</button>}
              </div>
              {code[mission.id] && <div className="admin-actions"><code>{code[mission.id].code}</code>
                <button className="quiet" onClick={() => void copy(code[mission.id].code)}>Copiar código</button>
                <button className="quiet" onClick={() => void copy(code[mission.id].message)}>Copiar respuesta de WhatsApp</button></div>}
            </>}
          </article>;
        })}
      </>}
      {tab === 'Contenido' && <ProfileForm initial={content.profile} save={operations} />}
      {tab === 'Misiones' && <>
        <button className="secondary" onClick={() => setNewMission(value => !value)}>{newMission ? 'Cancelar nueva misión' : 'Crear misión'}</button>
        {newMission && <MissionForm initial={emptyMission()} missions={content.missions} save={operations} />}
        {content.missions.map(mission => <details className="admin-detail" key={mission.id}>
          <summary>{mission.title}{mission.archived ? ' (archivada)' : ''}</summary>
          <div className="admin-actions"><button className="quiet" onClick={() => void operations('move', { id: mission.id, flag: true })}>Mover arriba</button>
            <button className="quiet" onClick={() => void operations('move', { id: mission.id, flag: false })}>Mover abajo</button></div>
          <MissionForm initial={mission} missions={content.missions} save={operations} />
        </details>)}
      </>}
      {tab === 'Viaje' && <TripForm initial={content.trip} save={operations} />}
      {tab === 'Recuerdos' && <>
        <MemoryForm initial={content.memory} save={operations} />
        <form className="admin-fields admin-record" onSubmit={event => { event.preventDefault(); void operations('grant', { data: Object.fromEntries(new FormData(event.currentTarget)) }); }}>
          <h3>Conceder un logro</h3><label className="field">Nombre<input name="title" required maxLength={160} /></label>
          <label className="field">Dedicatoria<textarea name="dedication" rows={2} /></label><button className="secondary">Conceder logro</button>
        </form>
        {content.achievements.map(item => <p key={item.title}>{item.title} — {bogotaDate(item.at)}</p>)}
      </>}
      {tab === 'Avisos' && <>
        <p>Un aviso marcado como aceptado tiene un identificador del proveedor y puede seguir pendiente de entrega.</p>
        <button className="primary" onClick={() => void operations('testNotification')}>Poner aviso de prueba en cola</button>
        <button className="quiet" onClick={() => router.refresh()}>Actualizar registro</button>
        {content.outbox.map(item => <article className="admin-record" key={item.id}><strong>{item.text}</strong>
          <p>{item.channel === 'whatsapp' ? 'WhatsApp' : 'Correo'} · {item.receipt ? (item.receipt === 'delivered' ? 'Entregado' : 'Entrega fallida')
            : { sent: 'Aceptado', sending: 'En curso', error: 'Error', queued: 'En cola', cancelled: 'Cancelado' }[item.status]} · {item.attempts} intentos</p>
          {item.reference && <small>Referencia del proveedor: {item.reference}</small>}
          {item.error && <p>{item.error}</p>}
          {item.status === 'error' && <button className="quiet" onClick={() => {
            const needsVerification = item.uncertain;
            if (!needsVerification || confirm('¿Verificaste en Twilio que el mensaje no fue aceptado?')) void operations('retry', { id: item.id, flag: !!needsVerification });
          }}>Reintentar envío</button>}
        </article>)}
      </>}
      {tab === 'Previsualizar' && <form className="admin-fields" onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        void operations('preview', { id: values.get('id') || undefined, data: { date: utcDate(String(values.get('date'))), scenario: values.get('scenario') } });
      }}><label className="field">Fecha simulada (Bogotá)<input type="datetime-local" name="date" defaultValue={localDate(new Date().toISOString())} required /></label>
        <label className="field">Estación<select name="id"><option value="">Primera disponible</option>{content.missions.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>
        <label className="field">Estado<select name="scenario"><option value="sealed">Mapa inicial</option><option value="available">Disponible</option>
          <option value="active">En progreso</option><option value="help">Asistencia solicitada</option><option value="manual">Manual abierto</option><option value="complete">Camino completo</option></select></label>
        <button className="primary">Abrir previsualización</button>
      </form>}
      </fieldset></section>
    </main>
  </div>;
}

function TextField({ label, value, onChange, long, type = 'text', required }: {
  label: string; value: string; onChange: (value: string) => void; long?: boolean; type?: string; required?: boolean;
}) {
  return <label className="field">{label}{long ? <textarea rows={4} value={value} onChange={event => onChange(event.target.value)} required={required} />
    : <input type={type} value={value} onChange={event => onChange(event.target.value)} required={required} />}</label>;
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="check-field"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} /> {label}</label>;
}
function Photo({ current, onChange }: { current: string; onChange: (id: string) => void }) {
  const [status, setStatus] = useState('');
  return <div className="admin-photo">{current && <><img src={'/api/media/' + current} alt="Imagen privada" width="125" /><button type="button" className="quiet" onClick={() => onChange('')}>Quitar fotografía</button></>}
    <label className="field">Subir fotografía privada<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async event => {
      const photo = event.target.files?.[0];
      if (!photo) return;
      if (photo.size > 3_500_000) { setStatus('La foto debe pesar menos de 3,5 MB.'); return; }
      setStatus('Subiendo…');
      const data = new FormData(); data.set('photo', photo);
      try {
        const result = await fetch('/api/media', { method: 'POST', body: data });
        const value = await result.json() as { id?: string; error?: string };
        if (!result.ok || !value.id) throw new Error(value.error);
        onChange(value.id); setStatus('Foto subida. Guarda el formulario para publicarla.');
      } catch (error) { setStatus((error as Error).message || 'No se pudo subir la foto.'); }
    }} /></label>
    <p role="status">{status}</p>
  </div>;
}
function ProfileForm({ initial, save }: { initial: Profile; save: Send }) {
  const [data, set] = useState(initial);
  const fields = [
    ['title', 'Nombre de la expedición'], ['name', 'Nombre de la exploradora'], ['signature', 'Tu firma'],
    ['headline', 'Título inicial'], ['dedication', 'Dedicatoria del sobre'], ['number', 'Número del pasaporte'],
    ['whatsapp', 'WhatsApp internacional (solo dígitos)'], ['notificationEmail', 'Correo de avisos'], ['compass', 'Nota secreta de la brújula'],
  ] as const;
  const events = { letter: 'Apertura de carta', help: 'Solicitud de ayuda', manual: 'Apertura de manual',
    step: 'Pista intermedia', mission: 'Misión y estampa', achievement: 'Logro secreto', reveal: 'Itinerario descubierto' } as const;
  return <form className="admin-fields" onSubmit={event => { event.preventDefault(); void save('profile', { data }); }}>
    {fields.map(([key, label]) => <TextField key={key} label={label} value={data[key]} onChange={value => set({ ...data, [key]: value })} />)}
    <TextField label="Fecha del cumpleaños" type="date" value={data.date} onChange={date => set({ ...data, date })} required />
    <TextField label="Carta de cumpleaños" value={data.initial} onChange={initial => set({ ...data, initial })} long />
    <Photo current={data.photo} onChange={photo => set({ ...data, photo })} />
    <label className="field">Canal de avisos<select value={data.channels} onChange={event => set({ ...data, channels: event.target.value as Profile['channels'] })}>
      <option value="auto">WhatsApp si está configurado, con correo de respaldo</option><option value="whatsapp">WhatsApp</option><option value="email">Correo</option><option value="both">Ambos</option>
    </select></label>
    <div className="check-grid">{Object.entries(events).map(([key, label]) => {
      const event = key as keyof typeof events;
      return <Check key={key} label={label} checked={data.eventKinds.includes(event)} onChange={include => set({ ...data,
        eventKinds: include ? [...data.eventKinds, event] : data.eventKinds.filter(value => value !== event) })} />;
    })}</div>
    <button className="primary">Guardar contenido</button>
  </form>;
}
function emptyMission(): Mission {
  return { id: 'mision-' + crypto.randomUUID().slice(0, 8), title: '', opens: new Date().toISOString(), previous: [], archived: false, pending: true,
    scene: 'start', letter: '', steps: [{ kind: 'cenit', source: '', answers: [], prompt: '', hint: '' }],
    help: { required: false, intro: '', joke: '', action: 'Contactar al scout', fallback: 0, reply: '' }, reward: '', dedication: '', achievement: '', isFinal: false };
}
function MissionForm({ initial, missions, save }: { initial: Mission; missions: Mission[]; save: Send }) {
  const [data, set] = useState(initial);
  const [date, setDate] = useState(localDate(initial.opens));
  const fields = [['title', 'Título', false], ['letter', 'Correspondencia', true], ['reward', 'Recompensa', true],
    ['dedication', 'Dedicatoria de la estampa', true], ['achievement', 'Logro secreto al completar', false]] as const;
  const arts = { start: 'Sobre', signal: 'Radio', stars: 'Estrellas', summit: 'Cumbre', memory: 'Recuerdo', secret: 'Secreto' } as const;
  function changeStep(index: number, patch: Partial<Mission['steps'][number]>) {
    set({ ...data, steps: data.steps.map((step, i) => i === index ? { ...step, ...patch } : step) });
  }
  return <form className="admin-fields" onSubmit={event => { event.preventDefault(); void save('saveMission', { data: { ...data, opens: utcDate(date) } }); }}>
    {fields.map(([key, label, long]) => <TextField key={key} label={label} value={data[key]} long={long}
      required={key === 'title'} onChange={value => set({ ...data, [key]: value })} />)}
    <TextField label="Apertura en Bogotá" type="datetime-local" value={date} onChange={setDate} required />
    <label className="field">Arte de estampa<select value={data.scene} onChange={event => set({ ...data, scene: event.target.value as Mission['scene'] })}>
      {Object.entries(arts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    <Stamp art={data.scene} title={data.title || 'Estampa'} />
    <div className="check-grid">
      <Check label="Mantener sellada" checked={data.pending} onChange={pending => set({ ...data, pending })} />
      <Check label="Archivada" checked={data.archived} onChange={archived => set({ ...data, archived })} />
      <Check label="Abre la revelación final" checked={data.isFinal} onChange={isFinal => set({ ...data, isFinal })} />
      <Check label="Requiere asistencia" checked={data.help.required} onChange={required => set({ ...data, help: { ...data.help, required } })} />
    </div>
    {missions.some(item => item.id !== data.id) && <details className="admin-detail"><summary>Misiones previas</summary>{missions.filter(item => item.id !== data.id).map(item =>
      <Check key={item.id} label={item.title} checked={data.previous.includes(item.id)} onChange={flag => set({ ...data,
        previous: flag ? [...data.previous, item.id] : data.previous.filter(value => value !== item.id) })} />)}</details>}
    <details className="admin-detail"><summary>Asistencia y WhatsApp</summary>
      {([['intro', 'Introducción'], ['joke', 'Mensaje voluntario'], ['action', 'Texto del botón'], ['reply', 'Texto al autorizar']] as const).map(([key, label]) =>
        <TextField key={key} label={label} long={key !== 'action'} value={data.help[key]} onChange={value => set({ ...data, help: { ...data.help, [key]: value } })} />)}
      <TextField label="Minutos para ayuda automática (vacío desactiva)" type="number" value={data.help.fallback?.toString() ?? ''}
        onChange={value => set({ ...data, help: { ...data.help, fallback: value === '' ? null : Number(value) } })} />
    </details>
    {data.steps.map((step, index) => <div className="admin-step" key={index}><h3>Pista {index + 1}</h3>
      <label className="field">Clave o actividad<select value={step.kind} onChange={event => changeStep(index, { kind: event.target.value as typeof step.kind })}>
        {Object.entries(cipherNames).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
      <TextField label="Frase original o texto del acertijo" value={step.source} long onChange={source => changeStep(index, { source })} />
      <TextField label="Instrucción" value={step.prompt} onChange={prompt => changeStep(index, { prompt })} />
      <TextField label="Pista adicional" value={step.hint} onChange={hint => changeStep(index, { hint })} />
      <TextField label="Respuestas explícitas (una por línea)" value={step.answers.join('\n')} long onChange={value => changeStep(index, { answers: value.split('\n') })} />
      {data.steps.length > 1 && <button className="quiet" type="button" onClick={() => set({ ...data, steps: data.steps.filter((_, i) => i !== index) })}>Quitar pista</button>}
    </div>)}
    <div className="admin-actions"><button type="button" className="secondary" onClick={() => set({ ...data,
      steps: [...data.steps, { kind: 'cenit', source: '', answers: [], prompt: '', hint: '' }] })}>Añadir pista</button>
      <button className="primary">Guardar misión</button></div>
  </form>;
}
function TripForm({ initial, save }: { initial: Trip; save: Send }) {
  const [data, set] = useState(initial);
  const fields = [['destination', 'Destino confirmado', false], ['departure', 'Salida', false], ['duration', 'Duración', false], ['route', 'Ruta general', false],
    ['lodging', 'Lugar de la noche', false], ['itinerary', 'Itinerario y recomendaciones', true], ['alternate', 'Plan alternativo', true], ['letter', 'Última carta', true]] as const;
  return <form className="admin-fields" onSubmit={event => { event.preventDefault(); void save('trip', { data: { ...data, gear: [...new Set(data.gear.map(item => item.trim()).filter(Boolean))] } }); }}>
    {fields.map(([key, label, long]) => <TextField key={key} label={label} long={long} value={data[key]} onChange={value => set({ ...data, [key]: value })} />)}
    <TextField label="Equipaje (un elemento por línea)" long value={data.gear.join('\n')} onChange={value => set({ ...data, gear: value.split('\n') })} />
    <Photo current={data.photo} onChange={photo => set({ ...data, photo })} />
    <Check label="Publicar para quien completó el camino" checked={data.published} onChange={published => set({ ...data, published })} />
    <button className="primary">Guardar viaje</button>
  </form>;
}
function MemoryForm({ initial, save }: { initial: Memory; save: Send }) {
  const [data, set] = useState(initial);
  return <form className="admin-fields" onSubmit={event => { event.preventDefault(); void save('saveMemory', { data }); }}>
    <TextField label="Título" required value={data.title} onChange={title => set({ ...data, title })} />
    <TextField label="Carta posterior al viaje" long value={data.letter} onChange={letter => set({ ...data, letter })} />
    <TextField label="Dedicatoria de la estampa" long value={data.dedication} onChange={dedication => set({ ...data, dedication })} />
    {!!data.photos.length && <div className="memory-photos">{data.photos.map(id => <div key={id}>
      <img src={'/api/media/' + id} alt="Fotografía del recuerdo" /><button type="button" className="quiet" onClick={() => set({ ...data, photos: data.photos.filter(item => item !== id) })}>Quitar</button>
    </div>)}</div>}
    <Photo current="" onChange={id => set({ ...data, photos: [...data.photos, id] })} />
    <Check label="Publicar el recuerdo" checked={data.published} onChange={published => set({ ...data, published })} />
    <button className="primary">Guardar recuerdo</button>
  </form>;
}
