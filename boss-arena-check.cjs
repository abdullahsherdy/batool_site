const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
assert(fs.existsSync('sixth_task_plus.html'), 'Boss Arena lesson must exist');
const html = fs.readFileSync('sixth_task_plus.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ctx = vm.createContext({});
vm.runInContext(script.slice(0, script.indexOf('const $=')) + '\n' + script.match(/function norm\(s\)\{[^\n]+/)[0] + '\n' + 'let i=0,wrong=0,hints=0;\n' + script.match(/function worth\(\)\{[^\n]+/)[0], ctx);
const run = s => vm.runInContext(s, ctx);
assert.equal(run('Q.length'), 20);
assert.equal(run('Q.reduce((sum,q,k)=>{i=k;return sum+worth()},0)'), 63);
for (const [w,h,want] of [[0,0,6],[1,0,4],[0,1,4],[0,2,2],[2,0,2],[1,1,4]]) {
  assert.equal(run(`i=19;wrong=${w};hints=${h};worth()`),want);
}
for (const [q,answers] of [[2,['12']],[5,['Code Cadet','cadet']],[12,['n >= 10 and n <= 20','n <= 20 and n >= 10','10 <= n <= 20']],[13,['n % 2 == 0 and n > 100','n > 100 and n % 2 == 0']],[15,['age >= 13 and has_card','age >= 13 and has_card == True','has_card and age >= 13','has_card == True and age >= 13']],[19,['A B','a, b','ab','A\nB']]]) {
  for (const answer of answers) assert(run(`Q[${q}].ans.map(norm).includes(norm(${JSON.stringify(answer)}))`), answer);
}
assert(!run('Q[12].ans.map(norm).includes(norm("n >= 10 or n <= 20"))'));
console.log('Boss Arena: maximum score, hint penalties, and typed variants passed');
