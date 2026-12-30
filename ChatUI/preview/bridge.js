// Standalone preview adapter. No bridge to the installed app, network or disk database.
let library=examples(), selected=library[0], project="", query="", filter="Все", reading="Фильтр эха";
let focus=0, anchor="", projectChat=false, calendarReady=true, reminders=true, autoReview=true, options=0;
const calendars=new Set(events.map(e=>e.calendar));
let lastHistory=undefined, lastContext=undefined, lastTheme;
const histories=new Map(), drafts=new Map(), projectList=new Set();
let projectResult={};
function updateProject({request,operation,from,title}){
  projectResult={request,title};
  if(operation!=="create"){
    projectList.delete(from);
    for(const entry of library)if(entry.project===from)entry.project=title;
    if(project===from){project=title;if(!title)resetFilter()}
    if(!selected?.project)projectChat=false;
    for(const cache of [histories,drafts]){
      if(title && cache.has("project:"+from))cache.set("project:"+title,cache.get("project:"+from));
      cache.delete("project:"+from);
    }
  }
  if(title)projectList.add(title);
}
const context=()=>projectChat && selected?.project ? "project:"+selected.project : selected?.id||"demo";
const historyOf=()=>histories.get(context())||[];
const reviewRow=m=>({id:m.id,title:m.title,date:shortDate(m.created),project:m.project,status:m.status,remindAt:m.remindAt});
const asItem=m=>({id:m.id,title:m.title,date:shortDate(m.created),created:m.created,project:m.project,duration:m.duration,
  status:m.overview?"Итоги готовы":m.lines.length?"Подготовить итоги":"Нет текста",warning:false,audio:Boolean(m.audioURL)});
const textOf=m=>m.lines.map(l=>l.time+"  "+l.name+"\n"+l.text).join("\n\n");
const teamText=m=>[m.title,m.overview,...m.items.map(item=>(item.done?"✓ ":"• ")+[item.text,item.owner,item.due].filter(Boolean).join(" · ")),
  ...m.questions.map(q=>"Открытый вопрос. "+q)].join("\n\n");
