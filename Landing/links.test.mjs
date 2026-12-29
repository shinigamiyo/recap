// Hosted build only. Hydrate the static document in memory without a browser,
// external requests, or audio. A DOM shim cannot check pixels or real voices.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {JSDOM} from 'jsdom';

process.env.NODE_ENV='development';
const {window}=new JSDOM(readFileSync('dist/index.html','utf8'),{url:'https://example.invalid/'});
const {document,MutationObserver,location,localStorage}=window;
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
  one('.sketch .draft');one('.sketch .ink-ring');one('.artist img');one('.paper-cut');one('.source-pin .sd-ink');
  assert.equal(document.querySelectorAll('.sketch [data-tip]').length,5);
  for (const layout of ['.draft-wide','.draft-phone']) {
    const sheet=one('.sketch '+layout);
    assert.match(sheet.textContent,/Запуск личного кабинета/);
    assert.match(sheet.textContent,/04:53/);
  }
  assert.equal(document.querySelectorAll('.sketch [data-start]').length>24,true);
  assert.equal(document.querySelectorAll('.rail nav a').length,3);
  const key=(selector,key)=>act(async()=>one(selector).dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true})));
  const input=(selector,value)=>act(async()=>{
    const el=one(selector);
    const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);
    el.dispatchEvent(new window.Event('input',{bubbles:true}));
  });
  const scene=s=>assert.equal(one('.studio-frame').dataset.screen,s);
  const themeIs=value=>{
    assert.equal(document.documentElement.dataset.theme,value);
    assert.equal(localStorage.getItem('recap-tone'),value);
    for(const node of document.querySelectorAll('[role="switch"]'))assert.equal(node.getAttribute('aria-checked'),String(value==='light'));
  };
  await click('.rail-menu');one('.rail[data-expanded=true]');
  await key('.rail nav a','Escape');one('.rail[data-expanded=false]');
  await click('#commitment-2 .tick');assert.equal(one('.sd-row input').checked,true);
  await click('.sd-row input');assert.equal(one('#commitment-2 .tick').getAttribute('aria-checked'),'false');
  await click('.source-pin');scene('transcript');
  assert.equal(one('[role="radio"][aria-checked="true"]').textContent,'Текст');
  assert.equal(one('.studio-frame').dataset.ink,'ready');
  assert.match(one('.sd-phrase[data-current="true"]').textContent,/Марк.*04:53.*Я уточню у банка/);
  await input('.sd-text input','документ');assert.equal(document.querySelectorAll('.sd-phrase').length,2);
  await click('.rail [role="switch"]');themeIs('dark');scene('transcript');
  await click('.sd-sidebar [role="switch"]');themeIs('light');scene('transcript');
  await click('[data-tab="notes"]');scene('notes');
  await input('textarea','Проверить срок в четверг');
  await click('[role="radio"][aria-label="Итоги"]');scene('summary');
  await click('.sd-approve');one('.sd-approve[aria-pressed=true]');
  await click('.sd-suggestions button');assert.match(one('.sd-exchange:last-child').textContent,/Илья.*первых 20/);
  await click('.sd-exchange:last-child .sd-to-line');scene('transcript');one('.sd-phrase[data-time="72"][data-current=true]');
  await input('.sd-composer input','Что обещал Марк?');
  await click('.sd-composer button');assert.match(one('.sd-exchange:last-child').textContent,/Банк проверяет/);
  await click('.sd-exchange:last-child .sd-to-line');one('.sd-phrase[data-current=true][data-time="293"]');
  await input('.sd-composer input','Который час?');await click('.sd-composer button');
  assert.match(one('.sd-exchange:last-child').textContent,/Выбери один/);
  await click('[role="radio"][aria-label="Встречи"]');scene('library');
  await input('.sd-scroll .sd-find input','письмо');assert.equal(document.querySelectorAll('.sd-entry').length,1);
  await click('.sd-entry');scene('summary');assert.match(one('.sd-top h3').textContent,/Письмо/);
  await click('[data-tab="notes"]');assert.doesNotMatch(one('textarea').value,/Проверить срок/);
  await click('[role="radio"][aria-label="Календарь"]');scene('calendar');
  await click('.sd-calendar [aria-label="9 ноября"]');one('.sd-empty');
  await click('.sd-calendar [aria-label="18 ноября"]');await click('.sd-entry');scene('summary');
  one('.sd-approve[aria-pressed=true]');
  await click('[data-tab="notes"]');assert.equal(one('textarea').value,'Проверить срок в четверг');
  await click('.sd-sidebar nav button:last-child');scene('tasks');
  assert.equal(document.querySelectorAll('.sd-tasks input').length,7);
  await click('.sd-tasks .sd-time');scene('transcript');
  await click('[aria-label="Развернуть окно"]');one('.studio-frame[role=dialog][data-wide=true]');
  await key('.sd-bar','Escape');one('.studio-frame[data-wide=false]');
  await click('.sd-ask .sd-icon');one('.sd-desk[data-chat=closed]');
  await click('.sd-chat-icon');one('.sd-desk[data-chat=open]');
  await click('.sd-shield');one('.sd-desk[data-chat=auto]');
  await click('[role="radio"][aria-label="Итоги"]');scene('summary');
  await key('[role="radio"][aria-label="Итоги"]','ArrowRight');scene('transcript');
  assert.deepEqual(errors,[]);
  assert.equal(document.querySelectorAll('#faq details').length,5);
  for (const [i,mode] of ['open','mark','paused'].entries()) {
    await click('.island-switch button:nth-child('+(i+1)+')');
    assert.equal(one('#recording img').getAttribute('src'),'/island-'+mode+'.webp');
    assert.equal(document.querySelectorAll('.island-switch [aria-pressed=true]').length,1);
  }
  assert.match(one('#install a.solid').href,/releases\/download\/v0\.8\.1\/Recap-0\.8\.1-arm64\.dmg$/);
  assert.equal(one('.sd-brand img').alt,'Recap');
  assert.equal(one('.rail .logo img').alt,'Recap');
  console.log('Verified hydration, participants, shared tasks, transcript, search, notes, approvals, answers, citations, library, calendar, themes, mobile menu, fullscreen, keyboard, FAQ and download.');
} finally {
  if(root) await act(async()=>root.unmount());
  window.close();
}
