import type { Atlas, Mission } from '../domain/model';

const assistance = {
  required: false, intro: 'La central interceptó un mensaje. Tu compañero scout puede identificar la clave.',
  joke: 'Reconozco oficialmente que mi novio tiene demasiada aura y solicito su inmensa sabiduría scout.',
  action: 'Contactar al scout', fallback: 0,
  reply: 'Información clasificada desbloqueada. La central agradece tu colaboración.',
};

export function initialAtlas(): Atlas {
  const missions: Mission[] = [
    {
      id: 'comienzo', title: 'El comienzo', scene: 'start', opens: '2026-12-05T17:00:00.000Z', previous: [],
      archived: false, pending: false, isFinal: false, achievement: '+1000 de aura',
      letter: 'La primera pista llegó cifrada. Tenemos un pequeño problema: tu compañero scout es el único de la central que conoce el código. Sus servicios tienen un precio negociable.',
      help: { ...assistance, required: true },
      steps: [
        { kind: 'cenit', source: 'TU REGALO NO TERMINA HOY', answers: [], prompt: 'Descifra el mensaje de la central.', hint: 'Empieza por la primera palabra. Tiene dos letras.' },
        { kind: 'cenit', source: 'ELIGE UN ABRIGO', answers: [], prompt: 'Llegó una segunda instrucción. Usa la misma clave.', hint: 'La última palabra es algo que podrías llevar puesto.' },
      ],
      reward: 'Puedes escoger un abrigo o algo que te provoque llevar contigo. Si pasamos por Decathlon, tú eliges.',
      dedication: 'A todas las cosas que empiezan con un «¿y si…?».',
    },
    {
      id: 'senal', title: 'La señal', scene: 'signal', opens: '2026-12-06T15:00:00.000Z', previous: ['comienzo'],
      archived: false, pending: false, isFinal: false, achievement: 'Scout honoraria',
      letter: 'Central a exploradora. Hoy la pista sale de la pantalla. Hay una transmisión esperando y, si quieres, un nudo que podemos aprender juntos.',
      help: { ...assistance },
      steps: [{ kind: 'morse', source: 'BUSCA EN EL MORRAL', answers: [], prompt: 'Escucha la transmisión o lee los pulsos.', hint: 'Cada barra separa dos palabras.' }],
      reward: 'Busca la pista en el morral cuando estemos juntos. Si te animas, practicamos el nudo llano: derecha sobre izquierda, luego izquierda sobre derecha. Se vale seguir sin hacerlo.',
      dedication: 'Para quien escucha hasta las señales pequeñas.',
    },
    {
      id: 'horizonte', title: 'El horizonte', scene: 'stars', opens: '2026-12-08T00:00:00.000Z', previous: ['senal'],
      archived: false, pending: false, isFinal: false, achievement: '',
      letter: 'En la noche de Velitas, guarda un deseo para ti. Afuera hay luces en las ventanas. Esta carta trae unas pocas más.',
      help: { ...assistance, required: true, joke: 'Central scout, aquí la exploradora más linda de Bogotá. Solicito asistencia diplomática, cambio y fuera.' },
      steps: [{ kind: 'cruces', source: 'BAJO LAS ESTRELLAS', answers: [], prompt: 'Lee los signos de izquierda a derecha.', hint: 'Fíjate en el número y en la dirección de cada abertura.' }],
      reward: 'Si estamos juntos, podemos prender una velita y escribir en un papel algo que queramos vivir en la aventura.',
      dedication: 'Hay noches en las que no hacen falta demasiadas luces. A veces basta con estar al lado de la persona correcta.',
    },
    {
      id: 'destino', title: 'El destino', scene: 'summit', opens: '2026-12-08T12:00:00.000Z', previous: ['horizonte'],
      archived: false, pending: false, isFinal: true, achievement: '',
      letter: 'El camino está casi completo. Descifra lo que queda en el mapa.',
      help: { ...assistance },
      steps: [{ kind: 'azza', source: 'DESTINO NOSOTROS', answers: [], prompt: 'Descifra la última anotación.', hint: 'Ambos extremos del alfabeto se encuentran.' }],
      reward: 'Ya puedes abrir la última correspondencia.',
      dedication: 'Al final, el destino nunca fue solamente un lugar. Era vivir algo nuevo contigo.',
    },
  ];
  return {
    profile: {
      title: 'Expedición — Destino nosotros', name: '', signature: 'Tu compañero de expedición',
      headline: 'Hay lugares que aún nos esperan.', dedication: 'Para mi persona favorita.',
      date: '2026-12-05', number: '001', photo: '', whatsapp: '', notificationEmail: '',
      channels: 'auto', eventKinds: ['letter', 'help', 'step', 'mission', 'reveal'],
      compass: 'Información clasificada: tu compañero scout está ridículamente enamorado de ti.',
      initial: 'Mi amor:\n\nEste año quería regalarte algo diferente.\n\nNo quería que tu cumpleaños terminara cuando apagáramos las velas, ni que tu regalo fuera simplemente algo que pudieras guardar en una caja.\n\nQuiero regalarte una historia que todavía no hemos vivido.\n\nDurante los próximos días recibirás algunas cartas. Cada una contiene una pista, un pequeño desafío y una parte de lo que estoy preparando para nosotros.\n\nNo necesitas ser scout. Para eso tienes a tu compañero de expedición. Aunque debo advertirte que sus servicios tienen un precio: posiblemente algún mensaje vergonzoso, un reconocimiento a su increíble aura o un besito.\n\nSolo necesito que tengas curiosidad, ganas de descubrir cosas nuevas y que disfrutes cada pequeño momento.\n\nEl resto lo iremos descubriendo juntos.\n\nFeliz cumpleaños, mi amor.',
    },
    missions,
    trip: { published: false, destination: '', departure: '', duration: '', route: '', lodging: '', itinerary: '', gear: [], alternate: '', letter: '', photo: '' },
    memory: { published: false, title: 'Lo que vivimos', letter: '', photos: [], dedication: '' },
    invitation: null, progress: {}, stamps: {}, achievements: {},
    notices: true, sound: false, packed: [], outbox: {}, generation: 1,
  };
}
