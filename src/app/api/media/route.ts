import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { sameOrigin, session, supabase } from '@/server/auth';
import { local } from '@/server/db';

export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await session('admin')) return new Response(null, { status: 403 });
  const file = (await request.formData()).get('photo');
  if (!(file instanceof File) || file.size < 12 || file.size > 3_500_000) {
    return Response.json({ error: 'Sube una foto de hasta 3,5 MB.' }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const signature = bytes.subarray(0, 12);
  const extension = signature.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? 'jpg'
    : signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png'
      : signature.subarray(0, 4).toString() === 'RIFF' && signature.subarray(8).toString() === 'WEBP' ? 'webp' : null;
  if (!extension) return Response.json({ error: 'Usa JPG, PNG o WebP.' }, { status: 400 });
  const id = randomUUID() + '.' + extension;
  if (local()) {
    const path = resolve('.atlas-local/media');
    await mkdir(path, { recursive: true });
    await writeFile(resolve(path, id), bytes);
  } else {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!key) return Response.json({ error: 'Almacenamiento privado sin configurar.' }, { status: 503 });
    const { error } = await supabase(key).storage.from('atlas-private').upload(id, bytes,
      { contentType: 'image/' + (extension === 'jpg' ? 'jpeg' : extension), upsert: false });
    if (error) return Response.json({ error: 'La foto no se pudo guardar.' }, { status: 503 });
  }
  return Response.json({ id }, { headers: { 'Cache-Control': 'no-store' } });
}
