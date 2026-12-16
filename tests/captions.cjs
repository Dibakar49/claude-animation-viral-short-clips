const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('../templates/node_modules/typescript');
const {createRequire} = require('node:module');
const file = require.resolve('../templates/src/insta-short-ai/core/captions.tsx');
const {outputText} = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: {target: ts.ScriptTarget.ES2018, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX},
});
const api = {};
new Function('exports', 'require', outputText)(api, createRequire(file));
const chunks = (a, b) => api.makeChunks([[a, 0, 1], [b, 1, 2]], 3);
assert.equal(chunks('आज।', 'कल').length, 2);
assert.equal(chunks('विश्वविद्यालय', 'है').length, 2);
assert.equal(chunks('आज', 'भी').length, 1);
assert.equal(chunks('Hi', 'you').length, 1);
const caption = api.Captions({chunks: chunks('आज', 'भी'), t: 0, accent: new Set(['भी']), accentColor: 'red'});
assert.deepEqual(caption.props.children.map(word => word.props.style.color), ['#ffffff', 'red']);
