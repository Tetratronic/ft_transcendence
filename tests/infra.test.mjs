import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { parse as parseYaml } from 'yaml';

const root = resolve(import.meta.dirname, '..');

const readRootFile = (relativePath) => readFile(resolve(root, relativePath), 'utf8');

test('compose.yaml defines core services with healthchecks and loopback-only postgres', async () => {
  const compose = parseYaml(await readRootFile('compose.yaml'));

  for (const service of ['postgres', 'api', 'web', 'proxy', 'mailpit']) {
    assert.ok(compose.services?.[service], `Missing service "${service}" in compose.yaml`);
  }

  for (const service of ['postgres', 'api', 'web']) {
    assert.ok(compose.services[service].healthcheck, `Missing healthcheck on "${service}"`);
  }

  const pgPorts = compose.services.postgres.ports ?? [];
  assert.ok(
    pgPorts.every((port) => typeof port === 'string' && port.startsWith('127.0.0.1:')),
    'PostgreSQL port must be bound to loopback (127.0.0.1) only',
  );

  assert.deepEqual(compose.services.mailpit.profiles, ['dev']);
});

test('compose.monitoring.yaml configures Prometheus and secured Grafana', async () => {
  const monitoring = parseYaml(await readRootFile('compose.monitoring.yaml'));

  assert.ok(monitoring.services?.prometheus, 'Missing prometheus service');
  assert.ok(monitoring.services?.grafana, 'Missing grafana service');

  const grafanaEnv = monitoring.services.grafana.environment ?? {};
  assert.equal(grafanaEnv.GF_USERS_ALLOW_SIGN_UP, 'false');
  assert.match(String(grafanaEnv.GF_SECURITY_ADMIN_PASSWORD ?? ''), /GRAFANA_ADMIN_PASSWORD/);
});

test('nginx proxy enforces HTTPS and keeps /api/metrics private', async () => {
  const nginx = await readRootFile('infra/nginx/templates/default.conf.template');

  assert.match(nginx, /return 301 https:\/\//);
  assert.match(nginx, /listen 443 ssl;/);
  assert.match(nginx, /ssl_protocols\s+TLSv1\.2 TLSv1\.3;/);
  assert.match(nginx, /location \/socket\.io\//);
  assert.match(nginx, /location \/api\//);
  assert.match(nginx, /location \^~ \/api\/metrics\s*\{\s*return 404;\s*\}/);
});

test('.env.example documents required secrets and .gitignore excludes .env', async () => {
  const [envExample, gitignore] = await Promise.all([
    readRootFile('.env.example'),
    readRootFile('.gitignore'),
  ]);

  const requiredVars = [
    'POSTGRES_PASSWORD',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'TWO_FACTOR_ENCRYPTION_KEY',
    'GITHUB_CLIENT_ID',
    'GITHUB_CLIENT_SECRET',
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_FROM',
    'GRAFANA_ADMIN_PASSWORD',
  ];

  for (const name of requiredVars) {
    assert.match(envExample, new RegExp(`^${name}=`, 'm'), `Missing ${name} in .env.example`);
  }

  const ignoredLines = gitignore.split(/\r?\n/).map((line) => line.trim());
  assert.ok(ignoredLines.includes('.env'), '.gitignore must ignore .env');
  assert.ok(!ignoredLines.includes('pnpm-lock.yaml'), '.gitignore must not ignore pnpm-lock.yaml');
});

test('Dockerfiles exist and copy workspace pnpm-lock.yaml', async () => {
  const [apiDockerfile, webDockerfile] = await Promise.all([
    readRootFile('apps/api/Dockerfile'),
    readRootFile('apps/web/Dockerfile'),
  ]);

  assert.match(apiDockerfile, /COPY package\.json pnpm-lock\.yaml pnpm-workspace\.yaml/);
  assert.match(webDockerfile, /COPY package\.json pnpm-lock\.yaml pnpm-workspace\.yaml/);
});
