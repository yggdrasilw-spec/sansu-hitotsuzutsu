"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../g5-treatment-data");

test("all 1000 exact thousandths agree in decimal, walk notation and percent",()=>{
  for(let n=0;n<1000;n++) {
    const expected=String(n).padStart(3,"0").split("").map(Number);
    const digits={kind:"digits",milli:n}, percent={kind:"percent",milli:n};
    assert.deepEqual(data.digits(n),expected);
    assert.equal(data.asWalk(n),expected[0]+"割"+expected[1]+"分"+expected[2]+"厘");
    assert.equal(data.asDecimal(n),(n/1000).toFixed(3));
    assert.equal(data.asPercent(n),(n/10).toFixed(1));
    assert.equal(data.rateIssue(digits,expected.map(String),""),"");
    assert.equal(data.rateIssue(percent,[],(n/10).toFixed(3)+"％"),"");
    assert.equal(data.rateIssue(percent,[],((n+1)%1000/10).toFixed(1)),"percent-scale");
    for(let i=0;i<3;i++){
      const wrong=expected.map((digit,j)=>String(j===i?(digit+1)%10:digit));
      assert.equal(data.rateIssue(digits,wrong,""),["wari","bu","rin"][i]);
    }
  }
  assert.equal(data.rateIssue({kind:"digits",milli:62},["０","６","２"],""),"");
  assert.equal(data.rateIssue({kind:"percent",milli:509},[],"５０．９％"),"");
  assert.equal(data.rateIssue({kind:"percent",milli:509},[],"50.9%%"),"percent-format");
  assert.equal(data.rateIssue({kind:"percent",milli:509},[],"0.509"),"percent-scale");
});

test("both shapes cover the outline once with four congruent pieces and unique angle per pin",()=>{
  const stages=data.units["g5-tile"].stages;
  function inside(poly,[x,y]){
    let count=0;
    for(let i=0;i<poly.length;i++){
      const [a,b]=poly[i], [c,d]=poly[(i+1)%poly.length];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a) count++;
    }
    return count%2;
  }
  const signature=poly=>poly.map(([x,y],i)=>{
    const [u,v]=poly[(i+1)%poly.length];
    return (x-u)**2+(y-v)**2;
  }).sort((a,b)=>a-b);
  for(const q of stages.flatMap(s=>s.rows)){
    assert.equal(q.pieces.length,4);
    for(const [i,piece] of q.pieces.entries()){
      assert.deepEqual(signature(piece),signature(q.shape));
      assert.equal(data.tileIssue(q,[],i,q.pockets[i].angle),"");
      assert.notEqual(data.tileIssue(q,[],i,180-q.pockets[i].angle),"");
      assert.equal(data.tileIssue(q,[i],i,q.pockets[i].angle),"occupied");
      assert.ok(q.pieces.filter((_,j)=>j!==i).every(other=>!data.overlaps(piece,other)));
    }
    assert.equal(q.pieces.reduce((sum,piece)=>sum+data.area2(piece),0),data.area2(q.outline));
    for(let x=0.061;x<19;x+=0.25)for(let y=0.127;y<10;y+=0.25){
      const point=[x,y];
      assert.equal(q.pieces.reduce((sum,piece)=>sum+inside(piece,point),0),inside(q.outline,point),q.id);
    }
    const corners=q.outline.filter(([x,y],i)=>{
      const [a,b]=q.outline[(i+1)%4], [c,d]=q.outline[(i+3)%4];
      return (a-x)*(c-x)+(b-y)*(d-y)===0;
    }).length;
    assert.equal(corners,q.kind==="rectangle"?4:0);
  }
  assert.notDeepEqual(signature(stages[0].rows[0].shape),signature(stages[1].rows[0].shape));
  assert.notDeepEqual(signature(stages[0].rows[1].shape),signature(stages[1].rows[1].shape));
});

test("all independent prompts are new and include both directions and omitted zero units",()=>{
  const [guided,solo]=data.units["g5-wari"].stages;
  assert.ok(solo.independent);
  const rows=[...guided.rows,...solo.rows];
  assert.equal(new Set(rows.map(q=>q.milli)).size,rows.length);
  assert.equal(new Set(rows.map(q=>q.id)).size,rows.length);
  assert.ok(solo.rows.some(q=>q.kind==="percent"&&data.digits(q.milli)[1]===0));
  assert.ok(solo.rows.some(q=>q.kind==="digits"&&data.digits(q.milli)[0]===0));
});
