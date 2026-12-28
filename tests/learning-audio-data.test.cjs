"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {mathReading, createLocalPlayer, createNarrator, createEffects} = require("../learning-audio");

test("Japanese readings preserve decimal places, operation order, fractions and units", () => {
  const examples = [
    ["37 − 2 ＝ ？", "37 ひく 2 イコール しかく"],
    ["4＋□＝10 → 10＋□", "4 たす しかく イコール 10 から 10 たす しかく"],
    ["３＋５＝８", "3 たす 5 イコール 8"],
    ["10 − 4 > 2 × 2", "10 ひく 4 だいなり 2 かける 2"],
    ["12÷3＝□", "12 わる 3 イコール しかく"],
    ["2 × (3 + 4)＝□", "2 かける かっこ 3 たす 4 かっことじ イコール しかく"],
    ["0.05m", "0てん ゼロ ご メートル"],
    ["0.50dL", "0てん ご ゼロ デシリットル"],
    ["1,234.09", "1234てん ゼロ きゅう"],
    ["1/3 ＋ ¼", "3ぶんの1 たす 4ぶんの1"],
    ["1 2/3", "1 と 3ぶんの2"],
    ["1m 20cm と 6mm", "1 メートル 20 センチメートル と 6 ミリメートル"],
    ["1L = 10dL = 1000mL", "1 リットル イコール 10 デシリットル イコール 1000 ミリリットル"],
    ["3cm² と 7m³", "3 平方センチメートル と 7 立方メートル"],
    ["30° と 75％", "30 ど と 75 パーセント"],
    ["4時05分 と 7:08 と 14時30分", "よじごふん と しちじ はっぷん と 14時さんじゅっぷん"],
    ["3分の1", "3分の1"],
    ["角アと辺AB", "かく アとへん AB"],
  ];
  for (const [text, reading] of examples) assert.equal(mathReading(text), reading, text);
});

test("speech selects an installed Japanese voice and playback is replaceable and interruptible", () => {
  const utterances = [];
  const states = [];
  let stops = 0;
  let befores = 0;
  const local = {lang:"ja-JP", localService:true};
  let voices = [{lang:"en-US", localService:true}, {lang:"ja-JP", localService:false}, local];
  const synthesis = {
    getVoices: () => voices,
    speak: utterance => utterances.push(utterance),
    cancel: () => stops++,
  };
  class Utterance {
    constructor(text) { this.text = text; }
  }
  const player = createLocalPlayer(synthesis, Utterance);
  const speech = createNarrator(player, (active, error) => states.push([active, error]), () => befores++);
  speech.play({text:"1＋2"});
  assert.equal(utterances[0].text, "1 たす 2");
  assert.equal(utterances[0].voice, local);
  speech.play({text:"2＋3"});
  utterances[0].onerror();
  assert.equal(stops, 1);
  assert.equal(speech.active(), true);
  speech.play({text:"2＋3"}, true);
  assert.equal(stops, 2);
  assert.equal(utterances.length, 2);
  assert.equal(speech.active(), false);
  voices = voices.slice(0, 2);
  speech.play({text:"4"});
  assert.deepEqual(states.at(-1), [false,"unavailable"]);
  assert.equal(befores, 2);
});

test("effect playback cancels pending work, disconnects old cues and yields to speech", async () => {
  let paused;
  let context;
  let speech = false;
  const outputs = new Set();
  const tones = [];
  class Context {
    constructor() { this.state = "suspended"; context = this; }
    resume() { return new Promise(resolve => { paused = resolve; }); }
    createGain() {
      const node = {
        gain:{setValueAtTime() {}, exponentialRampToValueAtTime() {}},
        connect() { outputs.add(node); },
        disconnect() { outputs.delete(node); },
      };
      return node;
    }
    createOscillator() {
      return { frequency:{}, connect(node) { return node; },
        start() { tones.push(this.frequency.value); }, stop() {} };
    }
  }
  const effects = createEffects(Context, () => speech);
  const pending = effects.play("touch");
  effects.stop();
  context.state = "running";
  paused();
  await pending;
  assert.deepEqual(tones, []);
  await effects.play("correct");
  await effects.play("retry");
  assert.equal(outputs.size, 1);
  assert.equal(tones.length, 2);
  speech = true;
  await effects.play("finish");
  assert.equal(outputs.size, 0);
  assert.equal(tones.length, 2);
});
test("count result waits for every current mark and is canceled when its route changes", () => {
  const spoken = [];
  let finish;
  let current = "group/1";
  const narrator = createNarrator({
    canPlay: () => true,
    play: ({text},done) => { spoken.push(text); finish=done; },
    stop: () => {},
  },()=>{},()=>{},request=>request.route===current);
  const request = text => ({text,route:"group/1"});
  narrator.count(request("いち"));
  narrator.count(request("に"));
  narrator.count(request("さん"));
  narrator.afterCounting(request("できたよ。"));
  assert.deepEqual(spoken,["いち"]);
  finish();
  finish();
  assert.deepEqual(spoken,["いち","に","さん"]);
  finish();
  assert.deepEqual(spoken,["いち","に","さん","できたよ。"]);
  finish();
  narrator.count(request("いち"));
  narrator.count(request("に"));
  narrator.afterCounting(request("できたよ。"));
  current="group";
  finish();
  assert.deepEqual(spoken,["いち","に","さん","できたよ。","いち"]);
  assert.equal(narrator.active(),false);
});
