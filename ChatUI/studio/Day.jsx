import { For, Show, createMemo, createSignal, onCleanup } from "solid-js";
import { Button } from "@kobalte/core/button";
import { Glyph, desk, state, post } from "../bridge";
import { IconButton } from "../controls";
import { ProjectMenu, contextProject, editProject, projectsLocked, projectCount, meetings } from "./ProjectActions";
import { service, logo, waveform } from "./illustrations";
import mark from "../../Packaging/Light.svg?raw";
import shini from "./shini.png";

export const pending = () => desk().team.reviews.filter(r=>r.status!=="sent");
export const badge = s => ({draft:"Черновик",confirmed:"Проверено",copied:"Скопировано",sent:"Отправлено вручную"})[s];
const shades = ["#3176ec","#9964e6","#17a88d","#ea8b40","#eb6687"];
function colorOf(name) {
  const idx = desk().projects.filter(Boolean).indexOf(name);
  return idx < 0 ? "var(--quiet)" : shades[idx % shades.length];
}
const links = [["calendar-days","Сегодня"],["book-open","Все встречи"],["list-checks","Задачи"],["inbox","На проверку"]];
export function Rail(p) {
  const [expanded,show]=createSignal(true);
  const folders = () => desk().projects.filter(Boolean);
  const drafts = () => pending().filter(r=>r.status==="draft").length;
  const count = title => title==="Задачи" ? desk().team.tasks.filter(t=>!t.done && !t.draft).length :
    title==="На проверку" ? drafts() : 0;
  const latest = () => (desk().recent || desk().items).slice(0,4);
  const mine = () => desk().team.tasks.filter(t=>t.mine && !t.done && !t.draft).slice(0,3);
  return <aside class="navRail">
    <div class="brand"><span class="mark" aria-hidden="true" innerHTML={mark}/><b>Shini Light</b>
      <IconButton icon="panel-left" label="Свернуть меню" onClick={p.toggle}/>
    </div>
    <Button class="findAll" onClick={p.search}><Glyph name="search"/>Поиск встреч<kbd>⌘ K</kbd></Button>
    <nav aria-label="Рабочее пространство">
      <For each={links}>{([icon,title])=>
        <Show when={title!=="На проверку" || pending().length || p.route===title}>
          <Button class="nav" aria-current={p.route===title && !(p.route==="Все встречи" && desk().project)?"page":undefined} onClick={()=>p.go(title)}>
            <Glyph name={icon}/>{title==="На проверку" && !drafts() ? "Для команды" : title}
            <Show when={count(title)}><span class="counter" title={title==="Задачи"?"Подтверждённые задачи в работе":"Итоги на проверке"} classList={{reviewCount:title==="На проверку"}}>{count(title)}</span></Show>
          </Button>
        </Show>}
      </For>
    </nav>
    <div class="railProjects">
      <div class="groupLabel foldersHeading">
        <Button class="projectToggle" aria-expanded={expanded()} onClick={()=>show(!expanded())}>
          Проекты<Glyph name="chevron-down"/>
        </Button>
        <IconButton class="folderAdd" icon="plus" label="Создать проект" disabled={projectsLocked()}
          onClick={()=>{show(true);editProject("create")}}/>
      </div>
      <Show when={expanded()}>
        <For each={folders()} fallback={
          <Button class="nav folderFirst" onClick={()=>editProject("create")} disabled={projectsLocked()}>
            <Glyph name="folder"/>Новый проект
          </Button>
        }>{folder=>
          <div class="folderLine" onContextMenu={contextProject}>
            <Button class="nav projectNav" aria-current={folder===desk().project && p.route==="Все встречи"?"page":undefined}
              onClick={()=>p.folder(folder)} title={folder+" · "+meetings(projectCount(folder))}
              onKeyDown={e=>{if(e.key==="F2"){e.preventDefault();editProject("rename",folder)}}}>
              <span style={{color:colorOf(folder)}}><Glyph name="folder"/></span><span class="cut">{folder}</span>
            </Button>
            <ProjectMenu name={folder}/>
          </div>}
        </For>
      </Show>
      <Show when={p.route==="Сегодня" && mine().length}>
        <div class="groupLabel">Мои задачи</div>
        <For each={mine()}>{t=>
          <Button class="nav taskNav" title={t.text+" · "+t.title} onClick={()=>p.open(t.meeting,t.line)}>
            <Glyph name="corner-down-right"/><span><span>{t.text}</span><small>{t.due||"Без срока"}</small></span>
          </Button>}
        </For>
      </Show>
      <Show when={p.route!=="Сегодня" && latest().length}>
        <div class="groupLabel">Недавние</div>
        <For each={latest()}>{m=>
          <Button class="nav quickItem" title={m.title} aria-current={p.route==="meeting" && m.id===desk().page?.id?"page":undefined} onClick={()=>p.open(m.id)}>
            <Glyph name={m.audio?"audio-lines":"file-text"}/><span class="cut">{m.title}</span>
          </Button>}
        </For>
      </Show>
    </div>
    <Show when={desk().updates}><Button class="nav" onClick={()=>post("updates")}><Glyph name="bell"/>Обновления · {desk().updates}</Button></Show>
    <Show when={desk().demo} fallback={
      <Show when={desk().settings.studio} fallback={<div class="onMac"><Glyph name="hard-drive"/>Записи на этом Mac</div>}>
        <Button class="demoNote" title="Попробовать островок без записи звука · ⌥⌘I" disabled={desk().busy} onClick={()=>post("islandDemo")}>
          <Glyph name="audio-lines"/>Проба островка<Glyph name="play"/>
        </Button>
      </Show>
    }>
      <Button class="demoNote" onClick={()=>post("demo")}><Glyph name="circle-dot"/>Деморежим<Glyph name="chevron-right"/></Button>
    </Show>
    <div class="railFoot">
      <Button class="nav" title="Настройки ⌘ ," onClick={p.options}><Glyph name="settings"/>Настройки</Button>
      <IconButton icon={state().dark?"sun":"moon"} label={state().dark?"Светлая тема":"Тёмная тема"} onClick={()=>post("theme",state().dark?"Светлая":"Тёмная")}/>
    </div>
  </aside>;
}

