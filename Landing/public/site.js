"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const system = matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
const themeButton = $(".theme");
let preference;
try { preference = localStorage.getItem("shini-theme"); } catch {}
function setTheme() {
  const dark = preference ? preference === "dark" : system.matches;
  root.dataset.theme = dark ? "dark" : "light";
  themeButton.title = dark ? "Включить светлую тему" : "Включить тёмную тему";
  themeButton.setAttribute("aria-label", themeButton.title);
  $('meta[name="theme-color"]').content = dark ? "#0d1529" : "#f9fbff";
}
themeButton.onclick = () => {
  preference = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("shini-theme", preference); } catch {}
  setTheme();
};
system.addEventListener("change", setTheme);
setTheme();

function openInstall() {
  $("#install").open = true;
}
if (location.hash === "#install") openInstall();
window.addEventListener("hashchange", () => { if (location.hash === "#install") openInstall(); });
for (const link of all('a[href="#install"]')) link.addEventListener("click", openInstall);

// Build the two strands once. Only the enclosing groups move.
function draw(parent, tag, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.append(el);
  return el;
}
const ribbon = $(".ribbon");
const gradient = draw(draw(ribbon,"defs",{}),"linearGradient",{id:"spectrum"});
["#50cfff","#2367ff","#8f93ff","#387fff","#20bbff","#9669ff"].forEach((color, i) => {
  draw(gradient, "stop", {offset: i/5, "stop-color":color});
});
for (const sign of [-1,1]) {
  const strand = draw(ribbon, "g", {stroke:"url(#spectrum)", "stroke-width":1.1});
  for (let i=0; i<32; i++) {
    const t=i/31;
    const h=sign*(108*t-53), a=sign*34;
    const d=[
      "M0",205+a,"C100",207-a,142,119+h*2,237,200+h,
      "S400",290-h,512,195-h*.6,"S665",108+h*2.7,759,195+h*.23,
      "S870",249-h*2,940,169+h*.44
    ].join(" ");
    draw(strand,"path",{d, opacity:.15+t*.32});
  }
}
const board = $(".board svg");
for (let s=0; s<4; s++) {
  const group = draw(board,"g",{transform:"translate(250 190) rotate("+s*90+")",stroke:"var(--bright)",opacity:".65"});
  for (let i=-5;i<=5;i++) {
    const start=i*12;
    const x=125+Math.abs(i)*10+(s%2?0:42);
    const y=start*1.72;
    draw(group,"path",{d:"M73 "+start+" H112 L"+(112+Math.abs(y-start))+" "+y+" H"+x});
    draw(group,"circle",{cx:x+4,cy:y,r:3,fill:"var(--panel)"});
  }
}

const island = $(".island");
const trigger = $(".islandMain");
function setIsland(open) {
  island.classList.toggle("expanded",open);
  trigger.setAttribute("aria-expanded",String(open));
  trigger.setAttribute("aria-label",open ? "Свернуть островок" : "Раскрыть островок");
  $("#islandDetail").setAttribute("aria-hidden",String(!open));
  $("#islandDetail").toggleAttribute("inert",!open);
}
trigger.onclick = () => setIsland(!island.classList.contains("expanded"));
document.addEventListener("pointerdown", e => { if (!island.contains(e.target)) setIsland(false); });
document.addEventListener("keydown", e => {
  if (e.key==="Escape" && island.classList.contains("expanded")) {
    if (island.contains(document.activeElement)) trigger.focus({preventScroll:true});
    setIsland(false);
  }
});

const tabs = all('[role="tab"]');
function show(name, focus=false) {
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    const selected = panel.id === name;
    tab.setAttribute("aria-selected",String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panel.hidden = !selected;
    if (selected && focus) tab.focus({preventScroll:true});
  }
  if (name!=="talk") pause();
}
tabs.forEach((tab,i) => {
  tab.onclick = () => show(tab.getAttribute("aria-controls"));
  tab.onkeydown = e => {
    const to = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];
    if (to == null) return;
    e.preventDefault();
    show(tabs[(to+tabs.length)%tabs.length].getAttribute("aria-controls"),true);
  };
});
$("#ask").onclick = () => show("chat",true);

