import fs from 'fs';
import path from 'path';
import { ROOT } from '../paths';

export function loadCmsEnv() {
  const envPath = path.join(ROOT, 'cms/.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m || line.trim().startsWith('#')) continue;
      const key = m[1];
      let val = m[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }

  return {
    url: (process.env.DIRECTUS_URL || 'http://localhost:8055').replace(
      /\/$/,
      '',
    ),
    email: process.env.ADMIN_EMAIL || 'admin@example.com',
    password: process.env.ADMIN_PASSWORD || 'admin123456',
    token: process.env.DIRECTUS_TOKEN || 'wiki-cms-local-dev-token',
  };
}

export async function waitForDirectus(url: string, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${url}/server/ping`);
      if (res.ok || res.status === 200) {
        const text = (await res.text()).trim();
        if (text === 'pong' || res.ok) return;
      }
    } catch {
      // retry
    }
    try {
      const res = await fetch(`${url}/server/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Directus not reachable at ${url}. Run: yarn cms:up`);
}

export async function login(
  url: string,
  email: string,
  password: string,
): Promise<string> {
  const res = await fetch(`${url}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`login failed: ${res.status} ${await res.text()}`);
  }
  const body = (await res.json()) as { data: { access_token: string } };
  return body.data.access_token;
}

export async function api(
  pathname: string,
  opts: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {},
): Promise<Response> {
  const env = loadCmsEnv();
  const headers: Record<string, string> = {};
  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
  }
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  return fetch(`${env.url}${pathname}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}
