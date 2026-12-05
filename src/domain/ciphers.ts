export const cipherNames = {
  cenit: 'Cenit Polar', morse: 'Código Morse', murcielago: 'Murciélago',
  cruces: 'Siete Cruces', azza: 'AZZA', gato: 'Clave Gato', cesar: 'César',
  invertidas: 'Palabras invertidas', acrostico: 'Acróstico', acertijo: 'Acertijo',
  recuerdo: 'Recuerdo de pareja', compuesto: 'Mensaje compuesto', actividad: 'Actividad física',
};
export type Cipher = keyof typeof cipherNames;

const alphabet = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
const morse = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --.-- --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(' ');
const latin = alphabet.replace('Ñ', '');
export function plain(text: string) {
  return text.toUpperCase().normalize('NFC').replace(/Ñ/g, '\u0001')
    .normalize('NFD').replace(/\p{M}/gu, '').replace(/\u0001/g, 'Ñ')
    .replace(/[^A-ZÑ0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}
export function matches(text: string, answers: string[]) {
  const normalized = plain(text).replaceAll(' ', '');
  return normalized.length > 0 && answers.some(answer => plain(answer).replaceAll(' ', '') === normalized);
}
function pairs(source: string, target: string) {
  return Object.fromEntries([...source].map((character, index) => [character, target[index]]));
}
const maps = {
  cenit: pairs('CENITPOLAR', 'POLARCENIT'),
  azza: pairs(latin, [...latin].reverse().join('')),
  cesar: pairs(alphabet, alphabet.slice(3) + alphabet.slice(0, 3)),
  murcielago: pairs('MURCIELAGO0123456789', '0123456789MURCIELAGO'),
  morse: Object.fromEntries([...(alphabet + '0123456789')].map((character, index) => [character, morse[index]])),
  gato: Object.fromEntries([...alphabet].map((character, index) => [character, 'G' + (index / 3 | 0) + (index % 3 + 1)])),
  cruces: Object.fromEntries([...alphabet].map((character, index) => [character, 'X' + index % 4 + (Math.floor(index / 4) + 1)])),
};
const tokenized = new Set<Cipher>(['morse', 'gato', 'cruces']);
const isTextChallenge = (kind: Cipher) => ['acrostico', 'acertijo', 'recuerdo', 'actividad'].includes(kind);

function transform(kind: Cipher, message: string, reverse: boolean): string {
  if (kind === 'compuesto') {
    return reverse ? decode('invertidas', decode('cenit', message)) : encode('cenit', encode('invertidas', message));
  }
  if (kind === 'invertidas') return plain(message).split(' ').map(word => [...word].reverse().join('')).join(' ');
  if (isTextChallenge(kind)) return kind === 'acrostico' && reverse
    ? message.split(/\r?\n/).map(line => plain(line)[0] || '').join('') : message;
  const table = maps[kind as keyof typeof maps];
  const dictionary = reverse ? Object.fromEntries(Object.entries(table).map(([letter, value]) => [value, letter])) : table;
  if (!tokenized.has(kind)) return [...plain(message)].map(letter => dictionary[letter] ?? letter).join('');
  const words = reverse ? message.split(/\s*\/\s*/) : plain(message).split(' ');
  return words.map(word => {
    const letters = reverse ? word.trim().split(/\s+/) : [...word];
    return letters.map(letter => dictionary[letter] ?? letter).join(reverse ? '' : ' ');
  }).join(reverse ? ' ' : ' / ');
}
export const encode = (kind: Cipher, text: string) => transform(kind, text, false);
export const decode = (kind: Cipher, text: string) => transform(kind, text, true);
export function reference(kind: Cipher): [string, string][] {
  if (isTextChallenge(kind)) return [];
  const letters = [...alphabet, ...(kind === 'morse' || kind === 'murcielago' ? '0123456789' : '')];
  return letters.map(letter => [letter, encode(kind, letter)]);
}

export const cipherInstructions: Record<Cipher, string> = {
  cenit: 'Intercambia las letras que ocupan la misma posición en CENIT y POLAR. Las demás se quedan donde están.',
  morse: 'Cada grupo de puntos y rayas representa una letra. La barra separa palabras.',
  murcielago: 'Relaciona MURCIELAGO con los números del 0 al 9. Una cifra del mensaje representa su letra compañera.',
  cruces: 'La abertura indica el cuadrante y el número señala una de las siete cruces. Busca ambos en la tabla.',
  gato: 'El borde indica una casilla del tablero. Los puntos señalan la posición de la letra dentro de ella.',
  azza: 'Lee el alfabeto de atrás hacia adelante. A se vuelve Z y B se vuelve Y. La Ñ conserva su lugar.',
  cesar: 'Retrocede tres letras en el alfabeto para leer el mensaje. La Ñ cuenta como letra.',
  invertidas: 'Lee cada palabra de derecha a izquierda y conserva su orden.',
  acrostico: 'Lee la primera letra de cada línea y júntalas.',
  acertijo: 'Lee la pista y piensa en la respuesta que mejor encaja.',
  recuerdo: 'Piensa en el recuerdo que describe la carta.',
  compuesto: 'Primero aplica Cenit Polar. Después lee cada palabra de derecha a izquierda.',
  actividad: 'Tu compañero puede confirmar la actividad o darte una contraseña.',
};