// Demo uses prepared examples only. No audio, account, permission or network calls.
const cueElements = all(".cue");
const topics = all(".topic");
const prompts = all(".prompts button");
const todos = all(".todo");
const examples = [
  {
    lines:cueElements.map(el=>el.querySelector("p").textContent),
    decision:$(".decision").textContent,
    tasks:[["Обновить каталог","Марина · Четверг, вечер"],["Опубликовать сайт","Илья · Пятница, 10:00"]],
    questions:[["Когда запуск?","В пятницу в 10:00. В четверг ещё будут готовить каталог.",2],
      ["Что сделает Марина?","Обновит каталог к вечеру четверга, когда придут фотографии.",1]]
  },
  {
    lines:["Запишем выпуск в студии?","Да, я забронирую её на вторник, на три часа дня.","Хорошо. Сегодня до обеда пришлю тебе вопросы для гостя.","Жду вопросы!"],
    decision:"Первый выпуск подкаста записывают в студии во вторник в 15:00.",
    tasks:[["Забронировать студию","Марина · На вторник, 15:00"],["Отправить вопросы","Илья · Сегодня до обеда"]],
    questions:[["Где запись?","В студии. Марина забронирует её на вторник, на 15:00.",1],
      ["Кто готовит вопросы?","Илья обещал отправить вопросы сегодня до обеда.",2]]
  },
  {
    lines:["Какой вариант оставим?","Второй, с крупными фото. Я подготовлю макет к среде.","Тогда я покажу его команде в четверг после планёрки.","Да, так и сделаем."],
    decision:"Выбрали второй вариант с крупными фотографиями.",
    tasks:[["Подготовить макет","Марина · К среде"],["Показать макет команде","Илья · Четверг после планёрки"]],
    questions:[["Какой макет выбрали?","Второй вариант, с крупными фотографиями.",1],
      ["Когда показ?","Илья покажет команде макет в четверг после планёрки.",2]]
  }
];
const checked = examples.map(()=>[false,false]);
const selectedPrompt = examples.map(()=>0);
let topic=0;
function ask(index) {
  selectedPrompt[topic]=index;
  const [question,answer,source]=examples[topic].questions[index];
  prompts.forEach((p,i)=>p.setAttribute("aria-pressed",String(p.textContent===question)));
  $(".answer p").textContent=answer;
  $(".answer button").textContent=cueElements[source].querySelector("time").textContent;
  $(".answer button").dataset.source=String(source);
}
function choose(index) {
  topic=index;
  pause();
  const ex=examples[index];
  topics.forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===index)));
  $("#topicSelect").value=String(index);
  $("#meeting").textContent=$(".islandTitle").textContent=topics[index].textContent.trim();
  $(".decision").textContent=ex.decision;
  cueElements.forEach((row,i)=>row.querySelector("p").textContent=ex.lines[i]);
  todos.forEach((row,i)=>{
    const label=row.querySelector("span");
    label.firstChild.textContent=ex.tasks[i][0];
    label.querySelector("small").textContent=ex.tasks[i][1];
    row.querySelector("input").checked=checked[index][i];
  });
  prompts.forEach((p,i)=>p.textContent=ex.questions[i][0]);
  ask(selectedPrompt[topic]);
  seek(0);
}
topics.forEach((btn,i)=>btn.onclick=()=>choose(i));
$("#topicSelect").onchange=e=>choose(Number(e.target.value));
prompts.forEach((p,i)=>p.onclick=()=>ask(i));
todos.forEach((row,i)=>row.querySelector("input").onchange=e=>checked[topic][i]=e.target.checked);

const slider = $(".waveTrack input");
const player = $("#playButton");
const seconds = cueElements.map(el=>Number(el.querySelector("time").textContent.slice(3)));
const bars = Array.from({length:120},(_,i)=>{
  const h=4+Math.abs(Math.sin(.17*i)*Math.cos(.041*i))*(15+18*Math.abs(Math.sin(46.7*i)));
  return draw($(".bars"),"rect",{x:i*5,y:(38-h)/2,width:2.8,height:h,rx:1.4});
});
let timer;
function seek(time) {
  slider.value=String(time);
  const position=seconds.filter(v=>v<=time).length-1;
  $(".timer span").textContent=$(".islandTime span").textContent="00:"+String(time).padStart(2,"0");
  $(".islandText").textContent=examples[topic].lines[position];
  cueElements.forEach((c,i)=>c.classList.toggle("current",i===position));
  bars.forEach((bar,i)=>bar.classList.toggle("past",i/bars.length<time/slider.max));
}
function pause() {
  clearInterval(timer);
  timer=null;
  player.classList.remove("running");
  player.setAttribute("aria-label","Показать реплики по порядку");
}
function start() {
  pause();
  show("talk");
  if (slider.value===slider.max) seek(0);
  player.classList.add("running");
  player.setAttribute("aria-label","Пауза");
  timer=setInterval(()=>{
    seek(Number(slider.value)+1);
    if (slider.value===slider.max) pause();
  },1000);
}
player.onclick=()=>timer ? pause() : start();
slider.oninput=()=>{show("talk");seek(Number(slider.value));};
cueElements.forEach((c,i)=>c.querySelector("button").onclick=()=>seek(seconds[i]));
for (const source of all("[data-source]")) {
  source.onclick=()=>{
    show("talk");
    const i=Number(source.dataset.source);
    seek(seconds[i]);
    cueElements[i].querySelector("button").focus({preventScroll:true});
  };
}
$(".showDemo").onclick=()=>{
  show("talk");
  seek(0);
  if (!reduced.matches) start();
};
$(".islandOpen").onclick=()=>{
  setIsland(false);
  show("talk",true);
};
seek(Number(slider.value));
document.addEventListener("visibilitychange",()=>{if (document.hidden) pause();});
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (entry.target===island.parentElement) entry.target.classList.toggle("away",!entry.isIntersecting);
      if (entry.target===$(".window") && !entry.isIntersecting) pause();
    }
  });
  observer.observe(island.parentElement);
  observer.observe($(".window"));
}
