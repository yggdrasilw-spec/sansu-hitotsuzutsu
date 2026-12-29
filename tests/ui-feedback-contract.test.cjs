"use strict";

const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {test} = require("node:test");

test("practice entry has one official education feedback mount and loader", () => {
  const html = readFileSync(join(__dirname,"../index.html"),"utf8");
  const ids = [...html.matchAll(/\bdata-edu-feedback\s*=\s*["']([^"']+)["']/g)].map(match=>match[1]);
  assert.deepEqual(ids,["sansu-hitotsuzutsu"]);
  const loaders = html.match(/<script\b[^>]*\bdata-edu-feedback-loader(?:[\s=>])[^>]*>/g) || [];
  assert.equal(loaders.length,1);
  assert.match(loaders[0],/\bsrc=["']https:\/\/yggdrasilw-spec\.github\.io\/sonohoka\/edu-feedback\/v1\/feedback\.mjs["']/);
});
