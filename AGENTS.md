# Convenciones de desarrollo

- Usa npm y actualiza `package-lock.json` con los cambios de dependencias.
- Conserva el contenido en español colombiano. Consulta `DESIGN.md` al editar las escenas, los sellos o las animaciones.
- Mantén secretos, soluciones, contenido futuro y acceso a datos en módulos de servidor. Las vistas de participante deben proyectar de forma explícita los campos autorizados.
- Usa UTC en la base y `America/Bogota` para fechas editoriales y formularios administrativos.
- Las mutaciones de progreso, recompensas y cola de correo deben compartir la misma transacción. Conserva los identificadores de misión al editar el calendario.
- Ejecuta `npm test`, `npm run typecheck`, `npm run build` y `npm run test:e2e` antes de integrar cambios. Usa Playwright para revisar las escenas reales.
- Mantén las claves y los datos personales fuera de Git. El modo local requiere una activación explícita y está cerrado en producción.
