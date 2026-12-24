#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { homedir, platform } from 'node:os';
import { emitKeypressEvents } from 'node:readline';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const composeFile = join(here, 'compose.yaml');
const liveComposeFile = join(here, 'compose.live.yaml');
const gmailComposeFile = join(here, 'compose.gmail.yaml');
const runtimeDir = join(repoRoot, 'runtime');
const envFile = join(runtimeDir, '.env');
const engineFile = join(runtimeDir, 'engine');
const envTemplate = join(here, 'runtime.env.example');
const project = 'recruitment-app';

function usage() {
  console.log(`Portable recruitment demo (Docker Compose / Podman Compose)

Usage: node docker/docker-app.mjs [--engine docker|podman|auto] <command> [options]

Commands:
  demo          Start everything: prepare env, migrate, seed only an empty database
  demo --live   Same, with the real Jev runner enabled (load key yourself)
  demo --gmail  Use Gmail SMTP via hidden prompt or SMTP_USER/SMTP_PASSWORD env
  demo --seed   Also attempt the reserved dataset seed on an existing database
  demo --reset  Recreate only the reserved dataset (explicit; refuses live history)
  up            Start the stack and migrations; never seeds
  down          Stop and remove containers; keeps volumes and runtime/ data
  stop|start|restart  Control containers without removing them
  status        Show container status
  logs          Show the last 100 log lines
  doctor        Read-only config, health and key status
  seed          Run demo:setup seed once (migrations + reserved fixtures)
  reset         Run demo:setup reset once (explicit disposable-data recreation)
  key           RAM-only Jev key CLI: set|status|clear
  help          Print usage

Engine: auto (default) prefers Podman on Linux and Docker on Windows, remembers
the choice in runtime/engine, and can be forced with --engine or DOCKER_APP_ENGINE.`);
}

function templateEntries() {
  return readFileSync(envTemplate, 'utf8').split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map(line => {
      const index = line.indexOf('=');
      return index > 0 ? [line.slice(0, index).trim(), line.slice(index + 1)] : null;
    })
    .filter(Boolean);
}

function ensureRuntime() {
  mkdirSync(runtimeDir, { recursive: true });
  if (!existsSync(envFile)) {
    copyFileSync(envTemplate, envFile);
    console.log(`Created ${envFile}.`);
  }
  let current = readFileSync(envFile, 'utf8');
  if (current.includes('replace-with-a-long-random-value')) {
    current = current.replace('replace-with-a-long-random-value', randomBytes(32).toString('base64url'));
    writeFileSync(envFile, current);
    console.log('Generated a new BETTER_AUTH_SECRET in runtime/.env.');
  }
  const present = new Set(current.split(/\r?\n/).map(line => line.split('=')[0]?.trim()).filter(Boolean));
  const missing = templateEntries().filter(([key]) => !present.has(key));
  if (missing.length) {
    const addition = `${current.endsWith('\n') || !current ? '' : '\n'}${missing.map(([key, value]) => `${key}=${value}`).join('\n')}\n`;
    writeFileSync(envFile, current + addition);
    console.log(`Added ${missing.length} default setting(s) to runtime/.env without changing existing values.`);
  }
}

