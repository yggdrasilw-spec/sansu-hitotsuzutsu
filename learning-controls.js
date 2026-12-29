"use strict";

const SansuLearningControls = (() => {
  const lessonFor = {
    "decimal-times":GradeFiveLesson, "shape-angles":GradeFiveLesson, congruence:GradeFiveLesson, "circle-perimeter":GradeFiveLesson,
    "unit-speed":GradeFiveLesson, "polygon-area":GradeFiveLesson,
    "percentage-ratio":GradeFiveLesson, "number-representations":GradeFiveLesson,
    "box-volume":GradeFiveLesson, "prisms-cylinders":GradeFiveLesson,
    "number-groups":GradeFiveLesson, average:GradeFiveLesson,
    "part-graphs":GradeFiveLesson, "match-patterns":GradeFiveLesson, "simple-proportion":GradeFiveLesson,
    "decimal-structure":GradeFiveLesson, "decimal-multiplication":GradeFiveLesson,
    "decimal-division":GradeFiveLesson, "fraction-add-subtract":GradeFiveLesson,
    column:ColumnLesson, place:PlaceLesson, place4:PlaceLesson, diagram:DiagramLesson, graph:GraphLesson,
    prep:PrepLesson, review:ReviewLesson, fraction:FractionLesson, queue:QueueLesson, shape:ShapeLesson,
    "scale-drawings":GradeSixGeometryLesson, "counting-cases":GradeSixGeometryLesson,
    "letter-expressions":GradeSixGeometryLesson, "review-six":GradeSixReview,
    "approximate-measures":GradeSixGeometryLesson, "fraction-multiples":GradeSixGeometryLesson,
    "proportional-change":GradeSixGeometryLesson, "data-investigation":GradeSixGeometryLesson,
    "prism-volume":GradeSixGeometryLesson, ratio:GradeSixGeometryLesson,
    "circle-area":GradeSixGeometryLesson, "shape-symmetry":GradeSixGeometryLesson,
    "fraction-multiply":FractionOperationsLesson, "fraction-divide":FractionOperationsLesson,
    group:GroupLesson, "keep-count":KeepCountLesson, ordinal:OrdinalLesson, combine:CombineLesson, sort:SortLesson,
    "make-ten":EarlyTensLesson, "take-ten":EarlyTensLesson, "early-tens":EarlyTensLesson, three:ThreeLesson,
    capacity:CapacityLesson, "what-measure":WhatMeasureLesson, carry:CarryLesson, "ten-bridge":BorrowLesson, borrow:BorrowLesson, remain:RemainLesson,
    length:LengthLesson, solid:SolidLesson, sugoroku:SugorokuLesson, kuku:KukuLesson, rectangle:RectangleLesson,
    box:BoxLesson, water:WaterLesson, ruler:RulerLesson, "long-length":LongLengthLesson, time:TimeLesson, "time-calc":TimeCalcLesson, multiply:MultiplyLesson, written:WrittenLesson, "written-multiply":WrittenMultiplyLesson, division:DivisionLesson,
    "large-division":NumberStructureLesson, "large-number":NumberStructureLesson,
    "times-comparison":NumberStructureLesson, "bar-table":NumberStructureLesson,
    "review-three":NumberStructureLesson, "decimal-meaning":NumberStructureLesson,
    "decimal-add-sub":NumberStructureLesson, "fraction-three":NumberStructureLesson,
    "parallel-shapes":GradeFourLesson, "area-measure":GradeFourLesson,
    "division-remainder":RelationLesson, "unknown-equation":RelationLesson,
    "solid-space":GradeFourNextLesson, "division-column":GradeFourNextLesson,
    "angle-size":GradeFourNextLesson, rounding:GradeFourNextLesson,
    multiples:GradeFourNextLesson, "calculation-rules":GradeFourNextLesson,
    "change-patterns":GradeFourNextLesson, "large-numbers":GradeFourNextLesson,
    "line-graph":GradeFourNextLesson, "grade-four-review":GradeFourReviewLesson,
    "decimal-place":GradeFourNextLesson, "grade-four-decimal-add-sub":GradeFourNextLesson,
    "decimal-multiply":GradeFourNextLesson, "decimal-divide":GradeFourNextLesson,
    "fraction-meaning":GradeFourNextLesson, "fraction-add-sub":GradeFourNextLesson, "concept-bridges":GradeFourNextLesson,
    "grade-three-operations":GradeFourNextLesson,
    strategy:StrategyLesson, "parentheses-box":BoxInParenthesesLesson, "subtraction-check":SubtractionCheckLesson, "stat-study-steps":StatStudyStepsLesson, "stat-questions":StatQuestionsLesson, "fair-study-plan":FairStudyPlanLesson, "stat-record-analysis":StatRecordAnalysisLesson, triangle:TriangleLesson, circle:CircleLesson, weight:WeightLesson, "measure-length":MeasureLengthLesson, "review-one":GradeOneReview,
  };
  const host = document.querySelector("#app");
  const bar = document.querySelector("#learning-audio");
  const read = document.querySelector("#read-aloud");
  const readLabel = document.querySelector("#read-aloud-label");
  const speechSetting = document.querySelector("#speech-setting");
  const effectsSetting = document.querySelector("#effects-setting");
  const notice = document.querySelector("#audio-status");
  const settings = document.querySelector("#audio-settings");
  const promptSelector = "h3[id$='-prompt'], #prompt, [id$='-prompt']";
  const supporting = "[id$='-story'], p[class$='-story'], p[class$='-instruction'], p[class$='-equation'], [data-read-question], .wm-model, .strategy-path, .column-horizontal, .column-story, .borrow-equation-line, .column-board > .visually-hidden, .carry-equation, .capacity-equation, .early-tens-equation, .prep-expression, .queue-equation, .water-equation, .place-comparison-expression, .combine-equation, .three-equation, .kuku-expression";
  const hintSelector = "#feedback:not([data-kind='success']), [id$='-help']:not([data-kind='success']), [id$='-hint-text'], #diagram-support, #graph-support, #prep-support";
  let preferences, persist, route = "", selection = "";
  let pending = 0;
  let interaction;
  let actionTimer;
  let successMarker;
  let successTimer;
  const player = SansuAudio.createLocalPlayer(window.speechSynthesis, window.SpeechSynthesisUtterance);
  const narrator = SansuAudio.createNarrator(player, (active, error) => {
    readLabel.textContent = active ? "とめる" : "よみあげ";
    notice.textContent = error ? "この 端末では 日本語の よみあげを つかえません。" : "";
  }, () => effects.stop(), request => !document.hidden && request.route === location.hash.slice(1));
  const effects = SansuAudio.createEffects(window.AudioContext || window.webkitAudioContext,
    () => narrator.active());

  function clean(text) { return String(text || "").replace(/\s+/g, " ").trim(); }

  function visibleText(selector, parent = host) {
    return [...parent.querySelectorAll(selector)].filter(element =>
      element.getClientRects().length && !element.closest("[aria-hidden='true']"))
      .map(element => clean(element.dataset.readText || element.innerText)).filter(Boolean);
  }

  function hintText() {
    const messages = [];
    for (const element of host.querySelectorAll(hintSelector)) {
      if (!element.getClientRects().length) continue;
      const paragraphs = visibleText("p, li", element);
      if (paragraphs.length) messages.push(...paragraphs);
      else {
        const copy = element.cloneNode(true);
        copy.querySelectorAll("button, input, select, svg, [hidden], [aria-hidden='true']").forEach(node => node.remove());
        messages.push(clean(copy.textContent));
      }
    }
    return [...new Set(messages.filter(Boolean))].join("。 ");
  }

  function lessonPrompt() {
    return selection==="layout" ? "" : lessonFor[route]?.spoken(route==="review-one"?selection:undefined);
  }

  function spoken(base, includeHint = true) {
    const canonical = base || lessonPrompt() ||
      visibleText(promptSelector).at(-1) || visibleText("#stage-title").at(-1);
    const extras = visibleText(supporting+(route === "multiply" ? ", .mul-parts" : ""));
    const normalized = value => SansuAudio.mathReading(value).replace(/[。！？!?、]/g, "");
    const contains = (part, item) => part.includes(item) || normalized(part).includes(normalized(item));
    const parts = [];
    for (const candidate of [canonical, ...extras, includeHint ? hintText() : ""]) {
      const item = clean(candidate);
      if (item && !parts.some(part => contains(part, item))) parts.push(item);
    }
    return parts.join("。 ").replace(/([。？！!?])。/g, "$1");
  }

  function request(text) { return { text, route:location.hash.slice(1) }; }

  function speak(text, force = false, afterCount = false) {
    if (!preferences.sound && !force) return;
    const token = ++pending;
    const currentHash = location.hash;
    // Wait for the lesson to render this turn before collecting its instructions.
    queueMicrotask(() => {
      if (token !== pending || currentHash !== location.hash) return;
      const prompt = visibleText(promptSelector).at(-1);
      const readsQuestion = text === lessonPrompt() || clean(text) === clean(prompt);
      const message = readsQuestion || force ? spoken(text) : text;
      if (afterCount) narrator.afterCounting(request(message));
      else narrator.play(request(message), force);
    });
  }

  function countMarked(amount) {
    if (!preferences.sound || route !== "group" || location.hash !== "#group/1") return;
    const word = ["","いち","に","さん","よん","ご","ろく","なな"][amount];
    if (!word) return;
    pending++;
    narrator.count(request(word));
  }

  function stop() {
    pending++;
    interaction = undefined;
    clearSuccess();
    narrator.stop();
    effects.stop();
  }

  function startRoute(id, part) {
    stop();
    route = id;
    selection = part;
    bar.hidden = !SansuContents.gradeOf(id);
    settings.open = false;
  }

  function buttonAction(button) {
    return button && [...Object.values(button.dataset), button.id.split("-").at(-1)];
  }

  function frame() {
    const heading = visibleText("h3[id$='-prompt'], #prompt, h4[id$='-prompt'], [id$='-prompt']").at(-1) || "";
    const complete = LessonRuns.hasFinished(host);
    const next = [...host.querySelectorAll("button.primary")].some(button =>
      !button.disabled && buttonAction(button).includes("next"));
    const prompt = clean(lessonPrompt()) || heading;
    const timeAnswer = (route === "time" || route === "time-calc") && !!host.querySelector(".ruler-form #time-check");
    const success = visibleText('[data-kind="success"], [role="status"]').find(text => /^(?:できた|正解|そのとおり|ここまで合っています)/.test(text)) || "";
    return { heading, prompt, complete, next, timeAnswer, success, hint:hintText() };
  }

  function clearSuccess() {
    clearTimeout(successTimer);
    successMarker?.parentElement?.classList.remove("learning-success-target");
    successMarker?.remove();
    successMarker = undefined;
  }

  function showSuccess() {
    clearSuccess();
    const target = [...host.querySelectorAll("button.primary:not(:disabled)")].find(button =>
      button.getClientRects().length && buttonAction(button).includes("next")) ||
      [...host.querySelectorAll("button.primary:not(:disabled)")].find(button => button.getClientRects().length) ||
      host.querySelector("#stage-title");
    if (!target) return;
    successMarker = document.createElement("span");
    successMarker.className = "learning-success";
    successMarker.setAttribute("aria-hidden","true");
    successMarker.innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';
    target.classList.add("learning-success-target");
    target.append(successMarker);
    successTimer = setTimeout(clearSuccess,1050);
  }

  function settleInteraction() {
    const current = interaction;
    interaction = undefined;
    if (!current || current.hash !== location.hash || document.hidden) return;
    const after = frame();
    const changedQuestion = current.before.prompt !== after.prompt || current.before.heading !== after.heading;
    if (changedQuestion || current.before.hint !== after.hint) {
      effects.stop();
      if (current.pending === pending) {
        narrator.stop();
        if (preferences.sound && after.hint && current.before.hint !== after.hint) {
          speak(after.hint);
        } else if (preferences.sound && changedQuestion) {
          speak(spoken());
        }
      } else if (preferences.sound && after.hint && current.before.hint !== after.hint && current.hint) {
        speak(after.hint);
      }
    }
    const finished = after.complete && !current.before.complete;
    const correct = current.check && ((!current.before.next && after.next) ||
      (!current.before.timeAnswer && after.timeAnswer) || Boolean(after.success && after.success !== current.before.success) || changedQuestion);
    if (correct && !finished) showSuccess();
    if (preferences.effects) void effects.play(finished ? "finish" : correct ? "correct" : current.check ? "retry" : "touch");
  }

  function observeAction(check, hint = false) {
    if (bar.hidden || (!check && !preferences.sound && !preferences.effects && !narrator.active())) return;
    if (preferences.effects) void effects.unlock();
    if (interaction?.hash === location.hash) {
      interaction.check ||= check;
      interaction.hint ||= hint;
      return;
    }
    if (check) clearSuccess();
    interaction = { before:frame(), check, hint, pending, hash:location.hash };
    clearTimeout(actionTimer);
    actionTimer = setTimeout(settleInteraction, 0);
  }

  function setup(saved, save) {
    preferences = saved;
    persist = save;
    speechSetting.checked = preferences.sound === true;
    effectsSetting.checked = preferences.effects === true;
    read.addEventListener("click", () => {
      pending++;
      narrator.play(request(spoken()), true);
    });
    speechSetting.addEventListener("change", () => {
      preferences.sound = speechSetting.checked;
      persist();
      if (preferences.sound && !bar.hidden) speak(spoken());
      else narrator.stop();
    });
    effectsSetting.addEventListener("change", () => {
      preferences.effects = effectsSetting.checked;
      persist();
      if (preferences.effects) void effects.play("touch");
      else effects.stop();
    });
    host.addEventListener("click", event => {
      const button = event.target.closest("button:not(:disabled)");
      if (!button) return;
      const actions = buttonAction(button);
      if (actions.includes("read") || actions.includes("listen")) return;
      observeAction(button.type === "submit" || actions.some(action => ["check", "verify", "judge", "submit"].includes(action)),
        actions.some(action => ["hint", "more"].includes(action)));
    }, true);
    host.addEventListener("submit", () => observeAction(true), true);
    host.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches("input:not([type=checkbox])") &&
          !event.isComposing && event.keyCode !== 229) observeAction(true);
    }, true);
    settings.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !settings.open) return;
      settings.open = false;
      settings.querySelector("summary").focus();
    });
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  }

  const speakCountResult = text => speak(text,false,true);
  return { setup, startRoute, speak, countMarked, speakCountResult, stopCounting:narrator.stopCounting };
})();
