import { test } from 'node:test';
import assert from 'node:assert/strict';
import { databaseConfig } from '../src/server/database-config.ts';

test('el certificado explícito prevalece sobre el modo TLS de la URL del pooler', () => {
  const url = 'postgresql://atlas_app.project:example@db.example.test:6543/postgres?sslmode=verify-full&application_name=atlas';
  const config = databaseConfig(url, 'example-ca');
  assert.deepEqual(config.ssl, { ca: 'example-ca', rejectUnauthorized: true });
  const uri = new URL(config.connectionString!);
  assert.equal(uri.searchParams.has('sslmode'), false);
  assert.equal(uri.searchParams.get('application_name'), 'atlas');
});

test('sin un certificado configurado se conserva la URL de PostgreSQL', () => {
  const url = 'postgresql://db.example.test/postgres?sslmode=verify-full';
  const config = databaseConfig(url);
  assert.equal(config.connectionString, url);
  assert.equal(config.ssl, undefined);
});
