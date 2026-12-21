'use strict';

const { app, BrowserWindow, session, shell } = require('electron');
const { spawn, spawnSync } = require('node:child_process');
const { createServer } = require('node:http');
const { randomBytes } = require('node:crypto');
const { existsSync, mkdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { buildArgs } = require('./security.cjs');

const MAX_BODY_BYTES = 16_384;
const MAX_OUTPUT_BYTES = 5 * 1024 * 1024;
let localServer;
let mutationRunning = false;

function commandExists(command) {
  const probe = process.platform === 'win32' ? ['where.exe', [command]] : ['which', [command]];
  return spawnSync(probe[0], probe[1], { stdio: 'ignore', windowsHide: true }).status === 0;
}

function resolveAdb() {
  const executable = process.platform === 'win32' ? 'adb.exe' : 'adb';
  const home = os.homedir();
  const candidates = [
    !app.isPackaged && process.env.ADB_PATH,
    process.env.ANDROID_HOME && path.join(process.env.ANDROID_HOME, 'platform-tools', executable),
    process.env.ANDROID_SDK_ROOT && path.join(process.env.ANDROID_SDK_ROOT, 'platform-tools', executable),
    process.platform === 'darwin' && path.join(home, 'Library', 'Android', 'sdk', 'platform-tools', executable),
    process.platform === 'darwin' && '/opt/homebrew/bin/adb',
    process.platform === 'darwin' && '/usr/local/bin/adb',
    process.platform === 'linux' && path.join(home, 'Android', 'Sdk', 'platform-tools', executable),
    process.platform === 'linux' && '/usr/bin/adb',
    process.platform === 'linux' && '/usr/local/bin/adb',
    process.platform === 'win32' && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk', 'platform-tools', executable),
    process.platform === 'win32' && process.env.USERPROFILE && path.join(process.env.USERPROFILE, 'AppData', 'Local', 'Android', 'Sdk', 'platform-tools', executable),
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate)) || (commandExists('adb') ? 'adb' : null);
}

function cliPath() {
  return path.join(app.getAppPath(), 'dist', 'cli', 'index.js');
}

function runCli(args) {
  return new Promise((resolve) => {
    const adbPath = resolveAdb();
    if (!adbPath) {
      resolve({ ok: false, output: 'ADB no está instalado. Descarga Android SDK Platform-Tools desde https://developer.android.com/tools/releases/platform-tools y vuelve a abrir DroidRevive.' });
      return;
    }
    const dataDir = path.join(app.getPath('userData'), 'data');
    mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    const child = spawn(process.execPath, [cliPath(), ...args], {
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: '1',
        NO_COLOR: '1',
        ADB_PATH: adbPath,
        DROIDREVIVE_DATA_DIR: dataDir,
      },
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const append = (current, chunk) => (current + chunk.toString('utf8')).slice(-MAX_OUTPUT_BYTES);
    child.stdout.on('data', (chunk) => { stdout = append(stdout, chunk); });
    child.stderr.on('data', (chunk) => { stderr = append(stderr, chunk); });
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      if (!settled) {
        settled = true;
        resolve({ ok: false, output: 'La operación superó el tiempo máximo y fue detenida.' });
      }
    }, 300_000);
    child.on('error', (error) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({ ok: false, output: `No se pudo iniciar DroidRevive: ${error.message}` });
      }
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      const output = [stdout.trim(), stderr.trim()].filter(Boolean).join('\n');
      resolve({ ok: code === 0, output: output || `DroidRevive terminó con código ${code ?? 'desconocido'}.` });
    });
  });
}

function jsonResponse(response, status, value) {
  const body = Buffer.from(JSON.stringify(value), 'utf8');
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(body);
}

async function startServer() {
  const token = randomBytes(32).toString('base64url');
  const nonce = randomBytes(18).toString('base64url');
  const templatePath = path.join(__dirname, 'renderer', 'index.html');
  const template = readFileSync(templatePath, 'utf8');
  const page = template.replaceAll('__DROIDREVIVE_TOKEN__', token).replaceAll('__DROIDREVIVE_NONCE__', nonce);
  localServer = createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/') {
      const body = Buffer.from(page, 'utf8');
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
        'Content-Security-Policy': `default-src 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
        'X-Frame-Options': 'DENY',
        'X-Content-Type-Options': 'nosniff',
      });
      response.end(body);
      return;
    }
    if (request.method === 'GET' && request.url === '/favicon.ico') {
      response.writeHead(204);
      response.end();
      return;
    }
    if (request.method !== 'POST' || request.url !== '/api/run' || request.headers['x-droidrevive-token'] !== token) {
      jsonResponse(response, 403, { ok: false, error: 'Solicitud no autorizada' });
      return;
    }
    const declaredLength = Number(request.headers['content-length'] ?? 0);
    if (!Number.isInteger(declaredLength) || declaredLength < 1 || declaredLength > MAX_BODY_BYTES) {
      jsonResponse(response, 400, { ok: false, error: 'Solicitud inválida' });
      request.destroy();
      return;
    }
    const chunks = [];
    let received = 0;
    request.on('data', (chunk) => {
      received += chunk.length;
      if (received > MAX_BODY_BYTES) request.destroy();
      else chunks.push(chunk);
    });
    request.on('end', async () => {
      let locked = false;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const action = String(body.action ?? '');
        const args = buildArgs(action, body.payload ?? {});
        if (action === 'improve_apply' || action === 'rollback') {
          if (mutationRunning) {
            jsonResponse(response, 409, { ok: false, error: 'Ya hay una modificación en curso' });
            return;
          }
          mutationRunning = true;
          locked = true;
        }
        const result = await runCli(args);
        jsonResponse(response, result.ok ? 200 : 400, result);
      } catch (error) {
        jsonResponse(response, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
      } finally {
        if (locked) mutationRunning = false;
      }
    });
  });
  await new Promise((resolve, reject) => {
    localServer.once('error', reject);
    localServer.listen(0, '127.0.0.1', resolve);
  });
  const address = localServer.address();
  if (!address || typeof address === 'string') throw new Error('No fue posible iniciar la interfaz local');
  return `http://127.0.0.1:${address.port}/`;
}

async function createWindow() {
  const url = await startServer();
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  const window = new BrowserWindow({
    width: 940,
    height: 820,
    minWidth: 720,
    minHeight: 620,
    backgroundColor: '#090d16',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
    },
  });
  window.webContents.setWindowOpenHandler(({ url: target }) => {
    if (target === 'https://developer.android.com/tools/releases/platform-tools') void shell.openExternal(target);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, target) => {
    if (target !== url) event.preventDefault();
  });
  await window.loadURL(url);
  window.once('ready-to-show', () => window.show());
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.whenReady().then(createWindow).catch((error) => {
    console.error(error);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => localServer?.close());
}
