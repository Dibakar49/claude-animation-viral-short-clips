const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("../templates/node_modules/typescript");
const {createRequire} = require("node:module");
function load(file) {
  const path = require.resolve("../templates/src/insta-short-ai/core/" + file);
  const {outputText} = ts.transpileModule(fs.readFileSync(path,"utf8"), {
    compilerOptions: {target: ts.ScriptTarget.ES2018, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}
  });
  const api = {};
  new Function("exports","require",outputText)(api,createRequire(path));
  return api;
}
const {reactionAt, RouteTrace, settle, focusTransform} = load("editorial.tsx");
assert.deepEqual([-1,0,.5,1,2].map(settle),[0,0,.5,1,1]);
assert.ok(reactionAt(.95,1,-1).look<0);
assert.equal(Math.abs(reactionAt(.95,1,-1).headYaw),0);
assert.equal(focusTransform(.9,.1,1),"translate(0%,0%) scale(1)");
const route = RouteTrace({points:[[0,0],[0,0],[3,0],[3,7]],progress:.5});
assert.equal(route.props.children[0].props.points,"0,0 3,0 3,2");
const {poseAt} = load("rig.ts");
const beats = [{t:0,dur:1,move:"PUSH"},{t:.6,dur:1,move:"PULL"}];
const at = t => poseAt({pos:[0,1,4],look:[0,1,0],fov:48},beats,0,t);
assert.ok(Math.abs(at(.5999).pos[2]-at(.6001).pos[2])<.00001);
assert.deepEqual(at(.3),at(.3));
