import type { PoolConfig } from 'pg';

export function databaseConfig(connectionString: string, ca?: string): PoolConfig {
  if (!ca) return { connectionString };

  const url = new URL(connectionString);
  // node-postgres rebuilds the ssl object from these URI parameters.
  for (const parameter of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert']) {
    url.searchParams.delete(parameter);
  }
  return { connectionString: url.toString(), ssl: { ca, rejectUnauthorized: true } };
}
