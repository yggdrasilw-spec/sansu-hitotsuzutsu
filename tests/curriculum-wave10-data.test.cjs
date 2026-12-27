"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const geometry = require("../g5-treatment-data.js");
const foundation = require("../foundation-operations-data.js");
const {correct, draft} = require("../foundation-operations.js");

test("all six quadrilateral challenges cover their outline with congruent, non-overlapping tiles", () => {
  const seen = new Set();
  const vector = ([x,y],[u,v]) => [u-x,v-y];
  const cross = ([x,y],[u,v]) => x*v-y*u;
  const dot = ([x,y],[u,v]) => x*u+y*v;
  for (const [stageNumber,stage] of geometry.units["g4-tile"].stages.entries()) {
    assert.deepEqual(stage.rows.map(row=>row.shapeName),["台形","平行四辺形","ひし形"]);
    for (const row of stage.rows) {
      const edges=row.shape.map((p,i)=>vector(p,row.shape[(i+1)%4]));
      const parallel = [cross(edges[0],edges[2]),cross(edges[1],edges[3])].filter(value=>value===0);
      assert.equal(parallel.length,row.shapeName==="台形"?1:2);
      if(row.shapeName!=="台形"){
        const lengths=new Set(edges.map(edge=>dot(edge,edge)));
        assert.equal(lengths.size,row.shapeName==="ひし形"?1:2);
        assert.notEqual(dot(edges[0],edges[1]),0);
      }
      const key=JSON.stringify(row.shape);
      assert.ok(!seen.has(key));
      seen.add(key);
      assert.equal(row.seeded>=0,stageNumber===0);
      const outline=row.outline;
      const winding=Math.sign(cross(vector(outline[0],outline[1]),vector(outline[1],outline[2])));
      for(const [i,piece] of row.pieces.entries()){
        assert.equal(geometry.area2(piece),geometry.area2(row.shape));
        for(const point of piece){
          assert.ok(outline.every((p,j)=>winding*cross(vector(p,outline[(j+1)%4]),vector(p,point))>=0));
        }
        assert.ok(row.pieces.slice(0,i).every(other=>!geometry.overlaps(piece,other)));
        const {angle}=row.pockets[i];
        assert.equal(geometry.tileIssue(row,[],i,angle),"");
        assert.notEqual(geometry.tileIssue(row,[],i,180-angle),"");
        assert.equal(geometry.tileIssue(row,[i],i,angle),"occupied");
      }
      assert.equal(row.pieces.reduce((sum,piece)=>sum+geometry.area2(piece),0),geometry.area2(outline));
    }
  }
});

test("equal sharing requires distributing the entire set equally and reporting the share", () => {
  for(const q of foundation["share-equally"].items){
    const d=draft(q), each=q.total/q.trays;
    assert.ok(Number.isInteger(each));
    d.answers.each=String(each);
    assert.equal(correct(q,d),false);
    d.trays.fill(each);
    assert.equal(correct(q,d),true);
    d.trays[0]++;
    d.trays[1]--;
    assert.equal(correct(q,d),false);
    d.trays.fill(each);
    d.answers.each=String(each-1);
    assert.equal(correct(q,d),false);
  }
});

test("relative position checks both placing an object and describing another on all three axes", () => {
  const items=foundation["relative-place"].items;
  assert.deepEqual([...new Set(items.map(q=>q.axis))],[0,1,2]);
  for(const q of items){
    assert.notEqual(q.put,q.other);
    const d=draft(q);
    d.answers.place=String(q.put);
    assert.equal(correct(q,d),false);
    d.answers.read=String(q.other);
    assert.equal(correct(q,d),true);
    d.answers.place=String(q.other);
    assert.equal(correct(q,d),false);
  }
});
