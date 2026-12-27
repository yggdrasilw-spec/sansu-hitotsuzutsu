"use strict";

const SansuPractice = (() => {
  // Keep the original attempt separate from all subsequent practice results.
  function miss(state, issue) {
    state.recovery ??= {firstIssue:issue,issue,mode:"offer",round:0,practice:0};
    state.recovery.issue = issue;
    if (state.recovery.mode === "retry") state.recovery.mode = "offer";
  }

  const pool = [1,2,3,4,5,6,7];

  function keysAt(keyAt, count, offsets) {
    return offsets.slice(0,count).map(keyAt);
  }

  function previouslySeen(rows, results, history, identify, variant, offsets=pool) {
    const originals = rows.slice(0,results.length+1).map(identify);
    const visits = results.flatMap((result,index) => result.visits ??
      keysAt(offset=>identify(variant(rows[index],offset)),2*(result.practice || 0),offsets));
    return [...new Set([...history,...originals,...visits])];
  }

  function lessonHistory(stages, saved, index, state, identify, variant, offsets=pool) {
    return [...new Set(stages.flatMap((stage,i)=>{
      const record = i===index ? state : saved[i];
      if (!record) return [];
      const candidate = (original,offset)=>variant(stage,original,offset);
      const known = previouslySeen(stage.rows,record.results,record.seen || [],identify,candidate,offsets);
      if (i===index || !record.recovery?.round) return known;
      const original = stage.rows[record.results.length];
      const recovery = restore(record.recovery,offset=>identify(candidate(original,offset)),known,offsets);
      return [...known,...recovery.visits];
    }))];
  }

  // Older saves stored the round, but not which variant was displayed.
  function restore(recovery, keyAt, previouslySeen, offsets=pool) {
    if (!recovery || recovery.offset!==undefined) return recovery;
    if (!recovery.round) return recovery.firstAttempt===undefined && recovery.attempt!==undefined ?
      {...recovery,firstAttempt:recovery.attempt} : recovery;
    const offset = offsets[cycleIndex(recovery)%offsets.length];
    const count = 2*(recovery.round-1)+Number(recovery.mode!=="practice");
    const visits = keysAt(keyAt,count,offsets);
    const selected = keyAt(offset);
    const firstAttempt = recovery.firstAttempt ?? (recovery.round===1 && recovery.mode!=="offer" ? recovery.attempt : null);
    return {...recovery,offset,firstAttempt,repeated:previouslySeen.includes(selected) || visits.includes(selected),
      visits:[...new Set([...visits,selected])]};
  }

  function advance(recovery, keyAt, previouslySeen=[], offsets=pool) {
    const next = recovery.mode === "offer" ? {...recovery,mode:"practice",round:recovery.round+1} :
      {...recovery,mode:"retry",practice:recovery.practice+1};
    if (!keyAt) return next;
    const start = cycleIndex(next)%offsets.length;
    const preferred = offsets[start];
    const order = [...offsets.slice(start),...offsets.slice(0,start)];
    const visits = new Set(recovery.visits);
    const seen = new Set([...previouslySeen,...visits]);
    const freshOffset = order.find(offset=>!seen.has(keyAt(offset)));
    const latest = recovery.round ? keyAt(variation(recovery)) : null;
    const offset = freshOffset ?? order.find(value=>keyAt(value)!==latest) ?? preferred;
    visits.add(keyAt(offset));
    return {...next,offset,visits:[...visits],repeated:freshOffset===undefined};
  }

  function outcome(recovery) {
    if (!recovery) return {};
    const result = {firstIssue:recovery.firstIssue,practice:recovery.practice,
      retryIndependent:recovery.mode === "retry" && !recovery.repeated};
    if (recovery.visits) {
      result.visits = recovery.visits;
      result.reviewIndependent = recovery.mode === "retry" && recovery.repeated;
      if (recovery.firstAttempt!=null) result.firstAttempt = recovery.firstAttempt;
    }
    return result;
  }

  function summary(results) {
    const supported = results.filter(result => result.practice > 0).length;
    const independent = results.filter(result => result.retryIndependent).length;
    const reviewed = results.filter(result => result.reviewIndependent).length;
    return (supported ? '<p>練習できた 問題は '+supported+'問。別の 問題で 自分で できたのは '+independent+'問。</p>' : "")+
      (reviewed ? '<p>前に 解いた 問題を 自分で やり直せたのは '+reviewed+'問。</p>' : "");
  }

  const cycleIndex = recovery => 2*(recovery.round-1)+Number(recovery.mode!=="practice");
  const variation = recovery => recovery.offset ?? pool[cycleIndex(recovery)%pool.length];

  function showAttempt(attempt) {
    if (!attempt) return "";
    const text = String(attempt).replace(/[&<>]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[char]));
    return '<p data-read-question>あなたの 答え　'+text+'</p>';
  }

  return {miss,advance,outcome,summary,variation,showAttempt,lessonHistory,previouslySeen,restore};
})();
