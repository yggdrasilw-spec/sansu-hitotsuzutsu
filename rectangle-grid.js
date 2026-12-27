"use strict";

const RectangleGridLesson = (() => {
  const title = "方眼に 辺を かく";
  const storage = "sansu-hitotsuzutsu-rectangle-grid-v1";
  const width = 5;
  const questions = [
    {start:[1,2], goal:[[3,2]], words:["右に 2ます"], prompt:"●から 右に 2ますの 辺を かこう。"},
    {start:[0,1], sides:[3,2], goal:[[3,1],[3,3],[0,3],[0,1]], words:["右に 3ます","下に 2ます","左に 3ます","上に 2ます"],
      prompt:"よこ 3ます、たて 2ますの 長方形を かこう。"},
    {start:[0,2], sides:[4,2], prompt:"よこ 4ます、たて 2ますの 長方形を かこう。"},
    {start:[2,2], sides:[2,2], prompt:"1つの 辺が 2ますの 正方形を かこう。"},
  ];
  const directions = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const same = (a,b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const pointText = ([x,y]) => "左から "+(x+1)+"、上から "+(y+1)+"の 点";
  const length = q => q.goal?.length || 4;

  function checkShape(q, points) {
    if (points.length !== 5 || !same(points[0],q.start) || !same(points[0],points[4])) return false;
    if (new Set(points.slice(0,4).map(String)).size !== 4) return false;
    const axes = points.slice(1).map(([x,y],i) => {
      const dx = Math.abs(x-points[i][0]), dy = Math.abs(y-points[i][1]);
      if (dx === q.sides[0] && dy === 0) return "x";
      if (dy === q.sides[1] && dx === 0) return "y";
      return "";
    });
    return axes.every((axis,i) => axis && axis !== axes[(i+1)%axes.length]);
  }

  function route(panel,say,shouldFocus) {
    const fresh = (results = []) => ({
      results, points:[], candidate:null, hint:false, usedHint:false, first:null, done:false,
    });
    let state;
    try { state = JSON.parse(LessonRuns.storage.getItem(storage)); } catch {}
    state ||= fresh();
    let notice = "";
    let gesture, suppressClick;
    const row = () => questions[state.results.length];
    const target = () => state.points.length ? row().goal[state.points.length-1] : row().start;
    const save = () => {
      try { LessonRuns.storage.setItem(storage,JSON.stringify(state)); } catch {}
    };
    const button = (id,label,attr = "",cls = "quiet-button") =>
      '<button type="button" id="rect-grid-'+id+'" class="'+cls+'" '+attr+'>'+label+'</button>';
    const pointId = ([x,y]) => "point-"+x+"-"+y;
    const segment = (a,b,cls) => '<line class="'+cls+'" x1="'+(a[0]+.5)+'" y1="'+(a[1]+.5)+
      '" x2="'+(b[0]+.5)+'" y2="'+(b[1]+.5)+'"/>';
    const rightAngle = (a,b,c) => {
      const toward = (p,i) => .2*Math.sign(p[i]-b[i]);
      const aIn = b.map((v,i)=>v+toward(a,i));
      const cIn = b.map((v,i)=>v+toward(c,i));
      const mid = b.map((v,i)=>v+toward(a,i)+toward(c,i));
      return segment(aIn,mid,"grid-right")+segment(mid,cIn,"grid-right");
    };
    const lattice = Array.from({length:width},(_,i) =>
      segment([0,i],[width-1,i],"grid-rule")+segment([i,0],[i,width-1],"grid-rule")).join("");

    function board(q) {
      const last = state.points.at(-1);
      const lines = state.points.slice(1).map((p,i)=>segment(state.points[i],p,"grid-edge")).join("");
      const canEdit = !state.done && state.points.length <= length(q);
      const ghost = canEdit && q.goal && state.hint && last ? segment(last,target(),"grid-ghost") : "";
      const preview = last && canEdit && state.candidate && !same(last,state.candidate) ?
        segment(last,state.candidate,"grid-preview") : "";
      const corners = state.done && q.goal && q.sides ? state.points.slice(0,4).map((p,i) =>
        rightAngle(state.points[(i+3)%4],p,state.points[i+1])).join("") :
        ghost && state.points.length > 1 ? rightAngle(state.points.at(-2),last,target()) : "";
      const points = Array.from({length:width*width},(_,i) => {
        const p = [i%width,Math.floor(i/width)];
        const name = pointText(p)+(same(p,q.start) ? "、はじめの 点" : "")+
          (same(p,last) ? "、今の 端" : "");
        const selected = same(p,state.candidate);
        return button(pointId(p),'<span aria-hidden="true"></span>',
          'aria-label="'+name+'" aria-pressed="'+selected+'" tabindex="'+
          (same(p,state.candidate || last || q.start) ? 0 : -1)+'"'+
          (same(p,q.start) ? " data-start" : "")+(same(p,last) ? " data-end" : "")+
          (canEdit && q.goal && state.hint && same(p,target()) ? " data-hint" : "")+
          (canEdit ? "" : " disabled"),"grid-point");
      }).join("");
      return '<div class="rect-grid-board" role="group" aria-label="方眼。矢印キーでも 点を えらべます">'+
        '<svg viewBox="0 0 5 5" aria-hidden="true">'+lattice+lines+ghost+preview+corners+'</svg>'+points+'</div>';
    }

    function render(focus = "") {
      const q = row();
      const start = !state.points.length;
      const full = q && state.points.length === length(q)+1;
      let body;
      if (!q) {
        const independent = state.results.slice(2);
        const passed = independent.filter(item=>item.first.correct).length;
        const hinted = state.results.slice(0,2).filter(item=>item.usedHint).length;
        body = '<h3 id="rect-grid-prompt" tabindex="-1">作図 おしまい</h3>'+
          '<p>れんしゅう 2問。ヒントを つかった 問題 '+hinted+'問。</p>'+
          '<p>じぶんで たしかめた 2問。はじめの 形で できた 問題 '+passed+'問。</p>'+
          button("restart","はじめから");
      } else {
        const progress = state.points.length ? "おいた 辺 "+(state.points.length-1)+" / "+length(q)+"本" :
          "まず、●の 点を えらぼう。";
        const hint = q.goal && !full && !state.done ? button("hint",state.hint ? "ガイドを とじる" : "ヒント",
          'aria-expanded="'+state.hint+'"') : "";
        const actions = state.done ? button("next",state.results.length === 1 ? "べつの 形を じぶんで" :
          state.results.length+1 === questions.length ? "きろくを みる" : "つぎの もんだい","","primary") :
          (full ? button("check","形を たしかめる","","primary") :
            button("place",start ? "ここから はじめる" : "ここまで 辺を おく",
              state.candidate ? "" : "disabled","primary"))+
          (state.points.length ? button("undo",state.points.length === 1 ? "始点を えらびなおす" : "辺を 1本 もどす") : "")+hint;
        const ready = !start && !full && !state.done;
        const step = q.goal && ready ?
          "<p>今の 点から "+q.words[state.points.length-1]+" すすんだ 点を えらぼう。</p>" : "";
        body = '<p class="carry-progress">'+(q.goal ? "れんしゅう" : "じぶんで たしかめる")+
          ' '+(state.results.length%2+1)+' / 2</p><h3 id="rect-grid-prompt" tabindex="-1">'+q.prompt+'</h3>'+
          '<p>'+progress+'</p>'+step+board(q)+
          (ready ? '<p class="rect-grid-trace-instruction">今の 端から 点まで なぞれるよ。</p>' : '')+
          (state.done && q.goal && q.sides ? '<p>4つの かどは 直角。よこは '+q.sides[0]+
            'ます、たては '+q.sides[1]+'ます。</p>' : '')+'<div class="rect-grid-controls">'+actions+'</div>'+
          '<p id="rect-grid-status" class="carry-status" role="status">'+notice+'</p>';
      }
      panel.innerHTML = '<a class="back-link" href="#rectangle">れんしゅうを えらぶ</a>'+
        '<h2 id="stage-title" tabindex="-1">'+title+'</h2>'+body;
      if (focus) panel.querySelector("#"+(focus === "stage-title" ? focus : "rect-grid-"+focus))?.focus();
    }

    function place(q) {
      const last = state.points.at(-1);
      if (!state.candidate || same(state.candidate,last)) return "端の 点とは べつの 点を えらぼう。";
      if (!last && !same(state.candidate,q.start)) return "●を はじめの 点に しよう。";
      if (q.goal && !same(state.candidate,target())) {
        const end = target();
        return (last[0] === end[0] ? state.candidate[0] !== last[0] : state.candidate[1] !== last[1]) ?
          "今の 点から すすむ 向きを みよう。" : "点から 点までの ますを かぞえよう。";
      }
      state.points.push(state.candidate);
      state.candidate = null;
      state.hint = false;
      return !last ? "ここが はじめの 点。" : "";
    }

    function commitPoint() {
      const q = row();
      notice = place(q);
      const focus = state.candidate ? "place" :
        state.points.length === length(q)+1 ? "check" : pointId(state.points.at(-1));
      save();
      render(focus);
      if (notice) say(notice);
    }

    function hitPoint(event,board) {
      const bounds = board.getBoundingClientRect();
      const x = (event.clientX-bounds.left)/bounds.width;
      const y = (event.clientY-bounds.top)/bounds.height;
      return x >= 0 && x < 1 && y >= 0 && y < 1 ? [Math.floor(x*width),Math.floor(y*width)] : null;
    }

    panel.addEventListener("pointerdown",event=>{
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      const end = event.target.closest(".grid-point[data-end]:enabled");
      if (!end) return;
      gesture = {
        id:event.pointerId, board:end.closest(".rect-grid-board"), start:state.points.at(-1),
        x:event.clientX, y:event.clientY, line:null,
      };
      end.setPointerCapture(event.pointerId);
    });
    panel.addEventListener("pointermove",event=>{
      if (gesture?.id !== event.pointerId) return;
      const {board,start,x,y} = gesture;
      if (!gesture.line) {
        if (Math.hypot(event.clientX-x,event.clientY-y) < 8) return;
        const svg = board.querySelector("svg");
        svg.insertAdjacentHTML("beforeend",segment(start,start,"grid-preview grid-trace-preview"));
        gesture.line = svg.lastElementChild;
        board.classList.add("grid-tracing");
      }
      const end = hitPoint(event,board);
      gesture.line.style.visibility = end ? "" : "hidden";
      if (end) {
        gesture.line.setAttribute("x2",end[0]+.5);
        gesture.line.setAttribute("y2",end[1]+.5);
      }
    });
    function finishGesture(event) {
      if (gesture?.id !== event.pointerId) return;
      const {board,start,line} = gesture;
      gesture = null;
      if (!line) return;
      line.remove();
      board.classList.remove("grid-tracing");
      suppressClick = true;
      if (event.type !== "pointerup") return;
      const end = hitPoint(event,board);
      if (!end || same(start,end)) return;
      state.candidate = end;
      commitPoint();
    }
    panel.addEventListener("pointerup",finishGesture);
    panel.addEventListener("pointercancel",finishGesture);
    panel.addEventListener("lostpointercapture",finishGesture);

    function select(p) {
      notice = "";
      state.candidate = p;
      save();
      render(pointId(p));
    }

    panel.addEventListener("keydown",event=>{
      const control = event.target.closest(".grid-point");
      const movement = directions[event.key];
      if (!control || !movement) return;
      event.preventDefault();
      const here = control.id.split("-").slice(-2).map(Number);
      const p = here.map((value,i)=>Math.min(width-1,Math.max(0,value+movement[i])));
      select(p);
    });
    panel.addEventListener("click",event=>{
      if (suppressClick && event.detail > 0) {
        suppressClick = false;
        return;
      }
      const control = event.target.closest("button");
      if (!control) return;
      const action = control.id.slice("rect-grid-".length);
      const q = row();
      let focus = action;
      notice = "";
      if (action.startsWith("point-")) { select(action.split("-").slice(-2).map(Number)); return; }
      switch (action) {
        case "place": commitPoint(); return;
        case "undo":
          state.points.pop();
          state.candidate = null;
          state.hint = false;
          focus = pointId(state.points.at(-1) || q.start);
          break;
        case "hint":
          state.hint = !state.hint;
          state.usedHint ||= state.hint;
          notice = state.hint ? "点と 点を つなぐ ガイドが でたよ。" : "";
          break;
        case "check": {
          const correct = !!q.goal || checkShape(q,state.points);
          if (!q.goal) state.first ??= {correct, points:state.points.slice()};
          state.done = !!correct;
          notice = correct ? "できたね。" : "長さと 形を もういちど たしかめよう。";
          if (correct) focus = "next";
          break;
        }
        case "next":
          state = fresh([...state.results,{usedHint:state.usedHint,first:state.first}]);
          focus = "prompt";
          break;
        case "restart":
          state = fresh();
          focus = "prompt";
          break;
        default: return;
      }
      save();
      render(focus);
      if (notice) say(notice);
      else if (focus === "prompt") say(row()?.prompt || "作図 おしまい。");
    });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(row()?.prompt || "作図 おしまい。");
  }

  return {title,route,checkShape,questions};
})();

if (typeof module !== "undefined") module.exports = RectangleGridLesson;
