"use strict";

const SansuAudio = (() => {
  const digits = ["ゼロ","いち","に","さん","よん","ご","ろく","なな","はち","きゅう"];
  const units = {
    km:"キロメートル", m:"メートル", cm:"センチメートル", mm:"ミリメートル",
    kL:"キロリットル", L:"リットル", dL:"デシリットル", mL:"ミリリットル",
    kg:"キログラム", g:"グラム", mg:"ミリグラム", t:"トン",
    cm2:"平方センチメートル", m2:"平方メートル", km2:"平方キロメートル",
    cm3:"立方センチメートル", m3:"立方メートル",
  };
  const symbols = {
    "+":"たす", "-":"ひく", "−":"ひく", "×":"かける", "÷":"わる", "=":"イコール",
    "<":"しょうなり", ">":"だいなり", "≤":"いか", "≥":"いじょう", "≠":"イコールではない",
    "□":"しかく", "○":"まる", "△":"さんかく", "→":"から", "°":"ど", "%":"パーセント",
  };
  const minuteDigits = ["れいふん","いっぷん","にふん","さんぷん","よんぷん",
    "ごふん","ろっぷん","ななふん","はっぷん","きゅうふん"];
  const tens = ["","じゅう","にじゅう","さんじゅう","よんじゅう","ごじゅう","ろくじゅう",
    "ななじゅう","はちじゅう","きゅうじゅう"];
  function minuteReading(amount) {
    const n = Number(amount);
    if (n < 10) return minuteDigits[n];
    if (n < 100) return n % 10 ? tens[Math.floor(n / 10)] + minuteDigits[n % 10] :
      tens[n / 10].replace(/じゅう$/, "じゅっぷん");
    return amount + "ふん";
  }

  function mathReading(text) {
    return String(text ?? "").trim()
      .replace(/[０-９Ａ-Ｚａ-ｚ．，／：％＜＞＋＝－（）]/g,
        symbol => String.fromCharCode(symbol.charCodeAt(0) - 0xfee0))
      .replace(/㎝|㎜|㎞|㎏|㎎|㍑|ℓ|㎡|㎠|㎥|㎤/g, symbol => ({
        "㎝":"cm","㎜":"mm","㎞":"km","㎏":"kg","㎎":"mg","㍑":"L","ℓ":"L","㎡":"m2","㎠":"cm2","㎥":"m3","㎤":"cm3",
      })[symbol])
      .replace(/(?<![A-Za-z])(cm|km|m)([²³])/g, (_, base, power) => base + (power === "²" ? 2 : 3))
      .replace(/(\d),(?=\d{3}(?:[,\D]|$))/g, "$1")
      .replace(/(\d{1,2}):(\d{2})(?!\d)/g, (_, hour, minute) =>
        ({"4":"よ", "7":"しち", "9":"く"})[hour] ?
          ({"4":"よ", "7":"しち", "9":"く"})[hour] + "じ " + minuteReading(minute) :
          hour + "時 " + minuteReading(minute))
      .replace(/(\d+)\s*分(?!の|け|類)/g, (_, value) => minuteReading(value))
      .replace(/(?<![0-9時])([479])\s*時(?!間|こく|刻)/g, (_, hour) => ({"4":"よ", "7":"しち", "9":"く"})[hour] + "じ")
      .replace(/\b(\d+)\s+(\d+)\s*[\/⁄]\s*(\d+)\b/g, "$1 と $3ぶんの$2")
      .replace(/\b(\d+)\s*[\/⁄]\s*(\d+)\b/g, "$2ぶんの$1")
      .replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, value => {
        const [top, bottom] = value.normalize("NFKC").split("⁄");
        return bottom+"ぶんの"+top;
      })
      .replace(/(\d+)\.(\d+)/g, (_, whole, fraction) =>
        whole + "てん " + [...fraction].map(digit => digits[Number(digit)]).join(" "))
      .replace(/(^|[^A-Za-z])(km2|cm2|m2|cm3|m3|km|cm|mm|kg|mg|kL|dL|dl|mL|ml|L|l|m|g|t)(?![A-Za-z0-9])/g,
        (_, before, unit) => before + " " + (units[unit] || units[({dl:"dL",ml:"mL",l:"L"})[unit]]) + " ")
      .replace(/(\d|何)\s*(ha|a)(?![A-Za-z0-9])/g,
        (_, amount, unit) => amount + (unit === "ha" ? " ヘクタール " : " アール "))
      .replace(/角(?=[A-Zア-ン])/g, "かく ")
      .replace(/辺(?=[A-Zア-ン])/g, "へん ")
      .replace(/(\d)\s*[xX*]\s*(?=\d|□)/g, "$1 × ")
      .replace(/(^|[=（(＋+×÷<>≤≥])\s*[-−](?=\d)/g, "$1 マイナス ")
      .replace(/([=+−×÷<>])\s*[?？](?=\s|$)/g, "$1 □")
      .replace(/[+\-−×÷=<>≤≥≠□○△→°%]/g, symbol => " " + symbols[symbol] + " ")
      .replace(/(?<=[0-9しかく])\s*[?？](?=\s|$)/g, " はてな ")
      .replace(/\(\s*(?=[\d□])/g, " かっこ ")
      .replace(/(?<=[\d□])\s*\)/g, " かっことじ ")
      .replace(/\s+/g, " ").trim();
  }

  // A player owns one utterance or recording. A recorded-audio player can
  // implement canPlay/play/stop without changing lesson or navigation code.
  function createLocalPlayer(synthesis, Utterance) {
    const voice = () => synthesis?.getVoices().find(item => item.localService && /^ja(?:[-_]|$)/i.test(item.lang));
    return {
      canPlay: () => Boolean(Utterance && voice()),
      play({text}, finished) {
        const localVoice = voice();
        if (!localVoice) return false;
        const utterance = new Utterance(text);
        utterance.voice = localVoice;
        utterance.lang = "ja-JP";
        utterance.rate = .87;
        utterance.onend = () => finished();
        utterance.onerror = () => finished("unavailable");
        synthesis.speak(utterance);
        return true;
      },
      stop() { synthesis?.cancel(); },
    };
  }

  function createNarrator(player, changed, beforePlay, currentRoute = () => true) {
    let active = false;
    let generation = 0;
    let counting = false;
    const counts = [];
    let countResult;
    function stop() {
      generation++;
      const wasActive = active;
      active = false;
      counting = false;
      counts.length = 0;
      countResult = undefined;
      if (wasActive) player.stop();
      changed(active);
    }
    function begin(request) {
      if (!player.canPlay(request)) {
        stop();
        changed(false, "unavailable");
        return;
      }
      const current = generation;
      beforePlay();
      active = true;
      changed(active);
      const finish = (error) => {
        if (current !== generation) return;
        active = false;
        if (!currentRoute(request)) {
          stop();
          return;
        }
        if (!error && counts.length) {
          begin(counts.shift());
          return;
        }
        const result = countResult;
        counting = false;
        counts.length = 0;
        countResult = undefined;
        if (!error && result) play(result);
        else changed(active, error);
      };
      try {
        if (player.play(request, finish) === false) finish("unavailable");
      } catch {
        finish("unavailable");
      }
    }
    function play(request, toggle = false) {
      if (toggle && active) { stop(); return; }
      const text = mathReading(request.text);
      if (!text) return;
      stop();
      begin({...request,text});
    }
    function count(request) {
      countResult = undefined;
      if (!counting) {
        stop();
        counting = true;
      }
      if (active) counts.push(request);
      else begin(request);
    }
    function stopCounting() {
      if (counting) stop();
    }
    function afterCounting(request) {
      if (counting) countResult = request;
      else play(request);
    }
    return { play, stop, count, afterCounting, stopCounting, active: () => active };
  }

  // Individual soft cues, each a single enveloped tone.
  const cues = { touch:[440,.065,.021], correct:[659,.14,.038], retry:[392,.09,.021], finish:[784,.24,.038] };
  function createEffects(AudioContext, speechActive) {
    let context;
    let output;
    let generation = 0;
    function unlock() {
      if (!AudioContext) return Promise.resolve();
      try {
        context ??= new AudioContext();
        return context.state === "running" ? Promise.resolve() : context.resume().catch(() => {});
      } catch { return Promise.resolve(); }
    }
    function stop() {
      generation++;
      output?.disconnect();
      output = undefined;
    }
    async function play(cue) {
      stop();
      const current = generation;
      if (!cues[cue] || speechActive()) return;
      await unlock();
      if (generation !== current || context?.state !== "running" || speechActive()) return;
      const [frequency, duration, peak] = cues[cue];
      const note = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime;
      output = gain;
      note.type = "sine";
      note.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + .018);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      note.connect(gain).connect(context.destination);
      note.onended = () => {
        if (output !== gain) return;
        gain.disconnect();
        output = undefined;
      };
      note.start(start);
      note.stop(start + duration);
    }
    return { unlock, play, stop };
  }

  return { mathReading, createLocalPlayer, createNarrator, createEffects };
})();
if (typeof module === "object") module.exports = SansuAudio;
