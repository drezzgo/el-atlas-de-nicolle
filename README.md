# Expedición — Destino nosotros

Una correspondencia privada de cumpleaños. Cuatro cartas fechadas en Bogotá construyen un mapa y un pasaporte. El itinerario y el recuerdo se publican cuando estén confirmados.

## Desarrollo

Instala con `npm ci` usando Node.js 24 o posterior. Copia `.env.example` a `.env.local` y configura `ATLAS_LOCAL=1` y una contraseña en `ATLAS_LOCAL_PASSWORD`. Abre `http://localhost:3000/admin` con `npm run dev`. Usa cualquier correo de formato válido y la contraseña local. Crea la invitación y ábrela en otro dispositivo o ventana. PostgreSQL local guarda el avance en `.atlas-local/db`. Ese entorno registra avisos sin contactar proveedores.

Ejecuta `npm test`, `npm run typecheck`, `npm run build` y `npm run test:e2e`. Playwright usa una base aislada y guarda sus capturas en `test-results/`.

## Producción

1. Crea un proyecto Supabase y aplica [la migración inicial](supabase/migrations/20261205000100_atlas.sql) en el SQL Editor. El contenido inicial se carga al primer acceso autenticado.
2. Crea un usuario en **Authentication → Users** con correo confirmado y contraseña. Guarda su UUID en `ADMIN_USER_ID`. Cierra el registro público en Auth.
3. Crea el bucket privado `atlas-private`. La aplicación admite JPG, PNG y WebP hasta 3,5 MB por foto.
4. Crea un rol con acceso mínimo a la base. Sustituye el marcador por una contraseña única y guárdala fuera de Git.

```sql
create role atlas_app login password 'REEMPLAZAR_POR_SECRETO';
grant connect on database postgres to atlas_app;
grant usage on schema atlas to atlas_app;
grant select, insert, update on atlas.expedition to atlas_app;
grant select, insert, delete on atlas.sessions to atlas_app;
grant select, insert, update, delete on atlas.rate_windows to atlas_app;
create policy app_expedition on atlas.expedition to atlas_app using (true) with check (true);
create policy app_sessions on atlas.sessions to atlas_app using (true) with check (true);
create policy app_rate on atlas.rate_windows to atlas_app using (true) with check (true);
```

5. Configura `DATABASE_URL` con el host y puerto del pooler, el usuario `atlas_app.<referencia-del-proyecto>` y la contraseña codificada como URL. Descarga el certificado público en **Database Settings → SSL Configuration** de Supabase y pega su contenido PEM en `DATABASE_CA_CERT` para verificar la conexión. Copia la URL del proyecto y las claves de servidor en las variables de `.env.example`. [Conexión PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres) y [buckets privados](https://supabase.com/docs/guides/storage/buckets/fundamentals).
6. Importa el repositorio privado a Vercel cuando autorices publicar. Selecciona Node.js 24 y configura `APP_ORIGIN` con la URL HTTPS sin barra final. Genera `HELP_SECRET` y `CRON_SECRET` aleatorios e independientes de al menos 32 caracteres. Usa bases distintas para previsualizaciones y producción.

## Avisos

- **WhatsApp automático.** Registra un remitente de WhatsApp Business en Twilio y una plantilla aprobada con `{{1}}` en el cuerpo. Ejemplo «Expedición. Tienes un aviso de progreso: {{1}}. Entra en tu escritorio para verlo». Configura `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` con el remitente internacional sin el prefijo `whatsapp:`, y `TWILIO_CONTENT_SID`. Registra el consentimiento del destinatario. `WHATSAPP_NUMBER` lleva indicativo de país y número en dígitos. Verifica en Twilio los envíos cuya aceptación quedó incierta antes de reintentarlos. [Plantillas de WhatsApp](https://www.twilio.com/docs/whatsapp/tutorial/send-whatsapp-notification-messages-templates).
- **Asistencia personal.** El mismo número habilita un borrador voluntario y editable en WhatsApp. La solicitud de ayuda se registra en la aplicación.
- **Correo.** Verifica el dominio en Resend y configura `RESEND_API_KEY`, `EMAIL_FROM` y `NOTIFICATION_EMAIL`. El remitente de pruebas está limitado al correo de la cuenta. [Dominios de Resend](https://resend.com/docs/dashboard/domains/introduction).
- **Cola.** El servidor intenta despachar tras responder y conserva los intentos en PostgreSQL. Un cron diario autenticado con `CRON_SECRET` recoge pendientes. El escritorio muestra si el proveedor aceptó el mensaje, su referencia y sus errores. La participante controla el permiso de avisos en la portada y Correspondencia. [Límites del cron de Vercel](https://vercel.com/docs/cron-jobs/usage-and-pricing).

Vercel Hobby admite proyectos personales. Supabase Free ofrece 500 MB de base y 1 GB de archivos, con posibles pausas tras una semana de poca actividad. Resend Free admite hasta 3.000 correos mensuales y 100 diarios. Confirma las tarifas de WhatsApp Business antes de activarlo. [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Supabase](https://supabase.com/pricing), [Resend](https://resend.com/pricing) y [Twilio WhatsApp](https://www.twilio.com/en-us/whatsapp/pricing).

## Checklist de entrega

- [ ] Completa el nombre, firma, carta inicial, dedicatoria y contactos en **Contenido**. La foto del pasaporte es opcional.
- [ ] Revisa horarios en Bogotá. Para trasladar la salida, cambia la fecha del reto final y el itinerario. Las cartas iniciadas conservan su acceso al cambiar la fecha. Usa «Mantener sellada» si necesitas suspender temporalmente una misión iniciada y desmárcalo en la fecha prevista. El progreso se conserva.
- [ ] Configura el objeto del morral. Un paso «Actividad física» acepta confirmación administrativa, contraseña o continuar sin hacerlo.
- [ ] Publica solo información confirmada del viaje y su alternativa. Después del viaje puedes publicar fotos, una carta y la estampa conmemorativa.
- [ ] Prueba el escritorio y un aviso con tus credenciales. Usa **Previsualizar** para revisar fechas simuladas y resoluciones sobre una copia del estado.
- [ ] Genera la invitación, confirma que el QR abre el sobre desde otro dispositivo y guarda la tarjeta como PDF. Regenerar la invitación revoca el enlace anterior y conserva el avance.

## Variantes scout

Las tildes se pliegan, la Ñ se conserva y la puntuación se omite al comparar. Cenit Polar empareja `CENIT` con `POLAR`. La segunda orden se cifra como `ONAGO UL IBTAGE`. AZZA invierte el alfabeto de 26 letras y conserva Ñ. Murciélago intercambia `MURCIELAGO` con `0123456789` para conservar también las cifras. Siete Cruces emplea cuadrantes numerados del 1 al 7 y Clave Gato usa casillas con tres letras y puntos ordinales. [Manual del Grupo Scout San Patricio](https://scoutsanpatricio.com.ar/libros/Destello-TerceraClase.pdf#page=90) y [manual del Pionero Técnico](https://xpresionja.yolasite.com/resources/MANUAL-DE-ESPECIALIDADES-COMPLETO.pdf#page=10).
