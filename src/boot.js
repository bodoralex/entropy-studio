/** @param {GeneratorEntry[]} entries */
function checkGeneratorRegistry(entries) {
  const ids = new Set();
  for (const entry of entries) {
    const id = entry?.id;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id)) {
      throw new Error('Invalid generator ID.');
    }
    if (ids.has(id)) throw new Error('Duplicate generator ID: '+id);
    ids.add(id);
    if (typeof entry.render !== 'function') throw new Error('Missing renderer: '+id);
    if (![entry.name,entry.category,entry.description].every(s=>typeof s==='string' && s.trim())) {
      throw new Error('Missing generator metadata: '+id);
    }
    if (!Array.isArray(entry.params)) throw new Error('Missing parameter list: '+id);
    const keys = new Set(['generator','palette','seed','constructor','prototype']);
    for (const p of entry.params) {
      if (typeof p?.key !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(p.key) || keys.has(p.key)) {
        throw new Error('Invalid or duplicate parameter key: '+id+'/'+p?.key);
      }
      keys.add(p.key);
      const path = id+'/'+p.key;
      if (![p.label,p.help].every(s=>typeof s==='string' && s.trim())) {
        throw new Error('Missing parameter label or help: '+path);
      }
      if (![p.min,p.max,p.step,p.value].every(Number.isFinite)
        || p.min >= p.max || p.step <= 0 || p.step > p.max-p.min || p.value < p.min || p.value > p.max) {
        throw new Error('Invalid parameter range, step or default: '+path);
      }
      if (p.legacyValue !== undefined &&
          (!Number.isFinite(p.legacyValue) || p.legacyValue < p.min || p.legacyValue > p.max)) {
        throw new Error('Invalid legacy value: '+path);
      }
    }
  }
}

globalThis.EntropyGenerators = [];
/** @param {GeneratorEntry[]} entries */
globalThis.registerEntropyGenerators = function(entries) {
  // Validate a module against earlier modules before changing the shared list.
  const registry = globalThis.EntropyGenerators;
  checkGeneratorRegistry([...registry,...entries]);
  registry.push(...entries);
};
