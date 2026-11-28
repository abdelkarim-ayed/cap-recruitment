#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const composeFile = join(here, 'compose.yaml');
const runtimeDir = join(repoRoot, 'runtime');
const envFile = join(runtimeDir, '.env');
const envTemplate = join(here, 'runtime.env.example');
const project = 'recruitment-app';

function usage() {
  console.log(`Portable recruitment demo (Docker Compose / Podman Compose)

Usage: node docker/docker-app.mjs [--engine docker|podman] <command> [args]

Commands:
  up        Create runtime/.env if absent, then start the whole stack
  down      Stop and remove containers; keeps volumes and runtime/ data
  stop      Stop containers without removing them
  start     Start stopped containers
  restart   Restart containers
  status    Show container status
  logs      Show the last 100 log lines
  seed      Run demo:setup seed once (migrations + reserved fixtures)
  reset     Run demo:setup reset once (explicit disposable-data recreation)
  key       Run the RAM-only Jev key CLI in the API container: set|status|clear

Default engine: docker everywhere. Override with --engine or DOCKER_APP_ENGINE
(for example --engine podman on the local LXC box). All paths are relative to
the repository root.`);
}

function ensureRuntime() {
  mkdirSync(runtimeDir, { recursive: true });
  if (!existsSync(envFile)) {
    copyFileSync(envTemplate, envFile);
    console.log(`Created ${envFile}. Set BETTER_AUTH_SECRET before using the app.`);
  } else {
    const current = readFileSync(envFile, 'utf8');
    if (current.includes('replace-with')) {
      writeFileSync(envFile, current.replace('replace-with-a-long-random-value', randomBytes(32).toString('base64url')));
      console.log('Generated a new BETTER_AUTH_SECRET in runtime/.env.');
    }
  }
}

function preflight(engine) {
  if (engine !== 'docker') return true;
  const check = spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' });
  if (check.status === 0) return true;
  console.error('docker compose is not available. Install the Compose plugin (Docker Desktop includes it), or use --engine podman. See docker/README.md.');
  return false;
}

function runCompose(engine, args) {
  const env = { ...process.env };
  if (engine === 'podman' && !env.PODMAN_COMPOSE_PROVIDER) {
    const localProvider = join(homedir(), '.local', 'bin', 'podman-compose');
    if (existsSync(localProvider)) env.PODMAN_COMPOSE_PROVIDER = localProvider;
  }
  const result = spawnSync(
    engine,
    ['compose', '-p', project, '-f', composeFile, ...args],
    { cwd: repoRoot, stdio: 'inherit', env },
  );
  if (result.error) {
    console.error(result.error.message);
    process.exitCode = 1;
  } else if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  }
}

function main() {
  const argv = process.argv.slice(2);
  let engine = process.env.DOCKER_APP_ENGINE || 'docker';
  if (argv[0] === '--engine') {
    if (!argv[1]) { usage(); process.exitCode = 1; return; }
    engine = argv[1];
    argv.splice(0, 2);
  }
  const [command, ...rest] = argv;
  if (command !== 'help' && command !== undefined && !preflight(engine)) return;

  switch (command) {
    case 'up':
      ensureRuntime();
      runCompose(engine, ['up', '-d']);
      break;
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
      runCompose(engine, ['run', '--rm', 'api', 'node', 'apps/api/dist/demo/setup.js', 'seed']);
      break;
    case 'reset':
      ensureRuntime();
      runCompose(engine, ['run', '--rm', 'api', 'node', 'apps/api/dist/demo/setup.js', 'reset']);
      break;
    case 'key':
      runCompose(engine, ['exec', 'api', 'node', 'apps/api/dist/integrations/jev/jev-key-cli.js', rest[0] || 'set']);
      break;
    case 'help':
    case undefined:
      usage();
      break;
    default:
      console.error(`Unknown command: ${command}`);
      usage();
      process.exitCode = 1;
  }
}

main();
