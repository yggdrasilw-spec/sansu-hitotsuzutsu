"use strict";

const LessonRuns = (() => {
  const prefix = "sansu-runs-v1:";
  const simpleRoute = /^[a-z][a-z0-9-]*(?:\/[a-z0-9-]+)*$/;
  const finishedHeading = /^(?:できたこと|(?:(?:この\s*(?:練習|れんしゅう|カード)は?|\d+\s*もん|れんしゅう|ステップ|べつの もんだい|作図)\s*)?(?:おしまい|おわり(?:です)?|おわった(?:ね|よ)?))[。！!]?$/;
  const specialResults = "#g4review-restart, #g5-checkup-results";
  const input = new URL(location.href).searchParams.get("run");
  const [scopeRoute, scopeId, extra] = input?.split("~") || [];
  const scope = !extra && simpleRoute.test(scopeRoute || "") && /^[1-9]\d*$/.test(scopeId || "") &&
    Number.isSafeInteger(Number(scopeId)) ? {route:scopeRoute, id:Number(scopeId)} : null;
  const memory = new Map();
  function read(key) {
    try { return localStorage.getItem(key) ?? memory.get(key) ?? null; }
    catch { return memory.get(key) ?? null; }
  }
  function write(key, value) {
    memory.set(key,value);
    localStorage.setItem(key,value);
  }
  function commit(key, value) {
    try { write(key,JSON.stringify(value)); return true; }
    catch { return false; }
  }
  function history(route) {
    try {
      const data = JSON.parse(read(prefix+route));
      return data && Array.isArray(data.repeats) ? data : {repeats:[]};
    } catch { return {repeats:[]}; }
  }
  function address(route, id, context = false) {
    if (!id && !context) return "#"+route;
    const url = new URL(location.href);
    if (!context) url.search = "";
    url.searchParams.delete("run");
    if (id) url.searchParams.set("run",route+"~"+id);
    url.hash = route;
    return url.href;
  }
  function storageKey(key) {
    return scope ? prefix+"work:"+scope.route+"~"+scope.id+":"+key : key;
  }
  // A document belongs to one attempt. Cached controller state and delayed
  // callbacks stay in that attempt's namespace for the document's lifetime.
  const storage = {
    getItem(key) { return scope ? read(storageKey(key)) : localStorage.getItem(key); },
    setItem(key, value) {
      if (scope) write(storageKey(key),value);
      else localStorage.setItem(key,value);
    },
  };

  function status(route, legacy = "") {
    const record = history(route);
    const active = record.repeats.at(-1);
    const alreadyDone = record.first === "complete" || legacy === "complete" || record.repeats.some(run => run.complete);
    if (active && !active.complete) return {kind:"resume",href:address(route,active.id),alreadyDone};
    if (alreadyDone)
      return {kind:"again",href:"#"+route,alreadyDone:true};
    return {kind:record.first === "started" || legacy ? "resume" : "start",href:"#"+route,alreadyDone:false};
  }
  function start(route, unit, sameOrder) {
    if (!simpleRoute.test(route)) return false;
    const record = history(route);
    const id = (record.repeats.at(-1)?.id || 0)+1;
    if (!commit(prefix+route,{...record,first:"complete",repeats:[...record.repeats,{id,unit,sameOrder,practice:sameOrder?null:ReplayPractice.makePlan(route,id)}]})) return false;
    location.assign(address(route,id,true));
    return true;
  }
  function remember(route, complete) {
    const record = history(route);
    if (!scope) {
      const first = complete || record.first === "complete" ? "complete" : "started";
      if (record.first !== first) commit(prefix+route,{...record,first});
    } else if (complete) {
      const attempt = record.repeats.find(item => item.id === scope.id);
      if (attempt && !attempt.complete) {
        attempt.complete = true;
        commit(prefix+route,record);
      }
    }
  }

  // A history/hash transition to a different exercise opens its normal
  // document before any controller can read or write the other exercise.
  function followRoute() {
    if (!input) return true;
    const route = location.hash.slice(1);
    if (scope?.route === route && history(route).repeats.some(attempt => attempt.id === scope.id)) return true;
    location.replace(address(route,null,true));
    return false;
  }
  function attempt() {
    return scope && history(scope.route).repeats.find(item => item.id === scope.id);
  }
  const plan = scope ? ReplayPractice.planFor(scope.route,attempt()) : null;
  const variants = new WeakMap();
  function order(stage) {
    if (!plan || !stage) return stage;
    if (!variants.has(stage)) variants.set(stage,ReplayPractice.apply(scope.route,stage,plan));
    return variants.get(stage);
  }
  const sourceIndex = (index,count) => ReplayPractice.sourceIndex(index,count,plan);
  const seed = value => ReplayPractice.practiceSeed(value,plan);
  const variationLabel = () => ReplayPractice.label(plan?.mode);

  function hasFinished(host) {
    if (host.querySelector(".complete, [data-stage-complete], "+specialResults)) return true;
    return [...host.querySelectorAll("h2,h3,h4")].some(node => finishedHeading.test(node.textContent.trim()));
  }

  function attach(host) {
    let route = "";
    let next;
    const completeUnit = Boolean(attempt()?.unit);
    let error = null;
    let opening = false;

    async function begin(event, selected, unit, sameOrder) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (opening) return;
      opening = true;
      let started;
      const open = () => { started = start(selected,unit,sameOrder); };
      try {
        if (typeof navigator.locks?.request === "function") await navigator.locks.request(prefix+selected,open);
        else open();
      } catch { if (started === undefined) open(); }
      if (started) return;
      opening = false;
      error ||= Object.assign(document.createElement("p"),{className:"attempt-error", role:"status"});
      error.textContent = "保存できませんでした。空き容量やブラウザーの設定を確認してください。";
      if (!error.isConnected) (host.querySelector(".attempt-finish") || host).append(error);
    }

    function update() {
      if (!route || (scope && scope.route !== location.hash.slice(1))) return;
      const complete = hasFinished(host);
      remember(route,complete);
      let finish = host.querySelector(".attempt-finish");
      if (!complete) {
        finish?.remove();
        return;
      }

      // Reuse native restart controls and their focus. Keep separate buttons
      // for look-alike problems, strategy variants and recovery activities.
      for (const button of host.querySelectorAll("button")) {
        const action = Object.values(button.dataset);
        const native = /^(?:はじめから|(?:この\s*(?:れんしゅう|ステップ)を)?\s*もう\s*[一い][度ど]|別の 問題で もう一度)/.test(button.textContent.trim());
        if ((native && (action.includes("restart") || action.includes("again") || /-(?:restart|again)$/.test(button.id)))) {
          button.dataset.newRun = route;
          button.classList.add("attempt-repeat");
        }
      }
      if (!finish) {
        finish = document.createElement("div");
        finish.className = "attempt-finish";
        const completed = history(route).repeats.filter(item => item.complete).length;
        finish.innerHTML = '<span class="attempt-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg></span><strong>'+
          (scope ? (completed+1)+"回 れんしゅう できた！" : "できたね！")+'</strong>'+
          '<button class="attempt-repeat" type="button" data-new-run="'+route+'">'+MathIcons.action("again")+'<span>もういちど</span></button>';
        if (scope) {
          const initial = document.createElement("a");
          initial.className = "quiet-button attempt-initial";
          initial.href = address(route,null,true);
          initial.textContent = "初回の きろく";
          finish.append(initial);
        }
        if (ReplayPractice.modeFor(route)) {
          const same = document.createElement("button");
          same.type = "button";
          same.className = "quiet-button attempt-same";
          same.dataset.newRun = route;
          same.dataset.sameOrder = "true";
          same.textContent = /order$/.test(ReplayPractice.modeFor(route)) ? "同じ順で" : "同じ もんだい";
          finish.append(same);
        }
        const result = host.querySelector(".complete, [data-stage-complete], #g5-checkup-results");
        const heading = [...host.querySelectorAll("h2,h3,h4")].find(node => finishedHeading.test(node.textContent.trim()));
        (result?.querySelector("h2,h3,h4") || heading || result)?.after(finish);
        if (!finish.isConnected) (result || host.querySelector(".lesson-panel") || host).append(finish);
      }
      if (next) {
        const [nextRoute] = next;
        const links = [...host.querySelectorAll('a[href="#'+nextRoute+'"]')].filter(link => link.getClientRects().length);
        if (completeUnit) for (const link of links) link.dataset.newRun = nextRoute;
        if (!links.length) {
          const onward = document.createElement("a");
          onward.href = "#"+nextRoute;
          onward.className = "primary attempt-next";
          onward.textContent = "つぎの ステップ";
          if (completeUnit) onward.dataset.newRun = nextRoute;
          finish.append(onward);
        }
      }
      const native = [...host.querySelectorAll("button[data-new-run]")].find(button => !finish.contains(button));
      // One visible replay entry. Reuse the existing location if present.
      if (native) {
        finish.querySelector(".attempt-repeat").replaceWith(native);
        if (!native.textContent.includes("別の 問題")) native.textContent = "もういちど";
      }
    }

    host.addEventListener("click",event => {
      const target = event.target.closest("[data-new-run]");
      if (target) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const sameOrder = target.dataset.sameOrder === "true" || (completeUnit && attempt()?.sameOrder === true);
        begin(event,target.dataset.newRun,target.dataset.unitRun === "true" || completeUnit,sameOrder);
      }
    },true);
    const observer = new MutationObserver(update);
    return {
      reset() {
        observer.disconnect();
        route = "";
        error = null;
      },
      watch(current, following) {
        if (!simpleRoute.test(current)) return;
        route = current;
        next = following;
        update();
        observer.observe(host,{childList:true,subtree:true});
      },
    };
  }

  return {storage,status,start,followRoute,attach,order,sourceIndex,seed,variationLabel,hasFinished,ordinal:scope?.id || 0};
})();
