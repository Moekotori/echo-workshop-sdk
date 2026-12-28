import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

export const developmentConfigName = 'echo.workshop.development.json';
export const developmentReadyName = '.echo-workshop-development-ready.json';

const childPath = (root, value) => {
  if (typeof value !== 'string' || !value || isAbsolute(value) || value.includes('\\')
    || value.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('workshop_development_path_invalid');
  return resolve(root, value);
};

/** Commands execute only in the author's terminal, never in ECHO. */
export const startDevelopmentBuild = async (input, { onBuild = () => {}, onError = console.error } = {}) => {
  const root = await realpath(input);
  const config = JSON.parse(await readFile(join(root, developmentConfigName), 'utf8'));
  if (config.schemaVersion !== 1 || !Array.isArray(config.build) || !config.build.length
    || config.build.some(value => typeof value !== 'string' || !value)
    || !Array.isArray(config.watch) || !config.watch.length || config.watch.length > 16) throw new Error('workshop_development_config_invalid');
  const content = childPath(root, config.contentDirectory);
  const outputRoot = join(root, '.echo-development');
  await mkdir(outputRoot, { recursive: true });
  let previous = null;
  try {
    const ready = JSON.parse(await readFile(join(root, developmentReadyName), 'utf8'));
    if (/^\.echo-development\/revision-[\w-]+\/content$/u.test(ready.contentDirectory)) previous = dirname(resolve(root, ready.contentDirectory));
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  for (const name of await readdir(outputRoot)) {
    const path = join(outputRoot, name);
    if (/^revision-[A-Za-z0-9]{6}$/u.test(name) && path !== previous) await rm(path, { recursive: true, force: true });
  }
  const inputs = new Map();
  for (const value of config.watch) {
    const path = childPath(root, value), status = await lstat(path);
    const owned = relative(root, await realpath(path));
    if (status.isSymbolicLink() || owned.startsWith('..') || isAbsolute(owned)) throw new Error('workshop_development_path_invalid');
    if (path === content || path.startsWith(content + '/') || path === outputRoot || path.startsWith(outputRoot + '/')) throw new Error('workshop_development_output_watched');
    if (status.isDirectory()) inputs.set(path, null);
    else if (status.isFile() && inputs.get(dirname(path)) !== null) {
      const names = inputs.get(dirname(path)) ?? new Set(); names.add(path); inputs.set(dirname(path), names);
    } else if (!status.isFile()) throw new Error('workshop_development_path_invalid');
  }
  let closed = false, timer = null, child = null, running = null, pending = false;
  const snapshots = previous ? [previous] : [], watchers = [];
  const build = async () => {
    await new Promise((done, reject) => {
      child = spawn(config.build[0] === 'node' ? process.execPath : config.build[0], config.build.slice(1), {
        cwd: root, stdio: 'inherit', shell: false,
      });
      child.once('error', reject);
      child.once('exit', (code, signal) => { child = null; code === 0 ? done() : reject(new Error(`workshop_development_build_failed (${signal ?? code})`)); });
    });
    if (closed) return;
    await mkdir(outputRoot, { recursive: true });
    const snapshot = await mkdtemp(join(outputRoot, 'revision-'));
    try {
      await cp(content, join(snapshot, 'content'), { recursive: true, verbatimSymlinks: true });
      await lstat(join(snapshot, 'content', 'echo.workshop.json'));
      if (closed) { await rm(snapshot, { recursive: true, force: true }); return; }
      const marker = { schemaVersion: 1, contentDirectory: relative(root, join(snapshot, 'content')).split('\\').join('/') };
      const temporary = join(outputRoot, 'ready.tmp');
      await writeFile(temporary, JSON.stringify(marker) + '\n');
      await rename(temporary, join(root, developmentReadyName));
      snapshots.push(snapshot);
      while (snapshots.length > 2) await rm(snapshots.shift(), { recursive: true, force: true });
      onBuild(marker);
    } catch (error) { await rm(snapshot, { recursive: true, force: true }); throw error; }
  };
  const run = () => {
    if (closed) return;
    if (running) { pending = true; return; }
    running = (async () => {
      do { pending = false; try { await build(); } catch (error) { if (!closed) onError(error); } } while (pending && !closed);
    })().finally(() => { running = null; });
  };
  const close = async () => {
    closed = true; if (timer) clearTimeout(timer);
    watchers.forEach(watcher => watcher.close());
    child?.kill('SIGTERM'); await running;
  };
  try {
    for (const [directory, names] of inputs) {
      const watcher = watch(directory, { recursive: names === null }, (_event, name) => {
        if (names && !names.has(join(directory, name?.toString() ?? ''))) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => { timer = null; run(); }, 300);
      });
      watchers.push(watcher);
      watcher.on('error', error => { onError(error); void close(); });
    }
    run();
    return { close, ready: running };
  } catch (error) { await close(); throw error; }
};
