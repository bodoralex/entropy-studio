/* Read legacy artwork and portable multi-workspace projects. Each setItem is atomic. */
(() => {
  'use strict';
  const currentKey = 'entropy.studio.project.v1';
  const previousKey = currentKey + '.previous';
  const forkPrefix = currentKey + '.fork.';

  const maxBytes = 4 * 1024 * 1024;

  function fitsUtf8(text, limit) {
    // At most three UTF-8 bytes per UTF-16 code unit. Only measure borderline inputs.
    return text.length <= limit / 3 || (text.length <= limit && new Blob([text]).size <= limit);
  }

  async function readFile(file) {
    if (file.size > maxBytes) throw Error('Projects must be 4 MiB or smaller.');
    return parse(await file.text());
  }

  function parse(text) {
    if (typeof text !== 'string' || !fitsUtf8(text, maxBytes)) throw Error('Projects must be 4 MiB or smaller.');
    const raw = JSON.parse(text);
    if (raw?.kind === undefined) {
      // Preserve the smaller legacy document limit without decoding the JSON twice.
      if (!fitsUtf8(text, 1048576)) throw Error('Legacy projects must be 1 MiB or smaller.');
      return {project: StudioModel.validate(raw), workspaces: null};
    }
    if (raw.kind !== 'entropy-studio' || raw.version !== 2) throw Error('Unknown studio project version.');
    const project = StudioModel.validate(raw.artwork);
    const graph = StudioGraph.validate(raw.graph);
    const animation = StudioAnimation.validate(raw.animation);
    return {project, workspaces: {graph, animation}};
  }

  function serialize(project, workspaces) {
    if (!workspaces) return StudioModel.serialize(project);
    const text = JSON.stringify({kind:'entropy-studio', version:2, artwork:StudioModel.validate(project),
      graph:StudioGraph.validate(workspaces.graph), animation:StudioAnimation.validate(workspaces.animation)});
    if (!fitsUtf8(text, maxBytes)) throw Error('Projects must be 4 MiB or smaller.');
    return text;
  }

  globalThis.StudioProjectFile = Object.freeze({parse, serialize, readFile, maxBytes});

  function read(storage, current = storage.getItem(currentKey)) {
    for (const key of [currentKey, previousKey]) {
      const raw = key === currentKey ? current : storage.getItem(key);
      if (raw === null) continue;
      try {
        return {...parse(raw), recovered: key === previousKey};
      } catch {
        // A damaged primary may still have a valid previous snapshot.
      }
    }
    if (current !== null || storage.getItem(previousKey) !== null)
      throw Error('Could not read the local project saves.');
    return null;
  }

  function write(storage, project, workspaces) {
    const next = serialize(project, workspaces);
    if (!writeShared(storage, next, storage.getItem(currentKey)))
      throw Error('Cannot replace an unsupported local project.');
  }

  // A complete document may belong to a newer build or contain a world this
  // build cannot migrate. Only a torn JSON write is safe to repair in place.
  function snapshotStatus(raw) {
    if (raw === null) return 'empty';
    try { parse(raw); return 'valid'; }
    catch (error) { return error.name === 'SyntaxError' ? 'torn' : 'unsupported'; }
  }

  function writeShared(storage, next, current) {
    if (next === current) return true;
    const status = snapshotStatus(current);
    if (status === 'unsupported') return false;
    if (status === 'valid') {
      if (snapshotStatus(storage.getItem(previousKey)) === 'unsupported') return false;
      storage.setItem(previousKey, current);
    }
    storage.setItem(currentKey, next);
    return true;
  }

  function forkKeys(storage) {
    const keys = [];
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key?.startsWith(forkPrefix)) keys.push(key);
    }
    return keys.sort().reverse();
  }

  function readFork(storage, key) {
    if (!key?.startsWith(forkPrefix)) return null;
    const raw = storage.getItem(key);
    try { return raw === null ? null : {key, raw, ...parse(raw)}; }
    catch { return null; }
  }

  function createSession(locks, makeId) {
    let expected, fork = null;
    function open(storage, preferredKey) {
      expected = storage.getItem(currentKey);
      fork = readFork(storage, preferredKey);
      if (!fork && !locks) {
        for (const key of forkKeys(storage)) {
          fork = readFork(storage, key);
          if (fork) break;
        }
      }
      return fork ?? read(storage, expected);
    }

    async function save(storage, project, workspaces) {
      const next = serialize(project, workspaces);
      function saveFork(canReuse) {
        // Without a lock, only this document may update the key it created.
        const key = canReuse && storage.getItem(fork.key) === fork.raw
          ? fork.key : forkPrefix + makeId();
        storage.setItem(key, next);
        fork = {key, raw: next, owned: true};
        return key;
      }
      if (!locks) return saveFork(fork?.owned);
      let entered = false;
      try {
        return await locks.request(currentKey, () => {
          entered = true;
          if (fork) return saveFork(true);
          const current = storage.getItem(currentKey);
          if (current !== expected && current !== next) return saveFork(false);
          if (!writeShared(storage, next, current)) return saveFork(false);
          expected = next;
          return null;
        });
      } catch (error) {
        if (entered || error.name !== 'SecurityError') throw error;
        locks = null;
        return saveFork(fork?.owned);
      }
    }
    return {open, save};
  }

  globalThis.StudioAutosave = Object.freeze({read, write, createSession, forkKeys, readFork});
})();
