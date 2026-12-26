"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { skills, entry, title } = require("../review-one.js");
const { steps, exerciseSteps, dbUrl } = require("../db-links.js");

test("grade one review links each skill to supported existing exercises", () => {
  const byRoute = new Map(exerciseSteps.map(([route, , ...topics]) => [route, topics]));
  const keys = skills.map(([key]) => key);
  assert.equal(keys.length, 22);
  assert.equal(new Set(keys).size, keys.length);
  for (const [key, area, label, check, ...practice] of skills) {
    assert.match(key, /^[a-z]+$/);
    assert.ok(area && label && practice.length);
    const targets = [check, ...practice];
    assert.equal(new Set(targets).size, targets.length);
    for (const route of targets) {
      assert.ok(byRoute.has(route), route);
      assert.equal(route.split("/")[0], check.split("/")[0], key);
    }
  }

  const aliases = steps.filter(([route]) => route.startsWith("review-one/") && !byRoute.has(route));
  assert.equal(aliases.length, 1);
  const [[route, label, ...topics]] = aliases;
  assert.equal(route, entry);
  assert.equal(label, title);
  for (const topic of topics) {
    assert.ok(skills.some(([, , , check]) => byRoute.get(check).includes(topic)), topic);
    assert.equal(new URL(dbUrl(entry, topic)).searchParams.get("topic"), topic);
  }
});

test("mixed review rotates three skill types and uses distinct presentations", () => {
  const { mixedSets } = require("../review-one.js");
  const seen = new Set();
  for (const items of mixedSets) {
    assert.deepEqual(items.map(q => q.kind).sort(), ["count","join","length"]);
    for (const q of items) {
      const key = [q.kind,q.a,q.b].join("/");
      assert.ok(!seen.has(key));
      seen.add(key);
      const computed = q.kind==="length" ? q.a===q.b?"same":q.a>q.b?"top":"bottom" : q.a+q.b;
      assert.equal(q.answer, computed);
      assert.equal(new Set(q.options).size, 3);
      assert.ok(q.options.includes(computed));
    }
  }
  const joins = mixedSets.flat().filter(q => q.kind==="join");
  assert.deepEqual(new Set(joins.map(q=>q.layout)),new Set(["story","formula"]));
});
