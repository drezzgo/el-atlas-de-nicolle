import type { Metadata } from 'next';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/source-sans-3';
import './globals.css';

export const metadata: Metadata = {
  title: 'Correspondencia privada',
  description: 'Una carta te espera.',
  robots: { index: false, follow: false, nocache: true },
  openGraph: { title: 'Correspondencia privada', description: 'Abre tu invitación para continuar.', type: 'website', locale: 'es_CO' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es-CO"><body>{children}</body></html>;
}
