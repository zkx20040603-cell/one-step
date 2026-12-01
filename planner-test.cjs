const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'script.js'), 'utf8');

function boot(search = '', saved = null) {
  const els = {}, timers = [];
  function node() {
    return {
      textContent: '', value: '', dataset: {}, attrs: {}, style: {}, children: [],
      classList: { add() {}, remove() {}, toggle() {} },
      querySelector() { return null; }, getBoundingClientRect() { return {}; },
      setAttribute(k, v) { this.attrs[k] = v; },
      removeAttribute(k) { delete this.attrs[k]; },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = items; },
      addEventListener(k, f) { this[k] = f; },
      focus() { this.focused = true; },
      showModal() { this.open = true; },
      close() { this.open = false; }
    };
  }
  const doc = {
    body: node(), getElementById: id => els[id] ??= node(), createElement: node,
    createElementNS: node, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {}
  };
  const ctx = vm.createContext({
    Date, Intl, URLSearchParams, location: { search }, document: doc,
    localStorage: { getItem: () => saved, setItem(k, v) { saved = v; } },
    matchMedia: () => ({ matches: true }), window: { addEventListener() {} },
    MutationObserver: class { observe() {} }, CustomEvent: class {},
    crypto: { randomUUID: () => 'test-id' },
    setTimeout: f => timers.push(f), setInterval() {}, clearTimeout() {}
  });
  const run = text => vm.runInContext(text, ctx);
  run(source);
  return { els, timers, run };
}
module.exports = boot;