const lower=s=>String(s||"").toLocaleLowerCase("ru").replaceAll("ё","е").trim();
const matches=(list,q)=>list.some(t=>lower(t).includes(lower(q)));
const findMeeting=id=>library.find(m=>m.id===id);
const taskList=()=>library.flatMap(m=>m.items.filter(i=>i.kind==="task").map(i=>({...i,meeting:m.id,title:m.title,project:m.project})));
function asPage(m){
  if(!m)return null;
  const {id,title,source,project,seconds,duration,date,overview,questions,topics,notes,lines}=m;
  const hit=query.trim() && lines.find(l=>matches([l.text,l.name],query));
  const visible=reading==="Только звонок"?lines.filter(l=>l.name!=="Я"):lines;
  const flags=lines.filter(l=>l.marked).map(l=>({time:l.time,at:l.at,text:l.text,line:l.id}));
  return {id,title,source,project,seconds,duration,date,overview,questions,topics,notes,lines:visible,
    count:lines.length,flags,reading,hit:hit?.id||"",snippet:hit?.text||"",both:source==="Созвон",
    audio:!!m.audioURL,phase:"Готово",warnings:[],moments:lines.map(l=>({time:l.time,at:l.at,text:l.text,line:l.id})),
    groups:[],chapters:[],decisions:m.items,step:"",engine:"Деморежим",remove:true,refresh:!!lines.length,merge:false,pair:false,voices:false};
}
function renderDesk(pending=false) {
  const page=asPage(selected);
  const items=library.filter(m=>(!project||m.project===project) &&
    (filter==="Все" || filter==="Черновики"&&m.status==="draft" || filter==="Без текста"&&!m.lines.length || filter==="Без итогов"&&m.lines.length&&!m.overview) &&
    matches([m.project,m.title,m.overview,m.notes,...m.lines.map(l=>l.name+" "+l.text)],query)).map(asItem);
  const dark=settings.theme==="Тёмная"||settings.theme==="Как на Mac"&&systemTheme.matches;
  const draft=drafts.get(context())||"";
  const reviews=library.filter(m=>m.overview).map(reviewRow);
  const review=selected?{...reviewRow(selected),items:selected.items,teamText:selected.status==="draft"?"":teamText(selected),issue:""}:null;
  const decided=library.filter(m=>m.project===project&&m.status!=="draft").flatMap(m=>m.items.filter(i=>i.kind==="agreement").map(i=>({
    meeting:m.id,title:m.title,text:i.text,line:i.line,date:shortDate(m.created)})));
  const snap={scope:context(),dark,model:settings.chatTitle,enabled:!pending&&!!page?.count&&draft.length<=2000,empty:!page?.count,
    project:projectChat,locked:pending,pending,preview:[],cloud:false,error:"",count:draft.length,draft,history:historyOf(),
    workspace:{demo:true,demoTime,items,recent:library.slice(0,4).map(asItem),projects:[...new Set([...projectList,...library.map(m=>m.project).filter(Boolean)])].sort(),
      projectCounts:Object.fromEntries([...new Set(library.map(m=>m.project))].map(s=>[s,library.filter(m=>m.project===s).length])),projectResult,
      project,total:library.length,filter,query,settings,busy:false,focus,anchor,options,openDocument:false,updates:0,reminders,autoReview,decided,
      incomplete:false,calendarReady,today:calendarReady?events.filter(e=>calendars.has(e.calendar)&&!library.some(m=>m.eventId===e.id)):[],
      page,team:{reviews,tasks:taskList(),review}}};
  if(lastContext===context() && lastHistory===histories.get(context()))delete snap.history;
  lastContext=context();lastHistory=histories.get(context());
  window.present(structuredClone(snap));
  if(settings.theme!==lastTheme){
    lastTheme=settings.theme;
    window.webkit?.messageHandlers?.sampleTheme?.postMessage(settings.theme);
  }
}
function resetFilter(){project="";filter="Все";query=""}
function openMeeting(id,line) {
  const m=findMeeting(id); if(!m)return;
  if(selected!==m){ stopAudio(true);projectChat=false;reading="Фильтр эха"; }
  if(line && reading==="Только звонок"&&m.lines.some(l=>l.id===line&&l.name==="Я"))reading="Обе дорожки";
  selected=m;focus++;anchor=line||"open";renderDesk();
}
function reviewAgain(m){
  m.status="draft";m.remindAt=0;
}
function generate(question){
  const q=lower(question);
  const docs=projectChat?library.filter(m=>m.project===selected.project):[selected];
  const refs=[];
  const point=(m,l)=>{if(l)refs.push({id:l.id,meeting:m.id,line:l.id,title:projectChat?m.title:"",speaker:l.name,time:l.time,text:l.text})};
  let text="";
  if(/плат|банк/.test(q)&&docs.some(m=>m.title==="Запуск личного кабинета")){
    const m=docs.find(d=>d.title==="Запуск личного кабинета");
    text="Даты пока нет. Банк ещё проверяет приём платежей. Марк уточнит сроки и напишет в чат. До ответа банка клиентам решили не обещать конкретную дату.";
    [1,6,7].forEach(i=>point(m,m.lines[i]));
  } else if(/задач|обещал|отвеча|сделать|поруч|кто|срок/.test(q)){
    const lines=[];
    for(const m of docs) for(const t of m.items.filter(i=>i.kind==="task")) {
      lines.push((t.done?"✓ ":"• ")+t.owner+" · "+t.text+(t.due?" ("+lower(t.due)+")":""));
      point(m,m.lines.find(l=>l.id===t.line));
    }
    text=lines.join("\n\n")||"В этой записи нет отдельных поручений.";
  } else if(/риск|проблем|вопрос|не закрыт|не решил/.test(q)){
    text=docs.flatMap(m=>m.questions).join("\n\n") || "В итогах этой встречи нет открытых вопросов.";
    for(const m of docs) for(const q of m.questions)point(m,m.lines.find(l=>l.text===q));
    if(/риск/.test(q)&&selected.title==="Запуск личного кабинета"){
      text="Пока банк не завершит проверку, в кабинете нельзя будет платить. Чтобы не задерживать запуск, первой группе откроют доступ к данным и документам без оплаты.";
      [1,4].forEach(i=>point(selected,selected.lines[i]));
    }
  } else if(/договор|решили|главн|коротко|кратк|итог|изменил/.test(q)){
    const ordered=docs.slice().reverse();
    text=ordered.map(m=>(projectChat?shortDate(m.created)+" · ":"")+m.overview).join("\n\n");
    for(const m of ordered){
      if(m.title==="Запуск личного кабинета") [2,3,4].forEach(i=>point(m,m.lines[i]));
      else point(m,m.lines.find(l=>l.id===m.items.find(i=>i.kind==="agreement")?.line) || m.lines[0]);
    }
  } else {
    const words=q.split(/[^а-яa-z0-9]+/).filter(w=>w.length>3).map(w=>w.slice(0,5));
    for(const m of docs)for(const l of m.lines)if(refs.length<3 && words.some(w=>lower(l.text+" "+l.name).includes(w)))point(m,l);
    text=refs.length?refs.map(r=>r.speaker+" · "+r.text).join("\n\n"):"В демо доступны реплики из примера. Попробуйте спросить «О чём договорились?» или «Кто что обещал?»";
  }
  return {id:"turn-"+(++seq),question,runs:[{text,style:"plain"}],rows:refs,model:"Демоответ",partial:false};
}
const audio=new Audio();
function reportAudio(){window.playback?.(audio.currentTime||0,!audio.paused,"")}
for(const event of ["play","pause","timeupdate","seeked","ended"])audio.addEventListener(event,reportAudio);
audio.addEventListener("error",()=>window.playback?.(0,false,"Не удалось открыть этот аудиофайл в демо."));
function stopAudio(reset=false){audio.pause();if(reset){audio.removeAttribute("src");audio.load();window.playback?.(0,false,"")}}
function play(at){
  if(!selected?.audioURL) return;
  if(audio.src!==selected.audioURL)audio.src=selected.audioURL;
  audio.currentTime=+at;
  audio.play().catch(()=>window.playback?.(0,false,"Не удалось включить звук. Попробуйте ещё раз."));
}
let replyTimer;
function receive({action:a,value:v=""}){
  const m=selected;
  switch(a) {
    case "ready":break;
    case "theme":settings.theme=v;break;
    case "panel":if(["chat","settings","home"].includes(v))stopAudio();return;
    case "openItem":return openMeeting(...v.split("|"));
    case "projectView":resetFilter();project=v;break;
    case "manageProject":updateProject(JSON.parse(v));break;
    case "folder":project=v;break;
    case "reset":resetFilter();break;
    case "search":query=v;break;
    case "filter":filter=v;break;
    case "reading":reading=v;break;
    case "title":if(v.trim())m.title=v.trim();break;
    case "scope":projectChat=v==="project";break;
    case "draft":drafts.set(context(),v);return;
    case "send":{
      if(!v.trim()||v.length>2000)return;
      const key=context(), response=generate(v);
      drafts.set(key,v);renderDesk(true);
      clearTimeout(replyTimer);
      replyTimer=setTimeout(()=>{histories.set(key,[...(histories.get(key)||[]),response]);drafts.delete(key);renderDesk()},360);
      return;
    }
    case "stop":clearTimeout(replyTimer);break;
    case "teamMinutes":{
      const edit=JSON.parse(v);
      m.overview=edit.overview;m.questions=edit.questions;reviewAgain(m);break;
    }
    case "teamDone":
    case "teamEdit":{
      const data=JSON.parse(v),doc=findMeeting(data.meeting),item=doc?.items.find(i=>i.id===data.id);
      if(!item)return;
      if(a==="teamDone"){if(!item.draft)item.done=data.done}
      else {Object.assign(item,{text:data.text,owner:data.owner,due:data.due,mine:data.owner==="Я",draft:true});reviewAgain(doc)}
      break;
    }
    case "teamConfirm":m.status="confirmed";m.items.forEach(i=>i.draft=false);break;
    case "teamLater":m.remindAt=Date.now()+900000;notice("Напоминание отложено в этом примере.");break;
    case "teamCopy":return copyText(teamText(m),()=>{m.status="copied";renderDesk()});
    case "teamSent":m.status="sent";m.remindAt=0;notice("Отметка сохранена в демо. Ничего не отправлено.");break;
    case "copyRecap":return copyText(teamText(m));
    case "copyLines":return copyText(m.lines.filter(l=>v.split(",").includes(l.id)).map(l=>l.name+" · "+l.text).join("\n"));
    case "copy":return copyText(historyOf().find(t=>t.id===v)?.runs.map(r=>r.text).join("")||"");
    case "brief":return showText("Сводка для агента",teamText(m));
    case "flag":{const line=m.lines.find(l=>l.id===v);if(line)line.marked=!line.marked;break}
    case "play":return play(v);
    case "pause":return stopAudio();
    case "record":return setupRecording();
    case "appointment":return setupRecording(events.find(e=>e.id===v));
    case "import":return importPanel();
    case "edit":case "rowEdit":return editPanel(a==="edit"?m:findMeeting(v));
    case "correct":return linePanel(m,v);
    case "demo":return demoPanel();
    case "agenda":return calendarPanel();
    case "agendaReminders":reminders=!reminders;break;
    case "autoLocalReview":autoReview=!autoReview;break;
    case "toggle":settings[v]=!settings[v];break;
    case "usage":return window.usage?.([]);
    case "visibility":models.forEach(r=>{if(r.id===v)r.visible=!r.visible});break;
    case "decisions":return decisionsPanel(m);
    case "commitments":return showText("Мои обещания",taskList().filter(t=>t.mine&&!t.done).map(t=>[t.title,t.text,t.due].filter(Boolean).join("\n")).join("\n\n")||"Открытых задач нет.",false);
    case "export":return exportPanel(m,v);
    case "rowSave":return exportPanel(findMeeting(v),"md");
    case "archive":return exportPanel(null,v);
    case "rowRemove":case "remove":return removePanel(a==="remove"?m:findMeeting(v),false);
    case "rowRemoveAudio":case "removeAudio":return removePanel(a==="removeAudio"?m:findMeeting(v),true);
    case "access":return showText("Проверка звука","В приложении здесь проверяется микрофон и звук собеседников. Демо не запрашивает доступ к аудио.",false);
    default:return notice("Эта функция доступна в полной версии Recap.");
  }
  renderDesk();
  if(a==="teamDone")window.onSampleTasks?.();
}
systemTheme.addEventListener("change",()=>{if(settings.theme==="Как на Mac")renderDesk()});
window.addEventListener("keydown",event=>{
  if(document.querySelector("dialog[open],.folderDialog") || !(event.metaKey||event.ctrlKey))return;
  if(event.code==="KeyN"){event.preventDefault();setupRecording()}
  if(event.code==="Comma"){event.preventDefault();options++;renderDesk()}
});
function restoreExample(){
  clearTimeout(replyTimer);stopAudio(true);
  for(const record of library)if(record.audioURL?.startsWith("blob:"))URL.revokeObjectURL(record.audioURL);
  projectList.clear();projectResult={};histories.clear();drafts.clear();resetFilter();reading="Фильтр эха";projectChat=false;
  calendarReady=true;reminders=true;autoReview=true;
  events.forEach(e=>calendars.add(e.calendar));
  library=examples();selected=library[0];focus=0;anchor="";
  document.querySelector(".settingsNav .back")?.click();
  if(!document.querySelector(".navRail"))document.querySelector(".unfold")?.click();
  document.querySelector(".navRail nav button")?.click();
  renderDesk();
}
window.shiniCommand=key=>{
  if(document.querySelector("dialog[open]"))return;
  if(key==="search")window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyK",metaKey:true}));
  if(key==="settings"){options++;renderDesk()}
  if(key==="record")setupRecording();
  if(key==="demo")demoPanel();
  if(key==="reset")restoreExample();
};
window.shiniPreviewBridge=receive;