export function Capture() {
  return <div class="capture">
    <Button class="outline" aria-label="Импорт записи" title="Импорт записи" disabled={desk().busy} onClick={()=>post("import")}><Glyph name="arrow-down-to-line"/><span>Импорт</span></Button>
    <Button class="primary" title="Новая запись ⌘ N" disabled={desk().busy} onClick={()=>post("record")}><Glyph name="audio-lines"/>Новая запись</Button>
  </div>;
}

function clock(time) {return new Date(time).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});}
function day(time) {
  const value = new Date(time).toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});
  return value.charAt(0).toUpperCase()+value.slice(1);
}
function when(from, now) {
  const min = Math.ceil((from-now)/60000);
  if(min<=0)return "Идёт сейчас";
  if(min>=60)return "Следующая встреча";
  return "Через "+min+" "+({one:"минуту",few:"минуты",many:"минут"}[new Intl.PluralRules("ru").select(min)]||"минут");
}
function Provider(p) {
  const index = () => service.indexOf(p.label);
  return <span class="provider"><Show when={index()>=0} fallback={<Glyph name="calendar-days"/>}>
    <span aria-hidden="true" innerHTML={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+logo[index()]+'</svg>'}/>
  </Show>{p.label || "Календарь Mac"}</span>;
}
function Recent(p) {
  const m = p.item;
  const status=()=>desk().team.reviews.find(r=>r.id===m.id)?.status;
  const draft=()=>status()==="draft";
  const label=()=>m.warning?"Проверить запись":draft()?"На проверку":status()==="confirmed"?"Для команды":status()==="copied"?"Скопировано":status()==="sent"?"Проверено":m.status;
  return <Button class="event recentRow" onClick={()=>p.open(m.id)}>
    <span class="recentIcon" style={{"--folder":colorOf(m.project)}}><Glyph name={m.warning?"triangle-alert":m.audio?"audio-lines":"file-text"}/></span>
    <span class="eventName">{m.title}<small>{[m.project,m.duration!=="00:00"&&m.duration].filter(Boolean).join("  ·  ")}</small></span>
    <span class="recentStatus" classList={{needsReview:draft()||m.warning,verified:status()==="sent" && !m.warning}}>
      <Glyph name={m.warning?"triangle-alert":draft()?"file-pen-line":status()==="sent"?"circle-check":status()?"send":"file-text"}/>{label()}
    </span>
    <span class="recentDate">{m.date}</span><Glyph name="chevron-right"/>
  </Button>;
}
export function Day(p) {
  const [current,tick]=createSignal(Date.now());
  const now=()=>desk().demoTime || current();
  const timer = setInterval(()=>tick(Date.now()),15000);
  onCleanup(()=>clearInterval(timer));
  const rows = createMemo(()=>desk().today.filter(m=>m.to>now()).map(m=>({
    ...m,start:clock(m.from),end:clock(m.to),min:Math.round((m.to-m.from)/60000)
  })));
  const next=()=>rows()[0];
  const recent = () => (desk().recent || desk().items).slice(0,rows().length>1 ? 3 : 4);
  const reminder=()=>pending().find(r=>r.remindAt && r.remindAt<=Date.now());
  const handle=m=>post("appointment",m.id);
  const connect=()=>post("agenda");
  return <div class="today home">
    <div class="dayHeading"><div><h1>Сегодня</h1><div class="subline">{day(now())}</div></div><Capture/></div>
    <div class="signal">
      <div class="art" aria-hidden="true"><div class="wave" innerHTML={waveform}/><img src={shini} alt=""/></div>
      <Show when={next()} fallback={<>
        <Show when={desk().settings.studio && !desk().total && !desk().calendarReady} fallback={<>
        <span class="eyebrow"><Glyph name="calendar-days"/>Расписание</span>
        <h2>{desk().calendarReady?"На сегодня всё":"Подключите календарь"}</h2>
        <div class="details">{desk().calendarReady?"Запланированных встреч больше нет.":"Встречи из Google и iCloud появятся рядом с записями."}</div>
        <div class="actionLine">
          <Button class="inkBtn" disabled={desk().busy} onClick={connect}><Glyph name="calendar-days"/>Открыть календарь</Button>
        </div>
        </>}>
          <span class="eyebrow"><Glyph name="audio-lines"/>Shini Light Studio</span>
          <h2>Запись под рукой</h2>
          <div class="details">Попробуйте паузу и метки без доступа к микрофону.</div>
          <div class="actionLine">
            <Button class="inkBtn" disabled={desk().busy} onClick={()=>post("islandDemo")}><Glyph name="play"/>Попробовать островок</Button>
          </div>
        </Show>
      </>}>
        {event=><>
          <span class="eyebrow"><span class="pulse"/>{when(event().from,now())}</span>
          <h2 title={event().title}>{event().title}</h2>
          <div class="details"><Glyph name="clock"/>{event().start} – {event().end}<span class="sep"/><Provider label={event().service}/></div>
          <div class="actionLine">
            <Button class="inkBtn" disabled={desk().busy} onClick={()=>handle(event())}>Подготовить запись<Glyph name="arrow-up-right"/></Button>
            <Show when={event().invited}><span class="nInvited"><Glyph name="users"/>{event().invited} {new Intl.PluralRules("ru").select(event().invited)==="one"?"приглашённый":"приглашённых"}</span></Show>
          </div>
        </>}
      </Show>
    </div>
    <div class="dayColumns" classList={{hasAgenda:!!next()}}>
    <Show when={next()}><div class="dayAgenda">
      <div class="rowHead"><h2>{rows().length>1?"Дальше сегодня":"Календарь"}</h2>
        <Button class="subtle" disabled={desk().busy} onClick={connect}><Glyph name="calendar-days"/>Весь месяц<Glyph name="chevron-right"/></Button>
      </div>
      <For each={rows().slice(1)} fallback={<p class="helper">Других встреч сегодня нет.</p>}>{m=>
        <Button class="event calendarRow" disabled={desk().busy} onClick={()=>handle(m)}>
          <span class="eventTime">{m.start}<small>{m.end}</small></span><span class="stripe" style={{background:shades[Math.max(0,service.indexOf(m.service))]}}/>
          <span class="eventName">{m.title}<small><Provider label={m.service||m.calendar}/></small></span>
          <span class="length">{m.min} мин</span><Glyph name="chevron-right"/>
        </Button>}
      </For>
    </div></Show>
    <div class="dayRecent">
    <Show when={reminder()}>{r=><div class="promptCard">
      <span class="reviewSymbol"><Glyph name="bell"/></span>
      <div><b>{r().status==="draft"?"Проверить итоги":"Текст для команды"}</b><small>{r().title}</small></div>
      <Button class="outline" onClick={()=>p.open(r().id)}>Открыть</Button>
    </div>}</Show>
    <Show when={desk().total} fallback={<>
      <div class="rowHead"><h2>Перед первой записью</h2></div>
      <Show when={desk().settings.studio && !desk().calendarReady && !next()}>
        <Button class="event" disabled={desk().busy} onClick={connect}><span class="recentIcon"><Glyph name="calendar-days"/></span>
          <span class="eventName">Подключить календарь<small>Google Календарь, iCloud и другие календари Mac</small></span><Glyph name="chevron-right"/></Button>
      </Show>
      <Button class="event" disabled={desk().busy} onClick={()=>post("access")}><span class="recentIcon"><Glyph name="mic"/></span>
        <span class="eventName">Проверить звук<small>Выберите микрофон и проверьте, слышно ли собеседников.</small></span><Glyph name="chevron-right"/></Button>
      <Show when={!desk().settings.speechReady || !desk().settings.summaryReady}>
        <Button class="event" disabled={desk().busy} onClick={()=>p.options(desk().settings.speechReady?"Итоги встречи":"Транскрипция")}><span class="recentIcon"><Glyph name="sparkles"/></span>
          <span class="eventName">Настроить обработку<small>Подготовьте расшифровку и итоги встреч.</small></span><Glyph name="chevron-right"/></Button>
      </Show>
    </>}>
      <div class="rowHead"><h2>Недавние встречи</h2><Button class="subtle" onClick={()=>p.folder("")}>Все встречи<Glyph name="arrow-right"/></Button></div>
      <For each={recent()}>{m=><Recent item={m} open={p.open}/>}</For>
    </Show>
    </div>
    </div>
  </div>;
}
