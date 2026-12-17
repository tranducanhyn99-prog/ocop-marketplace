import { config } from 'dotenv';

export function loadDatabaseEnv() {
  const path = process.env.MIENVIET_ENV_FILE;
  if (!path) {
    config({ path: '.env.local', quiet: true });
    return;
  }

  const { parsed } = config({ path, processEnv: {}, quiet: true });
  if (!parsed?.DATABASE_URL) {
    throw new Error('Thiếu DATABASE_URL trong tệp MIENVIET_ENV_FILE.');
  }
  process.env.DATABASE_URL = parsed.DATABASE_URL;
}
