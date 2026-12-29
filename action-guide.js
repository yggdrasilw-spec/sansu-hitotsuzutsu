"use strict";

const SansuActionGuide = (() => {
  const textFields = 'input:not([type=hidden],[type=checkbox],[type=radio],[type=range],[type=button],[type=submit]), textarea';
  const trace = '[data-trace]:has(.tri-marker:not(:disabled)), [data-gesture=diameter], [data-gesture=compass], .written-trace svg, button.three-trace, .rect-grid-board button[data-end]';
  const move = '[data-gesture], [data-dial], button[data-work-drag], input[type=range], .capacity-sample, button.ns-marker[data-mark]';
  const boardControls = [
    '.clock-target', '[data-gesture=marks]', '[data-gesture=split]', '.mc-clock button', '.queue-tile', '.shape-point', '.shape-cell', '.shape-pick',
    '.group-tile', '.combine-group', '.capacity-target[data-act=rank]', '.capacity-cup-control', '.sort-tile', '.early-tens-token', '.early-tens-tick', '.carry-piece', '.borrow-bundle',
    '.sugoroku-cell', '.kuku-tray', '.rect-marker', '.box-marker', '.tri-marker', '.sb-bead', '.dv-piece', '.dv-box', '.mul-row',
    '.geo-cell', '.graph-cell', '.g2a-anchors button', '.ns-recipient', '.column-work-target', '.column-work-tile', '.place-drop',
    'button[data-piece]', 'button[data-tile]', 'button[data-mark], button[id^="place-tick-"]', 'button[id^="graph-picture-"]', 'button[id^="kuku-cell-"]',
    'button[id^="mul-split-"]', 'button[id^="paired-bar-"]', 'button[id^="conditions-mark-"]', 'button[id^="g2a-jump-"]',
    'button[id^="g2a-ten-"]', 'button[id^="graph-bin-"]', 'button[id^="cross-card-"]', 'button[id^="records-card-"]',
    'button[id^="cross-put-"]', 'button[id^="records-put-"]', '.foundation-operations button:is([id^="tile-"],[id^="piece-"],[id^="token-"])'
  ].join(",");
  const exclude = /(?:^|-)(?:hint|help|undo|erase|reset|clear|keypad|keys|keyboard|settings|read|listen|back|retry|restart|again|check|judge|verify|submit|next|prev|text-mode|close)(?:-|$)/;
  const choice = /(?:^|-)(?:choice|choose|option|pick|answer)(?:-|$)/;
  const icons = {
    choose:'<rect x="3" y="5" width="8" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/><path d="m5 12 1.5 1.5L9 10"/>',
    tap:'<path d="M10 11V6a2 2 0 0 1 4 0v6l4 1a2 2 0 0 1 1.5 2.4L18 21h-7l-5-6a2 2 0 0 1 3-2l1 1"/><path d="M5 7h2m10 0h2"/>',
    type:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h.01M11 9h.01M15 9h.01M7 13h.01M11 13h.01M15 13h.01M8 16h8"/>',
    move:'<path d="M3 12h18m-14-4-4 4 4 4m10-8 4 4-4 4"/><circle cx="12" cy="12" r="2" fill="white"/>',
    trace:'<path stroke-dasharray="2 4" d="M3 20 19 4"/><path d="m10 15 1-4 7-7 3 3-7 7-4 1z" fill="white"/>',
    action:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>'
  };

  function visible(node) {
    return node.getClientRects().length && !node.closest("[hidden],details:not([open]),[inert]") &&
      getComputedStyle(node).visibility === "visible";
  }

  function traits(button) {
    return [button.id, ...Object.values(button.dataset)].join(" ").split(" ");
  }

  function label(target, kind) {
    if (kind === "trace") return target.matches("[data-gesture=compass]") ? "えんぴつの 点を まわす" : "せんを なぞる";
    if (kind === "move") {
      if (target.matches("input[type=range]")) return "つまみを うごかす";
      if (target.matches("[data-dial]")) return "めもりの 上で はりを うごかす";
      if (target.dataset.gesture === "rotate") return "図の 中で まわす";
      if (target.matches("button[data-work-drag],.capacity-sample")) return "うごかす ものを えらぶ";
      return "図の 中で うごかす";
    }
    if (kind === "tap") return target.closest(".place-transfer") ? "まとまりを えらぶ" : "図の 中で えらぶ";
    if (kind === "type") return "わくに こたえを 入れる";
    if (kind === "choose") {
      if (target.tagName === "SELECT") return "わくを 開いて えらぶ";
      if (target.closest(".hc-positions,.hc-hands")) return "とけいの 下の ボタンを おす";
      return "したの ボタンから えらぶ";
    }
    const buttonText = target.textContent.trim();
    return buttonText && buttonText.length <= 14 ? "「"+buttonText+"」を おす" : "したの ボタンを おす";
  }

  function classify(panel) {
    const controls = [...panel.querySelectorAll('button, select, textarea, input, '+trace+', '+move)]
      .filter(node=>!node.matches(":disabled,[aria-disabled=true]") && visible(node));
    const candidates = [];
    for (const node of controls) {
      let kind;
      if (node.matches(trace)) kind = "trace";
      else if (node.matches("[data-gesture=marks],[data-gesture=split]")) kind = "tap";
      else if (node.matches(move)) kind = "move";
      else if (node.matches(textFields)) kind = "type";
      else if (node.matches(boardControls) && !node.matches(".place-drop:not(.place-transfer .place-drop)")) kind = "tap";
      else if (node.matches("select, input[type=radio]") || node.matches(".option,.hc-positions button,.hc-hands button") || traits(node).some(value=>choice.test(value))) kind = "choose";
      else if (node.tagName === "BUTTON" && node.type !== "submit" && !traits(node).some(value=>exclude.test(value))) kind = "action";
      if (kind) candidates.push({node,kind});
    }
    return {controls,candidates};
  }

  function anchorFor(target, panel) {
    const section = target.closest("[data-trace],[data-gesture],[data-dial],.rect-board,.rect-grid-board,.g2a-grid,.written-trace,.question-visual");
    let anchor = section || target;
    while (anchor.parentElement !== panel &&
        (anchor.matches("input,select,button") || anchor.parentElement.matches("label,fieldset,table,tbody,tr,td,svg") ||
        /(?:grid|flex|table)/.test(getComputedStyle(anchor.parentElement).display))) {
      anchor = anchor.parentElement;
    }
    return anchor;
  }

  function attach(host) {
    let marked = [];
    let queued = false;
    const note = document.createElement("p");
    note.id = "lesson-action-note";
    note.className = "lesson-action-note";

    function update() {
      queued = false;
      for (const node of marked) {
        delete node.dataset.lessonTarget;
        if (node.getAttribute("aria-describedby") === note.id) node.removeAttribute("aria-describedby");
      }
      marked = [];

      const panel = host.querySelector(".lesson-panel");
      const custom = panel?.querySelector("[data-action-cue]:not(.lesson-action-note)");
      const {controls,candidates} = panel && !LessonRuns.hasFinished(panel) ? classify(panel) : {controls:[],candidates:[]};
      const next = controls.find(button=>button.matches("button.primary") && /^(?:つぎ|次)(?:へ|の 問題)[。！]?$/u.test(button.textContent.trim()));
      const fallbacks = controls.filter(el=>el.matches("button.primary, button[type=submit]") ||
        el.matches("button") && traits(el).some(value=>/-(?:time-next|remainder-back)$/.test(value)));
      const primary = candidates.find(item=>item.kind !== "action");
      // DOM order is not an answer. Only a single action can be named.
      const alternatives = !primary && candidates.length > 1;
      const targets = alternatives ? candidates.map(({node})=>({node,kind:"choose"})) : candidates;
      const main = !next && (primary || targets[0] ||
        (fallbacks.length===1 && {node:fallbacks[0],kind:"action"}));

      if (!main) { note.remove(); return; }

      for (const {node,kind} of targets.length ? targets : [main]) {
        if (kind === "action" && node !== main.node) continue;
        node.dataset.lessonTarget = kind;
        marked.push(node);
      }
      if (custom) { note.remove(); return; }
      const anchor = anchorFor(main.node,panel);
      const message = label(main.node,main.kind);
      if (note.dataset.actionCue !== main.kind || note.lastElementChild?.textContent !== message) {
        note.dataset.actionCue = main.kind;
        note.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[main.kind]+'</svg><span>'+message+'</span>';
      }
      if (note.nextElementSibling !== anchor || note.parentElement !== anchor.parentElement) anchor.before(note);
      for (const node of alternatives ? marked : [main.node]) {
        if (!node.hasAttribute("aria-describedby") && node.matches("button,input,textarea,select")) node.setAttribute("aria-describedby",note.id);
      }
    }

    new MutationObserver(records=>{
      if (queued || records.every(record=>note.contains(record.target) ||
        (record.type === "childList" && [...record.addedNodes,...record.removedNodes].every(node=>node === note)))) return;
      queued = true;
      requestAnimationFrame(update);
    }).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:["disabled","hidden","aria-disabled","open","inert","data-action-cue"]});
  }

  return {attach};
})();