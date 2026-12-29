// In the app these actions belong to SwiftUI. The example uses only volatile memory.
function node(tag,cls="",text=""){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
}
function icon(name){
  const source=document.querySelector(".lucide-"+name);
  if(!source)return document.createTextNode("");
  const copy=source.cloneNode(true);copy.setAttribute("aria-hidden","true");return copy;
}
function button(label,run,cls="",glyph=""){
  const b=node("button",cls,label);b.type="button";b.onclick=run;
  if(glyph)b.prepend(icon(glyph));return b;
}
function nativeSheet(name,description=""){
  const dialog=node("dialog","exampleSheet");dialog.setAttribute("aria-label",name);
  const title=node("div","sampleBar"),head=node("h2","",name);
  const close=()=>dialog.close();
  const x=button("×",close,"closeSample");x.setAttribute("aria-label","Закрыть");
  title.append(head,x);dialog.append(title);
  if(description)dialog.append(node("p","sampleLead",description));
  const content=node("div","sampleContent"),actions=node("div","sampleActions");
  dialog.append(content,actions);
  const after=[];
  dialog.onclose=()=>{after.forEach(fn=>fn());dialog.remove()};
  dialog.addEventListener("click",e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)close()}});
  document.body.append(dialog);dialog.showModal();
  function field(caption,value="",type="text",limit=240){
    const row=node("label","sampleField",caption);
    const input=node(type==="textarea"?"textarea":"input");
    input.maxLength=limit;input.value=value;
    if(type==="textarea")input.rows=4;
    row.append(input);content.append(row);return input;
  }
  function save(label,fn,cls="samplePrimary",cancel="Отмена"){
    if(cancel)actions.append(button(cancel,close,"sampleSecondary"));
    const action=button(label,()=>{if(fn()!==false)close()},cls);actions.append(action);return action;
  }
  return {dialog,close,content,actions,field,save,after};
}
let noteTimer;
function notice(message){
  document.querySelector(".sampleNotice")?.remove();
  const box=node("div","sampleNotice",message);box.setAttribute("role","status");
  const host=document.querySelector("dialog[open]")||document.body;
  host.append(box);clearTimeout(noteTimer);noteTimer=setTimeout(()=>box.remove(),3200);
}
async function copyText(value,done){
  let success=false;
  try { await navigator.clipboard.writeText(value);success=true; } catch {
    const field=node("textarea","manualCopy");
    field.value=value;(document.querySelector("dialog[open]")||document.body).append(field);
    field.select();try{success=document.execCommand("copy")}catch{}field.remove();
  }
  if(success){done?.();notice("Скопировано")}else showText("Скопируйте текст вручную",value,false);
}
function showText(title,text,enableCopy=true){
  const s=nativeSheet(title);s.content.append(node("div","sampleText",text));
  if(enableCopy)s.save("Скопировать",()=>{copyText(text);return false},"samplePrimary","Закрыть");
  else s.save("Готово",()=>true,"samplePrimary","");
}
function demoPanel(){
  const s=nativeSheet("Деморежим","Все встречи вымышлены. Изменения действуют до перезагрузки. Микрофон, календарь и модели на Mac не используются.");
  for(const [name,info] of [
    ["Новая запись","Выберите созвон или разговор в комнате. Попробуйте поставить метку и завершить пример."],
    ["Запуск личного кабинета","Нажмите на время задачи или спросите Shini, когда подключат оплату. Ответы составлены по репликам примера."],
    ["Идея для первого письма","В этой встрече есть короткое аудио с синтезированной речью. Его можно прослушать."],
    ["Проверка итогов","Личные заметки не входят в текст для команды. Ничего не отправляется автоматически."]]){
    const row=node("div","sampleDetails");row.append(node("b","",name),node("p","",info));s.content.append(row);
  }
  s.actions.append(button("Начать с пустого экрана",()=>{
    for(const m of library)if(m.audioURL?.startsWith("blob:"))URL.revokeObjectURL(m.audioURL);
    library=[];selected=null;resetFilter();calendars.clear();calendarReady=false;stopAudio(true);
    document.querySelector(".navRail nav button")?.click();s.close();renderDesk();
  },"sampleSecondary"));
  s.actions.append(button("Восстановить пример",()=>{s.close();restoreExample()},"samplePrimary"));
}
function calendarPanel(){
  const s=nativeSheet("Календари","Отметьте, какие встречи показывать сегодня. В примере используются только демоданные.");
  const boxes=[];
  for(const event of events){
    const row=node("label","sampleCalendar");const check=node("input");check.type="checkbox";
    check.checked=calendars.has(event.calendar);check.value=event.calendar;boxes.push(check);
    const text=node("div");text.append(node("b","",event.calendar),node("small","",timeOf(event.from)+" · "+event.title));row.append(check,text);s.content.append(row);
  }
  s.save("Сохранить",()=>{calendars.clear();boxes.filter(b=>b.checked).forEach(b=>calendars.add(b.value));calendarReady=!!calendars.size;renderDesk()});
}
const currentFolder=()=>project;
function setupRecording(event){
  stopAudio();
  const s=nativeSheet("Подготовка записи","Демонстрация на готовых репликах. Микрофон и звук Mac выключены.");
  const title=s.field("Название встречи",event?.title||"Обсуждение прототипа");
  const project=s.field("Проект",event ? templateFor(event).project : (currentFolder() || templateFor(event).project));
  const modes=node("div","sampleModes");
  let source="Созвон";
  for(const [name,detail,glyph] of [["Созвон","Микрофон и звук Mac","audio-lines"],["В комнате","Только микрофон","users"]]){
    const choice=button("",()=>{
      source=name;
      for(const b of modes.children)b.setAttribute("aria-pressed",String(b===choice));
    },"sampleMode");
    choice.setAttribute("aria-pressed",String(name===source));
    choice.append(icon(glyph),node("b","",name),node("small","",detail));
    modes.append(choice);
  }
  s.content.append(modes);
  if(event)s.content.append(node("p","sampleLead",event.service+" · "+timeOf(event.from)+" – "+timeOf(event.to)));
  const start=s.save("Начать демозапись",()=>{
    if(!title.value.trim()){title.focus();return false}
    const data={title:title.value.trim(),project:project.value.trim(),source};
    setTimeout(()=>recordPanel(event,data),0);
  });
  title.oninput=()=>{start.disabled=!title.value.trim()};
  title.focus();title.select();
}
function recordPanel(event,fields) {
  const demo=templateFor(event),start=nativeSheet(fields.title,"Идёт демонстрация. Звук с вашего устройства не записывается.");
  const status=node("div","sampleMeter"),time=node("b","","00:00"),signal=node("span","sampleLamp");
  let elapsed=0,paused=false,mark=-1;
  const label=node("span","","Демозапись");
  status.append(signal,label,time);start.content.append(status);
  const indicator=node("div","sampleQuote");
  function tick(){
    time.textContent=stamp(elapsed);
    const row=demo.lines.filter(l=>l[0]<=elapsed).at(-1);
    indicator.textContent=row[1]+" · "+row[2];
  }
  tick();
  const live=setInterval(()=>{if(!paused){elapsed++;tick()}},1000);start.after.push(()=>clearInterval(live));
  start.content.append(indicator);
  const notes=start.field("Личная заметка","","textarea",10000);notes.placeholder="Останется только у вас";
  const pause=button("Пауза",()=>{
    paused=!paused;pause.textContent=paused?"Продолжить":"Пауза";status.classList.toggle("paused",paused);label.textContent=paused?"Пауза":"Демозапись";
  },"sampleSecondary");
  const bookmark=button("Поставить метку",()=>{
    mark=demo.lines.filter(l=>l[0]<=elapsed).length-1;bookmark.textContent="Метка "+stamp(demo.lines[mark][0]);
  },"sampleSecondary");
  start.actions.append(bookmark,pause);
  start.save("К итогам",()=>{
    const item=meeting({...demo,...fields,notes:notes.value,mark,created:demoTime,seconds:Math.max(elapsed,24)});
    item.eventId=event?.id;library.unshift(item);resetFilter();openMeeting(item.id);
    setTimeout(()=>notice("Открыты итоги демонстрационной встречи."),30);
  },"samplePrimary","");
}
function editPanel(m){
  if(!m)return;
  const s=nativeSheet("Встреча и заметки");
  const title=s.field("Название",m.title),project=s.field("Проект",m.project),notes=s.field("Личные заметки",m.notes,"textarea",10000);
  s.content.append(node("p","sampleLead","Заметки видны только вам. В текст для команды они не попадут."));
  s.save("Сохранить",()=>{
    if(!title.value.trim()){title.focus();return false}
    m.title=title.value.trim();m.project=project.value.trim();m.notes=notes.value;
    if(!m.project)projectChat=false;
    renderDesk();
  });
  notes.focus();
}
function linePanel(m,id){
  const l=m.lines.find(l=>l.id===id);if(!l)return;
  const s=nativeSheet("Реплика "+l.time);
  const name=s.field("Кто говорит",l.name),text=s.field("Текст",l.text,"textarea",6000);
  s.save("Сохранить",()=>{
    if(!name.value.trim()||!text.value.trim())return false;
    l.text=text.value.trim();l.name=name.value.trim();l.key=l.name;reviewAgain(m);renderDesk();
  });
}
function decisionsPanel(m) {
  const s=nativeSheet("Решения и задачи","Нажмите на пункт, чтобы открыть соответствующую реплику.");
  for(const row of m.items){
    const b=button("",()=>{s.close();openMeeting(m.id,row.line)},"sampleDecision");
    b.append(node("span","",row.text),node("time","",row.time));s.content.append(b);
  }
  s.save("Готово",()=>true,"samplePrimary","");
}
function importPanel(){
  const s=nativeSheet("Импорт записи","Попробуйте на готовом примере или откройте аудиофайл для прослушивания. Он останется в этом окне, без загрузки в сеть и распознавания.");
  const sample=button("",()=>{
    const m=note();m.title="Письмо клиентам · Пример";m.created=demoTime;m.date=longDate(demoTime);
    m.status="draft";m.items.forEach(t=>t.draft=true);
    library.unshift(m);resetFilter();s.close();openMeeting(m.id);
  },"sampleDecision");
  sample.append(node("span","","Письмо клиентам · Пример со звуком"),node("time","","00:14"));s.content.append(sample);
  const input=node("input");input.type="file";input.accept="audio/*,.wav,.m4a,.mp3,.aac";input.hidden=true;
  const error=node("p","sampleLead");s.content.append(input,error);
  input.onchange=()=>{
    const file=input.files[0];if(!file)return;
    const url=URL.createObjectURL(file),probe=new Audio();
    probe.onloadedmetadata=()=>{
      if(!s.dialog.open){URL.revokeObjectURL(url);return}
      if(!isFinite(probe.duration)||!probe.duration){probe.onerror();return}
      const item=meeting({title:file.name.replace(/\.[a-z0-9]+$/i,""),project:currentFolder()||"Импорт",created:demoTime,seconds:probe.duration,
        overview:"",source:"Импорт",audioURL:url,status:"none",notes:"Этот файл доступен только в текущем окне."});
      library.unshift(item);resetFilter();s.close();openMeeting(item.id);
    };
    probe.onerror=()=>{URL.revokeObjectURL(url);error.textContent="Формат не поддерживается. Попробуйте локальный M4A, MP3 или WAV."};
    probe.preload="metadata";probe.src=url;
  };
  s.save("Выбрать файл…",()=>{input.click();return false});
}
function removePanel(m,onlyAudio){
  if(!m)return;
  const s=nativeSheet(onlyAudio?"Убрать аудио из примера?":"Убрать встречу из примера?",m.title+" · Исходные файлы останутся на месте.");
  s.save("Убрать из демо",()=>{
    if(m===selected)stopAudio(true);
    if(m.audioURL?.startsWith("blob:"))URL.revokeObjectURL(m.audioURL);
    if(onlyAudio)m.audioURL="";
    else {library=library.filter(t=>t!==m);if(selected===m){selected=library[0];document.querySelector(".navRail nav button:nth-child(2)")?.click()}}
    renderDesk();
  });
}
function exportPanel(m,kind){
  const data=(m?[m]:library).map(({title,project,date,overview,lines,items,questions})=>({title,project,date,overview,lines,items,questions}));
  const text=kind==="json"?JSON.stringify(data,null,2):data.map(r=>"# "+r.title+"\n\n"+teamText(r)+"\n\n## Расшифровка\n\n"+textOf(r)).join("\n\n");
  if(kind==="web"){notice("Веб-экспорт доступен в полной версии Shini Light.");return}
  showText(kind==="json"?"Архив JSON":"Текст в Markdown",text);
}
