const {test} = require("node:test");
const assert = require("node:assert/strict");
const {stages, target, preferredPair, pairChoice, operationIssue, answerIssue, work, confirmationRow} = require("../strategy-data.js");

test("each original exercise requires a valid method and preserves every amount", () => {
  const expressions = new Set();
  assert.equal(stages.length,7);
  for (const stage of stages) {
    for (const q of stage.rows) {
      const identity = JSON.stringify([q.kind,[...q.numbers].sort((a,b) => a-b)]);
      assert.ok(!expressions.has(identity));
      expressions.add(identity);
      const pair = q.kind === "pair";
      const choice = pair ? preferredPair(q) : target(q);
      assert.equal(operationIssue(q,choice),"");
      const result = work(q,choice);
      if (pair) {
        assert.equal(result.middle%10,0);
        assert.equal(result.end,q.numbers.reduce((a,b) => a+b));
      } else {
        assert.equal(result.rest+result.used,q.numbers[1]);
        assert.equal(result.end,q.kind === "sub" ? q.numbers[0]-q.numbers[1] : q.numbers[0]+q.numbers[1]);
        assert.equal(q.bridge ? result.middle%10 : result.used%10,0);
      }
      const fields = [result.middle,result.rest,result.end].map(String);
      if (stage.solo) fields.unshift(pair ? result.first.join("＋") : String(choice));
      assert.equal(answerIssue(q,fields,!!stage.solo,choice),"");
      const fullWidth = fields.join("、").replace(/[0-9]/g,d => String.fromCharCode(d.charCodeAt(0)+0xfee0));
      assert.equal(answerIssue(q,[fullWidth,...fields.slice(1).map(()=>"")],!!stage.solo,choice),"");
      fields[fields.length-2] = String(result.rest+1);
      assert.equal(answerIssue(q,fields,!!stage.solo,choice),"rest");
    }
  }
  assert.equal(expressions.size,24);
});

test("first grouping and its new confirmation use distinct neighboring pairs that make a ten",()=>{
  const seen=new Set(stages.flatMap(stage=>stage.rows.filter(q=>q.kind==="pair").map(q=>q.numbers.slice().sort((a,b)=>a-b).join("+"))));
  for(const q of stages[0].rows){
    const fresh=confirmationRow(q);
    const key=fresh.numbers.slice().sort((a,b)=>a-b).join("+");
    assert.ok(!seen.has(key));
    seen.add(key);
    for(const item of [q,fresh]){
      const group=preferredPair(item);
      assert.equal(group[1]-group[0],1);
      const w=work(item,group);
      assert.equal(w.first.reduce((sum,n)=>sum+n%10,0),10);
      assert.equal(w.middle+w.rest,item.numbers.reduce((sum,n)=>sum+n,0));
    }
  }
});

test("moving a distant addend and independent practice preserve all three quantities",()=>{
  const key=q=>q.numbers.slice().sort((a,b)=>a-b).join("+");
  const used=new Set(stages.flatMap(stage=>stage.rows.filter(q=>q.kind==="pair").flatMap(q=>
    q.confirmation&&stage===stages[0]?[key(q),key(confirmationRow(q))]:[key(q)])));
  for(const q of stages[1].rows){
    const fresh=confirmationRow(q), identity=key(fresh);
    assert.ok(!used.has(identity));
    used.add(identity);
    for(const item of [q,fresh]){
      assert.deepEqual(preferredPair(item),[0,2]);
      const [a,b,c]=item.numbers;
      assert.equal((a+c)%10,0);
      assert.equal((a+c)+b,a+b+c);
    }
  }
});

test("taking the ones first reaches a ten and preserves the rest of the subtraction",()=>{
  const fingerprint=q=>q.kind+":"+q.numbers.join(",");
  const seen=new Set(stages.flatMap(stage=>stage.rows.map(fingerprint)));
  for(const q of stages[5].rows){
    const fresh=confirmationRow(q);
    assert.ok(!seen.has(fingerprint(fresh)));
    seen.add(fingerprint(fresh));
    for(const item of [q,fresh]){
      const [a,b]=item.numbers, chosen=target(item), result=work(item,chosen);
      assert.equal(item.kind,"sub");
      assert.equal(chosen,a%10);
      assert.ok(chosen>0&&b>chosen);
      assert.equal(result.middle%10,0);
      assert.equal(result.rest+chosen,b);
      assert.equal(result.middle-result.rest,a-b);
      assert.equal(answerIssue(item,[chosen,result.middle,result.rest,a-b],true,0),"");
    }
  }
});

test("different valid orders are accepted, skipped or repeated terms do not count", () => {
  const q = stages[6].rows[1];
  for (const [pair,middle,rest] of [["３０＋２０","５０","４０"],["40、30","70","20"],["20 40","60","30"]]) {
    assert.equal(answerIssue(q,[pair,middle,rest,"90"],true,[]),"");
  }
  assert.deepEqual(pairChoice(q,"20＋20"),[]);
  assert.equal(answerIssue(q,["20＋20","40","50","90"],true,[]),"method");
  assert.equal(answerIssue(q,["","50","40","90"],true,[]),"blank");
});

test("reaching a ten, omitting the rest, and reversing subtraction are distinct errors", () => {
  const q = stages[5].rows[0];
  const done = work(q,7);
  assert.equal(operationIssue(q,0),"divide");
  assert.equal(operationIssue(q,8),"bridge");
  assert.equal(answerIssue(q,["39","12","28"],false,7),"middle");
  assert.equal(answerIssue(q,["40","19","28"],false,7),"rest");
  assert.equal(answerIssue(q,["40","12",String(done.middle+done.rest)],false,7),"direction");
  assert.equal(answerIssue(q,["40","12","40-12"],false,7),"number");
  assert.equal(answerIssue(q,["40","12","28"],false,7),"");
});

test("each independent strategy has two different practice problems with the same operation", () => {
  const {stages,practiceRows,target,preferredPair,operationIssue,work} = require("../strategy-data.js");
  const signature = q => [q.kind,...(q.kind==="pair"?[...q.numbers].sort((a,b)=>a-b):q.numbers)].join(":");
  const original = new Set(stages.flatMap(s=>s.rows).map(signature));
  const seen = new Set();
  for (const source of stages.at(-1).rows) {
    const rows = practiceRows(source);
    assert.equal(rows.length,2);
    for (const q of rows) {
      assert.equal(q.kind,source.kind);
      assert.equal(q.bridge,source.bridge);
      assert.equal(q.tens,source.tens);
      assert.ok(!original.has(signature(q))&&!seen.has(signature(q)));
      seen.add(signature(q));
      const choice = q.kind==="pair"?preferredPair(q):target(q);
      assert.equal(operationIssue(q,choice),"");
      const expected = q.kind==="sub"?q.numbers[0]-q.numbers[1]:q.numbers.reduce((a,b)=>a+b,0);
      assert.equal(work(q,choice).end,expected);
    }
  }
});