function hasCompose(engine) {
  if (engine === 'docker' && spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' }).status === 0) return true;
  if (engine === 'podman') {
    const env = { ...process.env };
    if (!env.PODMAN_COMPOSE_PROVIDER) {
      const localProvider = join(homedir(), '.local', 'bin', 'podman-compose');
      if (existsSync(localProvider)) env.PODMAN_COMPOSE_PROVIDER = localProvider;
    }
    return spawnSync('podman', ['compose', 'version'], { stdio: 'ignore', env }).status === 0;
  }
  return false;
}

function chooseEngine(requested) {
  if (requested && requested !== 'auto') {
    if (!hasCompose(requested)) {
      console.error(`${requested} compose is not available. See docker/README.md.`);
      process.exitCode = 1;
      return null;
    }
    return requested;
  }
  if (existsSync(engineFile)) {
    const saved = readFileSync(engineFile, 'utf8').trim();
    if ((saved === 'docker' || saved === 'podman') && hasCompose(saved)) return saved;
  }
  const order = platform() === 'win32' ? ['docker', 'podman'] : ['podman', 'docker'];
  const engine = order.find(hasCompose);
  if (!engine) {
    console.error('Neither Podman Compose nor Docker Compose is available. See docker/README.md.');
    process.exitCode = 1;
    return null;
  }
  mkdirSync(runtimeDir, { recursive: true });
  writeFileSync(engineFile, `${engine}\n`);
  return engine;
}

async function hiddenInput(label) {
  if (!process.stdin.isTTY) throw new Error(`No interactive terminal; set ${label} in the shell environment before running demo --gmail.`);
  const input = process.stdin, wasRaw = input.isRaw;
  emitKeypressEvents(input);
  input.setRawMode(true);
  input.resume();
  process.stderr.write(`${label} (hidden): `);
  try {
    return await new Promise((resolve, reject) => {
      let value = '';
      const cancel = () => finish(new Error('Cancelled.'));
      const finish = (error) => {
        input.removeListener('keypress', press);
        process.removeListener('SIGINT', cancel);
        const result = value;
        value = '';
        input.setRawMode(wasRaw ?? false);
        input.pause();
        process.stderr.write('\n');
        error ? reject(error) : resolve(result);
      };
      const press = (text, key) => {
        if (key?.ctrl && (key.name === 'c' || key.name === 'd')) return cancel();
        if (key?.name === 'return' || key?.name === 'enter') return finish();
        if (key?.name === 'backspace') { value = value.slice(0, -1); return; }
        if (!key?.ctrl && !key?.meta && text) value += text;
      };
      input.on('keypress', press);
      process.once('SIGINT', cancel);
    });
  } catch (error) {
    input.setRawMode(wasRaw ?? false);
    input.pause();
    process.stderr.write('\n');
    throw error;
  }
}

async function gmailEnv() {
  const user = process.env.SMTP_USER || await hiddenInput('SMTP_USER');
  const password = process.env.SMTP_PASSWORD || await hiddenInput('SMTP_PASSWORD');
  if (!user.trim() || !password.trim()) throw new Error('SMTP_USER and SMTP_PASSWORD must be non-empty.');
  const from = process.env.MAIL_FROM || `Cap Recruitment <${user.trim()}>`;
  return { SMTP_USER: user.trim(), SMTP_PASSWORD: password.trim(), MAIL_FROM: from };
}

function composeArgs(engine, args, options = {}) {
  const env = { ...process.env, ...options.envExtra };
  if (engine === 'podman' && !env.PODMAN_COMPOSE_PROVIDER) {
    const localProvider = join(homedir(), '.local', 'bin', 'podman-compose');
    if (existsSync(localProvider)) env.PODMAN_COMPOSE_PROVIDER = localProvider;
  }
  const overlays = [...(options.live ? ['-f', liveComposeFile] : []), ...(options.gmail ? ['-f', gmailComposeFile] : [])];
  return { command: engine, args: ['compose', '-p', project, '-f', composeFile, ...overlays, ...args], env };
}

function runCompose(engine, args, options = {}) {
  const { command, args: compose, env } = composeArgs(engine, args, options);
  const result = spawnSync(command, compose, { cwd: repoRoot, stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit', env, encoding: 'utf8' });
  if (result.error) {
    console.error(result.error.message);
    process.exitCode = 1;
    return '';
  }
  if (options.capture && result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) process.exitCode = result.status ?? 1;
  return options.capture ? `${result.stdout ?? ''}\n${result.stderr ?? ''}` : '';
}

function originWarning() {
  const current = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
  const match = /^WEB_ORIGINS=(.*)$/m.exec(current);
  const value = match?.[1]?.trim() ?? 'http://*';
  if (value.includes('*')) console.log('Notice: WEB_ORIGINS accepts any matching HTTP origin for demo convenience. Restrict it in runtime/.env for a shared network.');
}

function keyReminder() {
  console.log('Load the Jev key yourself when ready: node docker/docker-app.mjs key set (or status|clear). No key is stored in env files or images; no provider call is made until it is loaded.');
}

function demoNotes(live) {
  console.log('UI: http://localhost:5173  ·  API: http://localhost:3000/api/health/ready  ·  Mailpit UI: http://localhost:58025');
  console.log('Seed accounts: alex.martin@example.test (recruiter), morgan.dubois@example.test (admin), taylor.nguyen@example.test (candidate); password DemoRecruitment!2026 (created only when absent).');
  originWarning();
  if (live) keyReminder();
}

async function main() {
  const argv = process.argv.slice(2);
  let requested = process.env.DOCKER_APP_ENGINE || 'auto';
  if (argv[0] === '--engine') {
    if (!argv[1]) { usage(); process.exitCode = 1; return; }
    requested = argv[1];
    argv.splice(0, 2);
  }
  const [command, ...rest] = argv;
  if (command === 'help' || command === undefined) { usage(); return; }
  const engine = chooseEngine(requested);
  if (!engine) return;

  switch (command) {
    case 'up':
      ensureRuntime();
      runCompose(engine, ['up', '-d']);
      originWarning();
      break;
    case 'demo': {
      const flags = new Set(rest);
      const unknown = [...flags].filter(flag => !['--live', '--gmail', '--seed', '--reset'].includes(flag));
      if (unknown.length) { console.error(`Unknown demo option: ${unknown.join(', ')}`); usage(); process.exitCode = 1; return; }
      ensureRuntime();
      if (flags.has('--reset')) {
        runCompose(engine, ['run', '--rm', '-T', 'api', 'node', 'apps/api/dist/demo/setup.js', 'reset']);
        demoNotes(flags.has('--live'));
        break;
      }
      const live = flags.has('--live');
      const gmail = flags.has('--gmail');
      let envExtra = {};
      if (gmail) {
        try { envExtra = await gmailEnv(); } catch (error) { console.error(error.message); process.exitCode = 1; return; }
      }
      runCompose(engine, ['up', '-d'], { live, gmail, envExtra });
      if (process.exitCode) break;
      const status = runCompose(engine, ['run', '--rm', '-T', 'api', 'node', 'apps/api/dist/demo/setup.js', 'status'], { capture: true });
      if (process.exitCode) break;
      let state;
      const marker = /^DEMO_DB_STATUS:(\{.*\})$/m.exec(status);
      try { state = JSON.parse(marker ? marker[1] : status.trim()); }
      catch { console.error('Could not read database status.'); process.exitCode = 1; break; }
      if (state.empty || flags.has('--seed')) {
        runCompose(engine, ['run', '--rm', '-T', 'api', 'node', 'apps/api/dist/demo/setup.js', 'seed']);
      } else {
        console.log('Existing data found; seeding skipped. Use `demo --seed` or `demo --reset` deliberately.');
      }
      if (!process.exitCode) demoNotes(live);
      break;
    }
    case 'doctor': {
      runCompose(engine, ['ps']);
      console.log('Readiness:');
      try {
        const response = await fetch('http://127.0.0.1:3000/api/health/ready');
        console.log(await response.text());
      } catch { console.log('API not reachable on localhost:3000.'); }
      runCompose(engine, ['exec', 'api', 'node', 'apps/api/dist/integrations/jev/jev-key-cli.js', 'status']);
      originWarning();
      break;
    }
    case 'down':
      runCompose(engine, ['down']);
      break;
    case 'stop':
    case 'start':
    case 'restart':
      runCompose(engine, [command]);
      break;
    case 'status':
      runCompose(engine, ['ps']);
      break;
    case 'logs':
      runCompose(engine, ['logs', '--tail', '100']);
      break;
    case 'seed':
      ensureRuntime();
      runCompose(engine, ['run', '--rm', '-T', 'api', 'node', 'apps/api/dist/demo/setup.js', 'seed']);
      break;
    case 'reset':
      ensureRuntime();
      runCompose(engine, ['run', '--rm', '-T', 'api', 'node', 'apps/api/dist/demo/setup.js', 'reset']);
      break;
    case 'key':
      runCompose(engine, ['exec', 'api', 'node', 'apps/api/dist/integrations/jev/jev-key-cli.js', rest[0] || 'set']);
      break;
    default:
      console.error(`Unknown command: ${command}`);
      usage();
      process.exitCode = 1;
  }
}

await main();
