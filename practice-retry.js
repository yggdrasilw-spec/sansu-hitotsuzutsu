"use strict";

const SansuPractice = (() => {
  // Keep the original attempt separate from all subsequent practice results.
  function miss(state, issue) {
    state.recovery ??= {firstIssue:issue,issue,mode:"offer",round:0,practice:0};
    state.recovery.issue = issue;
    if (state.recovery.mode === "retry") state.recovery.mode = "offer";
  }

  function advance(recovery) {
    if (recovery.mode === "offer") return {...recovery,mode:"practice",round:recovery.round+1};
    return {...recovery,mode:"retry",practice:recovery.practice+1};
  }

  function outcome(recovery) {
    return recovery ? {firstIssue:recovery.firstIssue,practice:recovery.practice,retryIndependent:recovery.mode === "retry"} : {};
  }

  function summary(results) {
    const supported = results.filter(result => result.practice > 0).length;
    const independent = results.filter(result => result.retryIndependent).length;
    return supported ? '<p>練習できた 問題は '+supported+'問。別の 問題で 自分で できたのは '+independent+'問。</p>' : "";
  }

  function variation(recovery) {
    return 1+(2*(recovery.round-1)+Number(recovery.mode!=="practice"))%7;
  }

  function showAttempt(attempt) {
    if (!attempt) return "";
    const text = String(attempt).replace(/[&<>]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[char]));
    return '<p data-read-question>あなたの 答え　'+text+'</p>';
  }

  return {miss,advance,outcome,summary,variation,showAttempt};
})();
