const { readFileSync } = require('node:fs');
const { runInThisContext } = require('node:vm');

module.exports = function loadWithStubs(filename, stubs) {
  const exports = {};
  const load = runInThisContext(
    '(function (require, module, exports) {\n' + readFileSync(filename, 'utf8') + '\n})',
    { filename },
  );
  const module = { exports };
  load((id) => Object.hasOwn(stubs, id) ? stubs[id] : require(id), module, exports);
  return module.exports;
};
