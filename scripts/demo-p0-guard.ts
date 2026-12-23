/** Destructive P0 reset is limited to its dedicated local PostgreSQL instance. */
export function demoDatabaseUrl(env: Record<string, string | undefined>): string {
  const value = env.DATABASE_URL;
  if (env.APP_ENV !== 'demo' || env.POSTGRES_DB !== 'mienviet_p0_demo' || !value) throw new Error('Cần cấu hình DB demo P0 riêng.');
  const url = new URL(value);
  const local = url.hostname === '127.0.0.1' && url.port === '55444';
  const compose = env.MV_P0_COMPOSE === '1' && url.hostname === 'db' && url.port === '5432';
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || (!local && !compose) || url.pathname !== '/mienviet_p0_demo' || url.search || url.hash) {
    throw new Error('Chỉ dùng PostgreSQL demo P0 riêng.');
  }
  return value;
}
