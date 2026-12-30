// Hosted build only. Hydrate the static document in memory without a browser,
// external requests, or audio. A DOM shim cannot check pixels or real voices.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {JSDOM} from 'jsdom';

process.env.NODE_ENV='development';
const {window}=new JSDOM(readFileSync('dist/index.html','utf8'),{url:'https://example.invalid/'});
const {document,MutationObserver,location,localStorage}=window;
window.SVGElement.prototype.getTotalLength=()=>100;
Object.assign(globalThis,{window,document,MutationObserver,location,localStorage,
  IS_REACT_ACT_ENVIRONMENT:true,matchMedia:()=>({matches:false}),cancelAnimationFrame:()=>{}});
const {createElement,act}=await import('react');
const {hydrateRoot}=await import('react-dom/client');
const entry=readdirSync('.server').find(f=>/^ssr\.[cm]?js$/.test(f));
const {App}=await import('./.server/'+entry);
const one=(selector,root=document)=>{
  const el=root.querySelector(selector);
  assert.ok(el,'Expected '+selector);
  return el;
};
const click=selector=>act(async()=>one(selector).click());
const isActive=i=>{
  assert.equal(one('.route-row.chosen .speaker').getAttribute('aria-controls'),'commitment-'+i);
  assert.equal(one('#commitment-'+i+' .owner').getAttribute('aria-pressed'),'true');
  assert.ok(one('.cable.live').classList.contains('person-'+i));
};
const errors=[];
window.addEventListener("error",e=>errors.push(e.message));
let root;
try {
  await act(async()=>{
    root=hydrateRoot(one('#root'),createElement(App),{onRecoverableError:e=>errors.push(e.message)});
  });
  assert.deepEqual(errors,[]);
  isActive(0);
  assert.equal(document.querySelector('.case-transport,.frame-foot,.tour-steps,.alternatives,.jump-time'),null);
  await click('.hub-button');isActive(1);
  await click('#commitment-2 .tick');isActive(2);
  assert.equal(one('#commitment-2 .tick').getAttribute('aria-checked'),'true');
  await click('.speaker');isActive(0);
  await click('#commitment-2 .owner');isActive(2);
  assert.equal(one('#commitment-2 .tick').getAttribute('aria-checked'),'true');
  await click('#commitment-2 .tick');
  assert.equal(one('#commitment-2 .tick').getAttribute('aria-checked'),'false');
  await click('#commitment-1 .owner');isActive(1);
  await click('.green-key');isActive(2);
  assert.match(one('.puzzle-output').textContent,/Марк/);
  one('.sketch .draft');one('.sketch .ink-ring');one('.artist img');one('.paper-cut');one('iframe.tour-workspace');
  assert.equal(document.querySelectorAll('.sketch [data-tip]').length,5);
  for (const layout of ['.draft-wide','.draft-phone']) {
    const sheet=one('.sketch '+layout);
    assert.match(sheet.textContent,/Запуск личного кабинета/);
    assert.match(sheet.textContent,/04:53/);
  }
  assert.equal(document.querySelectorAll('.sketch [data-start]').length>24,true);
  assert.equal(document.querySelectorAll('.rail nav a').length,3);
  const key=(selector,key)=>act(async()=>one(selector).dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true})));
  const scene=s=>assert.equal(one('.studio-frame').dataset.screen,s);
  const themeIs=value=>{
    assert.equal(document.documentElement.dataset.theme,value);
    assert.equal(localStorage.getItem('recap-tone'),value);
    for(const node of document.querySelectorAll('[role="switch"]'))assert.equal(node.getAttribute('aria-checked'),String(value==='light'));
  };
  await click('.rail-menu');one('.rail[data-expanded=true]');
  await key('.rail nav a','Escape');one('.rail[data-expanded=false]');
  const frame=one('iframe');
  assert.match(frame.srcdoc,/workspace.js/);
  const demo=new JSDOM('<!doctype html><body></body>',{url:'https://example.invalid/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=demo.window;
  w.addEventListener('error',e=>errors.push(e.message));
  Object.assign(w,{structuredClone,matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),
    ResizeObserver:class {observe(){} unobserve(){} disconnect(){}},CSS:{escape:x=>x,supports:()=>false}});
  for(const name of ['scrollTo','scrollIntoView'])w.HTMLElement.prototype[name]=()=>{};
  w.HTMLMediaElement.prototype.pause=w.HTMLMediaElement.prototype.load=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
  w.eval(readFileSync('dist/workspace.js','utf8'));
  const app=s=>one(s,w.document);
  Object.defineProperty(frame,"contentWindow",{configurable:true,value:w});
  await act(async()=>frame.dispatchEvent(new window.Event("load")));
  assert.match(app('.paper').textContent,/Запуск личного кабинета/);
  await click('.rail [role=switch]');themeIs('dark');assert.ok(w.document.body.classList.contains('dark'));
  await click('.rail [role=switch]');themeIs('light');
  await click('#commitment-2 .tick');assert.equal(app('.checkTask').getAttribute('aria-checked'),'true');
  await act(async()=>app('.checkTask').click());assert.equal(one('#commitment-2 .tick').getAttribute('aria-checked'),'false');
  await act(async()=>app('.taskLine .jump').click());
  assert.match(app('.speech.highlight').textContent,/04:53МаркЯ уточню у банка/);
  await click('button[title="Итоги"]');scene('summary');
  await key('button[title="Итоги"]','ArrowRight');scene('transcript');
  assert.equal(w.document.querySelectorAll('.speech').length,8);
  await click('button[title="Проекты"]');scene('library');
  assert.equal(w.document.querySelectorAll('.archive-tile').length,3);
  app('.archive-label button').click();
  assert.equal(w.document.querySelectorAll('.archive-tile').length,4);
  app('.archive-tile[title="Продукт"]').click();
  assert.equal(app('.archive h1').textContent,'Продукт');
  assert.equal(w.document.querySelectorAll('.archive-link').length,2);
  await act(async()=>w.recap.shortcut("product"));
  assert.equal(app('.archive h1').textContent,'Продукт');
  await click('button[title="Календарь"]');scene('calendar');
  assert.equal(w.document.querySelectorAll('.ag-join').length,3);
  assert.equal(w.document.querySelectorAll('.ag-row').length,4);
  app('.ag-prev').click();assert.match(app('.ag-month').textContent,/Октябрь/);
  app('.ag-next').click();app('.ag-day[aria-label^="9 ноября"]').click();app('.ag-empty');
  app('.ag-today').click();app('.ag-manage').click();app('.sampleCalendar input').click();
  app('.ag-back').click();assert.equal(w.document.querySelectorAll('.ag-row').length,3);
  await act(async()=>app('.ag-day[aria-label^="13 ноября"]').click());
  await act(async()=>app('.ag-row').click());
  assert.match(app('.title').textContent,/Интервью/);
  await click('.tour-foot button');one('.studio-frame[data-wide=true]');
  await key('.tour-foot button','Escape');one('.studio-frame[data-wide=false]');
  delete frame.contentWindow;
  w.dispatchEvent(new w.Event('pagehide'));
  w.close();
  assert.deepEqual(errors,[]);
  assert.equal(document.querySelectorAll('#faq details').length,5);
  for (const [i,mode] of ['open','mark','paused'].entries()) {
    await click('.island-switch button:nth-child('+(i+1)+')');
    assert.equal(one('#recording img').getAttribute('src'),'/island-'+mode+'.webp');
    assert.equal(document.querySelectorAll('.island-switch [aria-pressed=true]').length,1);
  }
  assert.match(one('#install a.solid').href,/releases\/download\/v0\.8\.1\/Recap-0\.8\.1-arm64\.dmg$/);

  assert.equal(one('.rail .logo img').alt,'Recap');
  console.log('Verified hydration, participants, shared tasks, transcript, sources, folders, calendar, themes, mobile menu, fullscreen, keyboard, FAQ and download.');
} finally {
  if(root) await act(async()=>root.unmount());
  window.close();
}
