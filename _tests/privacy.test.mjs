import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/privacy.js', import.meta.url), 'utf8');
function browser({ saved = null, storageFails = false } = {}) {
  const appended = [], events = {}, cookies = [], callbacks = [], elements = {};
  for (const name of ['analytics-toggle', 'analytics-state', 'privacy-settings', 'privacy-status']) {
    elements[name] = { textContent: '', attributes: {}, events: {}, setAttribute(k, v) { this.attributes[k] = v; }, addEventListener(k, v) { this.events[k] = v; } };
  }
  let consentStatus = 0;
  const statuses = { CONSENT_MODE_PURPOSE_STATUS_UNKNOWN: 0, CONSENT_MODE_PURPOSE_STATUS_GRANTED: 1, CONSENT_MODE_PURPOSE_STATUS_DENIED: 2, CONSENT_MODE_PURPOSE_STATUS_NOT_APPLICABLE: 3, CONSENT_MODE_PURPOSE_STATUS_NOT_CONFIGURED: 4 };
  const fc = { callbackQueue: callbacks, ConsentModePurposeStatusEnum: statuses, getGoogleConsentModeValues: () => ({ analyticsStoragePurposeConsentStatus: consentStatus }) };
  const context = {
    document: {
      currentScript: { getAttribute: () => 'G-TEST123' },
      head: { appendChild: script => appended.push(script) },
      createElement: () => ({}),
      querySelector: selector => elements[selector.slice(6, -1)],
      addEventListener: (name, fn) => { events[name] = fn; },
      get cookie() { return '_ga=old; _ga_TEST123=old; unrelated=keep'; },
      set cookie(value) { cookies.push(value); }
    },
    localStorage: {
      getItem() { if (storageFails) throw Error('blocked'); return JSON.stringify(saved); },
      setItem(_key, value) { if (storageFails) throw Error('blocked'); saved = JSON.parse(value); }
    },
    googlefc: fc,
    setTimeout: fn => fn(),
    console
  };
  context.window = context;
  vm.runInNewContext(source, context);
  events.DOMContentLoaded();
  return {
    context, appended, cookies, elements,
    click: name => elements[name].events.click(),
    consent(status) { consentStatus = status; callbacks.find(x => x.CONSENT_MODE_DATA_READY).CONSENT_MODE_DATA_READY(); },
    getSaved: () => saved
  };
}

test('fresh page never loads analytics even after CMP consent without explicit opt-in', () => {
  const b = browser();
  b.consent(1);
  assert.equal(b.appended.length, 0);
  assert.equal(b.context['ga-disable-G-TEST123'], true);
  assert.equal(b.elements['analytics-state'].textContent, 'Off');
});

test('opt-in waits for valid CMP decision and loads one GA4 tag', () => {
  const b = browser();
  b.click('analytics-toggle');
  for (const status of [0, 2, 4]) { b.consent(status); assert.equal(b.appended.length, 0); }
  b.consent(1); b.consent(1);
  assert.equal(b.appended.length, 1);
  assert.match(b.appended[0].src, /gtag\/js\?id=G-TEST123$/);
  assert.equal(b.context['ga-disable-G-TEST123'], false);
  assert.equal(b.getSaved().enabled, true);
});

test('analytics can be opted into outside CMP regions, and disabled immediately', () => {
  const b = browser(); b.consent(3); b.click('analytics-toggle');
  assert.equal(b.appended.length, 1);
  b.click('analytics-toggle');
  assert.equal(b.context['ga-disable-G-TEST123'], true);
  assert.equal(b.getSaved().enabled, false);
  assert.ok(b.cookies.some(x => x.startsWith('_ga=')));
  assert.ok(b.cookies.every(x => !x.startsWith('unrelated=')));
});

test('CMP withdrawal stops an opted-in tag and reopening settings fails honestly if blocked', () => {
  const b = browser({ saved: { enabled: true, savedAt: Date.now() } });
  b.consent(1); assert.equal(b.appended.length, 1);
  b.consent(2); assert.equal(b.context['ga-disable-G-TEST123'], true);
  b.click('privacy-settings');
  assert.match(b.elements['privacy-status'].textContent, /unavailable/);
  b.context.googlefc.showRevocationMessage = () => {};
  b.consent(1); b.click('privacy-settings');
  assert.equal(b.context['ga-disable-G-TEST123'], true);
  assert.equal(typeof b.context.googlefc.callbackQueue.at(-1), 'function');
});

test('expired or blocked storage does not silently opt visitors in', () => {
  for (const options of [{ saved: { enabled: true, savedAt: 0 } }, { storageFails: true }]) {
    const b = browser(options); b.consent(1); assert.equal(b.appended.length, 0);
    b.click('analytics-toggle'); assert.equal(b.appended.length, 1);
  }
});
