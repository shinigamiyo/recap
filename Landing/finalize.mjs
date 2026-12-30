import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const entry = readdirSync('.server').find(f=>/^ssr\.[cm]?js$/.test(f));
const {render} = await import('./.server/'+entry);
const skeleton = readFileSync('dist/index.html','utf8');
const view=render();
for (const term of ['id="inside"', 'id="demo"', 'id="faq"', 'ink-stage', 'Запуск личного кабинета', 'Пример встречи', 'Илья', 'Денис', 'Марк', '04:53', 'tour-workspace', 'Внутри Recap']) {
  assert.ok(view.includes(term),'Not found: '+term);
}
for (const [,anchor] of view.matchAll(/href="#([^"]+)"/g)) assert.ok(view.includes('id="'+anchor+'"'),'Missing '+anchor);
for (const [pattern,expected] of [[/class="speaker"/g,3],[/class="commitment"/g,3],[/role="checkbox"/g,3],[/role="radio"/g,4]]) {
  assert.equal((view.match(pattern)||[]).length,expected,pattern.source);
}
assert.doesNotMatch(view.replace(/(href|class)="[^"]*"/g,""),/\bShini\b|\bStudio\b(?! 0\.8\.0)|\/shini\.svg|альтернативы|Варианты сайта/i);
assert.match(skeleton,/<div id="root"><\/div>/);
writeFileSync('dist/index.html',skeleton.replace('<div id="root"></div>',()=>'<div id="root">'+view+'</div>'));
