#!/usr/bin/env node
/* Use real MP3 decoding, real trusted taps and a controllable, silent output
 * device. Never needs a speaker or access to a player's profile. */
import assert from 'node:assert/strict';
import { launchChrome, sleep } from '../playtest/lib/cdp.mjs';
import { build, serve, siteOf } from './lib/pages.mjs';

const site = siteOf('https://example.github.io/audio');
process.env.VITE_GA_ID = 'off';
build(site, { reuse: !!process.env.SMOKE_NO_BUILD });
const server = await serve(site);
const browser = await launchChrome();

function instrument(mode) {
  window.WebSocket = class {};
  if (mode === 'muted') localStorage.setItem('pippop.quiet','1');
  const log = window.log = { devices: [], notes: 0, requests: 0, voices: [], decoded: 0 };
  const sources = window.sources = [];
  let phase = '', pressed = 0;
  for (const name of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(name, e => {
    if (!e.isTrusted) return;
    phase = name;
    if (phase === 'pointerdown') {
      pressed = performance.now();
      requestAnimationFrame(() => {
        log.firstFrame ??= { notes: log.notes, voices: log.voices.length };
      });
    }
    if (phase === 'touchend' && mode === 'release') pressed = performance.now();
    if (phase === 'pointerup') requestAnimationFrame(() => { log.painted = true; });
  }, true);
  const request = window.fetch;
  window.fetch = async (...args) => {
    if (String(args[0]).endsWith('friends.mp3')) {
      log.requests++;
      if (mode === 'slow') await new Promise(resolve => { window.download = resolve; });
    }
    return request(...args);
  };
  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = async function (...args) {
    const buffer = await decode.apply(this, args);
    log.decoded++;
    return buffer;
  };
  window.AudioContext = class extends OfflineAudioContext {
    constructor(options) {
      super(1, mode === 'direct' ? 14 * 44100 : 1, 44100);
      log.devices.push(options);
      window.device = this;
      this.status = mode === 'release' || mode === 'desktop' ? 'suspended' : 'running';
      this.sinkId = options.sinkId ?? '';
    }
    get state() { return this.status; }
    async resume() {
      if (mode === 'desktop') log.paintedFirst ??= log.painted ?? false;
      if (mode === 'release' && phase !== 'touchend') throw new Error('Wait for touchend');
      this.status = 'running';
    }
    async suspend() { this.status = 'suspended'; }
    async setSinkId(id) {
      await new Promise(resolve => { window.connect = resolve; });
      this.sinkId = id;
    }
    createOscillator() {
      const note = super.createOscillator();
      sources.push(note); log.notes++; return note;
    }
    createBufferSource() {
      const source = super.createBufferSource();
      sources.push(source);
      source.start = (_, at) => {
        const b = source.buffer, rate = b.sampleRate;
        const head = b.getChannelData(0).subarray(at * rate, (at + .2) * rate);
        const pad = head.findIndex(x => Math.abs(x) >= .012) * 1000 / rate / source.playbackRate.value;
        log.voices.push({ pad, state: this.state, scheduled: Math.round(performance.now() - pressed) });
      };
      source.stop = () => {};
      return source;
    }
  };
}

// Schedule isolated impacts through the real sound bus. The clock can
// advance between taps without ever opening a physical output device.
async function renderContacts() {
  const controls = await import(document.querySelector('link[href*="/controls-"]').href);
  const audio = Object.values(controls).find(value => value?.material && value.firstTap);
  const kinds = ['plush','brush','wood','glass','metal','water','rubber','paper','rattle','breath'];
  const ctx = window.device, rate = ctx.sampleRate, buffers = new Set();
  let time = 0, count = 0;
  Object.defineProperty(ctx, 'currentTime', { get: () => time });
  ctx.createBufferSource = () => {
    const voice = BaseAudioContext.prototype.createBufferSource.call(ctx);
    const play = voice.start.bind(voice);
    voice.start = () => { buffers.add(voice.buffer); count++; play(time); };
    return voice;
  };
  for (const kind of kinds) for (const force of [.38,1]) {
    time += .6;
    audio.material(kind, force);
  }
  const solo = count;
  time += .6;
  for (let i=0; i<100; i++) audio.material('wood', 2);
  const repeated = count - solo;
  // Stay within 126 ms, before even the quickest wood tail has ended.
  for (const kind of kinds.slice(0,6)) { time += .021; audio.material(kind, 1); }
  const wave = (await ctx.startRendering()).getChannelData(0);
  const rows = kinds.map((kind,i) => {
    const pair = [1,2].map(j => {
      const first = Math.round((i*2+j)*.6*rate);
      const section = wave.subarray(first, first + .55*rate);
      const onset = section.findIndex(v => Math.abs(v) >= .003) * 1000 / rate;
      return { onset, energy: section.reduce((sum,v) => sum + v*v, 0) };
    });
    return { kind, soft: pair[0], hard: pair[1] };
  });
  const peak = wave.reduce((a,b) => Math.max(a,Math.abs(b)),0);
  return { rows, solo, repeated, rush:count-solo, buffers:buffers.size, peak };
}

try {
  for (const mode of ['direct', 'release', 'slow', 'muted', 'mac', 'desktop']) {
    const p = await browser.newPage({ isolated: true });
    const platform = mode === 'mac' || mode === 'desktop' ? 'MacIntel' : 'iPhone';
    const userAgent = mode === 'mac' ? 'Chrome/140' : 'AppleWebKit/605.1 Safari/605';
    await p.send('Emulation.setUserAgentOverride', { platform, userAgent });
    await p.send('Network.setBlockedURLs', { urls: ['https://*', 'wss://*'] });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + instrument + ')("' + mode + '")' });
    // Keep the same hit coordinates but spare software rendering on CI.
    await p.setViewport(390, 844, { mobile: mode !== 'desktop', scale: process.env.LAB_GPU ? 1 : .5 });
    const tap = async (x, hold = 0) => {
      if (mode === 'desktop') return p.click(x, 395);
      await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y: 395 }] });
      if (hold) await sleep(hold);
      await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await p.goto(server.origin + site.BASE + '#/play/29');
    await p.waitFor('!document.querySelector("#boot") && !!document.querySelector(".play-surface:not([aria-busy])")');
    assert.equal(await p.eval('log.devices.length'), 0);
    if (mode === 'muted') {
      assert.equal(await p.eval('log.requests'), 0);
      await p.clickSel('button[aria-label=Sound]');
    }
    await p.waitFor(mode === 'slow' ? '!!window.download' : 'log.decoded === 1');
    await tap(195, mode === 'release' ? 230 : 0);
    if (mode === 'slow') {
      await p.waitFor('log.notes > 0');
      await p.eval('download()');
      await p.waitFor('log.decoded === 1');
    } else if (mode === 'mac') {
      assert.equal(await p.eval('log.devices[0].sinkId.type'), 'none');
      await sleep(180); // The tap that started the device is now stale.
      await p.eval('connect()');
      await p.waitFor('device.sinkId === ""');
    } else await p.waitFor('log.voices.length === 1');
    const first = mode === 'slow' || mode === 'mac' ? 0 : 1;
    assert.equal(await p.eval('log.voices.length'), first);
    if (mode !== 'slow') assert.equal(await p.eval('log.notes'), 0, 'extra generic tap');
    if (mode === 'direct') {
      await p.clickSel('button[aria-label=Sound]');
      await tap(88);
      await p.clickSel('button[aria-label=Sound]');
      assert.deepEqual(await p.eval('[log.voices.length, log.notes]'), [1, 0], 'muted tap replayed');
    }
    await p.eval("device.status = 'interrupted'");
    await tap(88, mode === 'release' ? 230 : 0);
    await p.waitFor('log.voices.length === ' + (first + 1));
    await tap(303);
    await p.waitFor('log.voices.length === ' + (first + 2));
    const log = await p.eval('log');
    assert.equal(log.requests, 1);
    assert.equal(log.devices.length, 1);
    if (mode === 'direct') assert.deepEqual(log.firstFrame, {notes:0, voices:1});
    if (mode === 'slow') assert.deepEqual(log.firstFrame, {notes:1, voices:0}, 'expected one immediate local response');
    if (mode === 'desktop') assert.ok(log.paintedFirst, 'cold resume ran before click feedback');
    for (const voice of log.voices) {
      assert.equal(voice.state, 'running');
      assert.ok(voice.pad >= 0 && voice.pad <= 12, 'too much leading silence');
    }
    // The output device holds its nodes. A finished or interrupted
    // voice must still drop its reference to the previous toy.
    assert.ok(await p.eval('sources.some(v=>v.onended)'));
    await p.eval('const v=sources.find(v=>v.onended); v.dispatchEvent(new Event("ended")); if(v.onended) throw Error("finished voice retained")');
    await p.clickSel('.play-choose');
    assert.ok(await p.eval('sources.every(v=>!v.onended)'), 'stopped voice retained');
    if (mode === 'direct') {
      const test = await p.eval('(' + renderContacts + ')()');
      assert.equal(test.solo, 20);
      assert.equal(test.buffers, 20, 'a repeat impact baked another buffer');
      assert.equal(test.repeated, 1, 'simultaneous duplicate contacts');
      assert.equal(test.rush, 4, 'overlapping impact budget');
      assert.ok(test.peak > .05 && test.peak < .4);
      for (const {kind,soft,hard} of test.rows) {
        assert.ok(hard.energy > soft.energy && soft.energy > .001, kind + ' ignores force');
        for (const hit of [soft,hard]) assert.ok(hit.onset >= 0 && hit.onset < 30, kind + ' slow attack');
      }
      console.log('Rendered', test.solo, 'soft and firm contacts · peak', test.peak.toFixed(3));
    }
    assert.deepEqual(p.exceptions, []);
    console.log(mode, '· ms to schedule + leading padding', log.voices.map(v => v.scheduled + '+' + Math.round(v.pad)));
    await p.close();
  }
  assert.deepEqual(server.outside, []);
} finally {
  await browser.close();
  server.close();
}
