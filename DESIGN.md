# Expedición — Destino nosotros

Una invitación privada para una exploradora. La primera escena presenta un sobre físico en una mesa de cartografía nocturna color ciruela. La escala del sobre, el lacre y el relieve de la solapa concentran la atención en la apertura. La radio y la escena de Velitas conservan sus tintas nocturnas. El mapa y las cartas usan papel marfil con tintas distintas.

## Sistema visual

- Serif Fraunces para los títulos y la dedicatoria del sobre. Source Sans 3 para navegación, formularios y texto de lectura. Ambas fuentes se sirven desde la aplicación.
- Fondo mora `#211624`, lacre ciruela `#755477`, papel `#f1eee5`, tinta `#292e29`, bosque `#273e32` y detalles en latón. Las superficies del sobre usan tonos propios para distinguir las capas.
- SVG originales para curvas de nivel, brújula, acantilados, pinos, glifos scout y estampas. El mapa es abstracto y evita accidentes reconocibles. Las fotografías personales llegan desde administración.
- Composiciones del recorrido: sobre a escala grande, carta de lectura, mapa navegable, cubierta de pasaporte, radio sobre tinta y correspondencia a la luz de una vela. Las estaciones pendientes comparten marcas neutras.
- En móvil, la portada apila texto y sobre. El mapa conserva un recorrido sinuoso. Áreas táctiles de al menos 44 px, foco visible y alta legibilidad. La animación admite omisión y movimiento reducido. El Morse siempre se puede leer.

## Montaje y prioridades

Empezar con el recorrido que va de la invitación a la primera estampa, con asistencia y progreso persistentes. Extenderlo a las misiones siguientes, la revelación y el archivo posterior. Probar las transformaciones del sobre, el paso de aplicación a WhatsApp, el recorrido sin bromas y el acceso desde otro dispositivo.

El servidor conserva el calendario en UTC, autoriza cada transición y proyecta los datos disponibles. La invitación y la administración tienen sesiones separadas. Producción usa Supabase y desarrollo usa PGlite, con la misma migración PostgreSQL. El correo se procesa mediante una cola persistente tras confirmar el progreso.

## Revisión visual

La prueba de Playwright captura el sobre en cinco anchos, además de las estaciones, la asistencia, el pasaporte, la revelación y el escritorio móvil. En la revisión se bajó el contraste de las curvas nocturnas, se ordenaron las estampas por misión y se ajustó el ancho de los glifos para pantallas estrechas. El atlas conserva las ilustraciones SVG originales solicitadas como parte de la navegación y la apertura.
