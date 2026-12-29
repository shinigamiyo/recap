import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ArrowUp, ArrowUpRight, BookOpen, CalendarDays, Check, ChevronDown, ChevronRight, Clock3, Copy,
  FileText, Folder, ListChecks, Maximize2, Minimize2, PanelLeft, Search, Sparkles, Video, X } from 'lucide-react';
import { Portrait } from './LinksStory';
import { calls, clean, answerFor, person } from './meetingData';
import { stamp } from './story';
import { InkMark } from './StudioSketch';

const projectNames=[...new Set(calls.map(c=>c.project))];
const insideTabs=[['summary','Итоги'],['transcript','Расшифровка'],['notes','Заметки']];
const isDetail=screen=>insideTabs.some(([k])=>k===screen);
const navItems=[['calendar','Календарь',CalendarDays],['library','Все встречи',BookOpen],['tasks','Задачи',ListChecks]];

function Icon({label,children,active,css='',...props}) {
  return <button type="button" className={'sd-icon '+css} title={label} aria-label={label} aria-pressed={active} {...props}>{children}</button>
}
function Brand({brand}) {
  return <span className="sd-brand">{brand?<><brand.Mark/>{brand.name}</>:<img className="wordmark" src="/wordmark.svg" alt="Recap" width="83" height="28"/>}</span>
}
function Find({query,search,label='Поиск встреч'}){
  return <label className="sd-find"><Search size={16}/>
    <input type="search" aria-label={label} placeholder={label} value={query} onChange={e=>search(e.target.value)}/>
  </label>
}
function Sidebar({brand,active,theme,screen,go,select,remaining,query,search,project,filter,hide}){
  return <aside className="sd-sidebar" aria-label="Библиотека">
    <div className="sd-line sd-brand-row"><Brand brand={brand}/><Icon label="Скрыть меню встреч" onClick={hide}><PanelLeft/></Icon></div>
    <Find query={query} search={search}/>
    <nav aria-label="Разделы приложения">
      {navItems.map(([id,text,Glyph])=>
        <button type="button" key={id} onClick={()=>go(id)} aria-pressed={screen===id&&!project}><Glyph/>{text}{id==='tasks'&&<small>{remaining}</small>}</button>)}
    </nav>
    <div className="sd-group"><strong>Проекты</strong>
      {projectNames.map((name,i)=><button type="button" key={name} onClick={()=>filter(name)} aria-pressed={project===name&&screen==='library'}>
        <Folder className={'sd-folder-'+i}/>{name}
      </button>)}
    </div>
    <div className="sd-group"><strong>Недавние</strong>
      {calls.map(({title},i)=><button type="button" onClick={()=>select(i)} aria-pressed={isDetail(screen)&&active===i} key={title}>
        <FileText/><span>{title}</span>
      </button>)}
    </div>
    <div className="sd-side-bottom">Светлая тема{theme}</div>
  </aside>
}

function TimeLink({sec,jump,pin=false}){
  return <button type="button" className={'sd-time'+(pin?' source-pin':'')} aria-label={pin?'К реплике Марка на 04:53':'К реплике на '+stamp(sec)} onClick={()=>jump(sec)}>
    {stamp(sec)}{pin&&<InkMark/>}
  </button>
}
function Tasks({call,id,jump,done,toggleTask,draw=false}){
  return <div className="sd-tasks">{call.tasks.map(([who,text,when,time])=>{
    const checked=done.includes(id+'-'+who);
    return <div className="sd-row" key={time} data-checked={checked}>
      <label><input type="checkbox" checked={checked} aria-label={text} onChange={()=>toggleTask(id,who)}/><span className="sd-box"><Check size={12}/></span>
        <span className="sd-task-label">{text}</span></label>
      <span className="sd-who"><Portrait index={who}/>{person(who)}</span>
      <span className="sd-due">{when}</span>
      <TimeLink sec={time} jump={sec=>jump(sec,id)} pin={draw&&id===0&&who===2}/>
    </div>
  })}</div>
}

function Summary({call,id,jump,done,toggleTask}){
  return <div className="sd-notes-body">
    <h4>Коротко</h4>
    <div className="sd-brief">{call.summary}</div>
    <h4>Что решили</h4>
    <div className="sd-statement">{call.decision}<TimeLink sec={call.source} jump={jump}/></div>
    <h4>Задачи</h4>
    <Tasks {...{call,id,jump,done,toggleTask}} draw/>
  </div>
}
function Transcript({call,focus,seq}){
  const [query,search]=useState('');
  const current=useRef(null);
  useEffect(()=>{
    // Scroll the transcript only, never the outer landing page.
    const row=current.current;
    if(!row)return;
    const scroller=row.closest('.sd-scroll');
    scroller.scrollTop=Math.max(0,row.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop-(scroller.clientHeight-row.offsetHeight)*.5);
  },[focus,seq]);
  const shown=call.lines.filter(([,who,text])=>clean(person(who)+' '+text).includes(clean(query)));
  return <div className="sd-text">
    <Find query={query} search={search} label="Поиск в расшифровке"/>
    {shown.map(([t,who,text])=><div key={t} className="sd-phrase" data-time={t} data-current={focus===t} ref={focus===t?current:null}>
      <Portrait index={who}/><div><b>{person(who)}</b><time>{stamp(t)}</time><p>{text}</p></div>
    </div>)}
    {!shown.length&&<p className="sd-empty">Такой фразы нет. Попробуйте другое слово.</p>}
  </div>
}

function Clips({refs,call,jump}){
  const [selected,expand]=useState(refs[0]);
  return refs.length>0&&<div className="sd-sources">
    <div><BookOpen size={14}/>Источники <span>{refs.length}</span></div>
    {refs.map(t=>{
      const [,who,line]=call.lines.find(([s])=>s===t);
      const expanded=selected===t;
      return <div className="sd-cite" key={t}>
        <button type="button" aria-expanded={expanded} onClick={()=>expand(expanded?null:t)}>
          <time>{stamp(t)}</time><b>{person(who)}</b>{!expanded&&<span>{line}</span>}<ChevronDown size={14}/>
        </button>
        {expanded&&<div><p>{line}</p><button className="sd-to-line" type="button" onClick={()=>jump(t)}>К реплике <ArrowUpRight size={14}/></button></div>}
      </div>
    })}
  </div>
}
function Assistant({call,brand,history,add,jump,hide}){
  const [draft,setDraft]=useState('');
  const feed=useRef(null);
  useEffect(()=>{
    if(history.length>1){
      const f=feed.current, last=f.lastElementChild;
      f.scrollTop+=last.getBoundingClientRect().top-f.getBoundingClientRect().top-6;
    }
  },[history.length]);
  const ask=q=>{const value=q.trim();if(value){add(value);setDraft('')}};
  const known=answerFor(call,history.at(-1))[0];
  return <aside className="sd-ask" aria-label="Чат по встрече">
    <div className="sd-line"><strong><Sparkles size={18}/>Спросить {brand?.name||'Recap'}</strong>
      <Icon label="Скрыть чат" onClick={hide}><X/></Icon>
    </div>
    <div className="sd-feed" ref={feed} role="log" aria-label="Ответы по встрече">
      {history.map((q,i)=>{
        const [,text,refs]=answerFor(call,q);
        return <div className="sd-exchange" key={i+q}>
          <div className="sd-bubble">{q}</div>
          <p>{text}</p>
          <Clips refs={refs} call={call} jump={jump}/>
        </div>
      })}
    </div>
    <div className="sd-suggestions">
      {call.faq.filter(([q])=>q!==known).slice(0,2).map(([q])=><button type="button" onClick={()=>ask(q)} key={q}>{q}<ArrowUpRight size={14}/></button>)}
    </div>
    <form className="sd-composer" onSubmit={e=>{e.preventDefault();ask(draft)}}>
      <input value={draft} maxLength={200} onChange={e=>setDraft(e.target.value)} aria-label="Спросить о встрече" placeholder="Спросить о встрече…"/>
      <button type="submit" disabled={!draft.trim()} aria-label="Спросить"><ArrowUp size={17}/></button>
    </form>
  </aside>
}

function Library({query,search,select,project,filter,accepted}){
  const matches=calls.filter(c=>(!project||c.project===project)&&clean([c.title,c.project,c.summary,...c.lines.map(([,p,line])=>person(p)+' '+line)].join(' ')).includes(clean(query)));
  return <div>
    <h3>{project||'Все встречи'}</h3>
    <Find query={query} search={search} label="Поиск по названию и тексту"/>
    <div className="sd-filters">
      {['',...projectNames].map(p=><button type="button" key={p} aria-pressed={p===project} onClick={()=>filter(p)}>{p||'Все'}</button>)}
    </div>
    {matches.map(c=><button type="button" className="sd-entry" key={c.title} onClick={()=>select(calls.indexOf(c))}>
      <FileText size={18}/>
      <span><b>{c.title}</b><small>{c.day} ноября · {c.project}{accepted[calls.indexOf(c)]?' · Подтверждено':''}</small></span>
      <time>{c.time}</time><ChevronRight size={16}/>
    </button>)}
    {!matches.length&&<div className="sd-empty">Встреч не найдено. <button type="button" onClick={()=>{search('');filter('')}}>Сбросить поиск</button></div>}
  </div>
}
function Calendar({select,day,pick}){
  const list=calls.filter(c=>c.day===day);
  return <div>
    <h3>Ноябрь 2026</h3>
    <div className="sd-calendar">
      {['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=><span key={d}>{d}</span>)}
      {Array.from({length:30},(_,i)=><button type="button" key={i} style={i===0?{gridColumn:7}:undefined} onClick={()=>pick(i+1)}
        aria-label={i+1+' ноября'} data-record={calls.some(c=>c.day===i+1)} aria-pressed={i+1===day}>{i+1}</button>)}
    </div>
    <h4>{day} ноября</h4>
    {list.map(c=><button type="button" key={c.title} className="sd-entry" onClick={()=>select(calls.indexOf(c))}>
      <time>{c.at}</time><span><b>{c.title}</b><small>{c.time} · {c.project}</small></span><ChevronRight size={16}/>
    </button>)}
    {!list.length&&<p className="sd-empty">На этот день записей нет. Встречи отмечены точками.</p>}
  </div>
}

export default function StudioDesk({brand,theme,screen,navigate,id,choose,done,toggleTask,wide,expand}){
  const [side,toggleSide]=useState('auto');
  const [chat,toggleChat]=useState('auto');
  const [day,pick]=useState(calls[id].day);
  const [query,setQuery]=useState(''),[project,setProject]=useState('');
  const [accepted,approve]=useState({});
  const [notes,write]=useState(calls.map(c=>c.note));
  const [threads,update]=useState(calls.map(c=>[c.question]));
  const [copy,setCopy]=useState('');
  const [target,seek]=useState({when:null,seq:0,id:0});
  const [replay,reveal]=useState(0);
  const desk=useRef(null),scroller=useRef(null);
  const call=calls[id];
  const detail=isDetail(screen);
  const hide=()=>{toggleSide('auto');toggleChat(v=>v==='open'?'auto':v)};
  const go=tab=>{
    if(tab==='calendar')pick(call.day);
    setQuery('');setProject('');hide();navigate(tab);
    if(tab==='transcript')seek({when:null,seq:0,id});
  };
  const filter=p=>{setProject(p);navigate('library');hide()};
  const search=text=>{
    setQuery(text);navigate('library');
    if(side==='open'&&desk.current?.clientWidth<710) {
      requestAnimationFrame(()=>desk.current?.querySelector('.sd-scroll .sd-find input')?.focus({preventScroll:true}));
    }
  };
  const select=n=>{choose(n);go('summary')};
  const jump=(t,n=id)=>{choose(n);seek(old=>({when:t,seq:old.seq+1,id:n}));navigate('transcript');hide()};
  const add=q=>update(old=>old.map((list,i)=>i===id?[...list.slice(-7),q]:list));
  const remaining=calls.reduce((n,c)=>n+c.tasks.length,0)-done.length;
  useEffect(()=>{
    if(screen!=='transcript'&&scroller.current)scroller.current.scrollTop=0;
    hide();setCopy('');
  },[screen,id]);
  useEffect(()=>{
    if(!copy)return;
    const timer=setTimeout(()=>setCopy(''),2300);
    return ()=>clearTimeout(timer);
  },[copy]);
  const copyText=async()=>{
    const text=screen==='summary'?[call.summary,call.decision,...call.tasks.map(([n,task,when])=>person(n)+' · '+task+' · '+when)].join('\n'):
      screen==='notes'?notes[id]:call.lines.map(([s,w,l])=>stamp(s)+'  '+person(w)+'  '+l).join('\n');
    try{await navigator.clipboard.writeText(text);setCopy('Скопировано')}
    catch{setCopy('Выделите текст вручную')}
  };
  const toggleMenu=()=>{toggleChat(v=>v==='open'?'auto':v);toggleSide('open')};
  const ask=()=>{toggleSide('auto');toggleChat('open')};
  const showAnswer=()=>{
    ask();
    if(threads[id].at(-1)!==call.question)add(call.question);
    reveal(n=>n+1);
  };
  return <div className="sd-desk" ref={desk} data-side={side} data-chat={chat} data-detail={detail}
    onKeyDown={e=>{if(e.key==='Escape'&&(side==='open'||chat==='open')){e.stopPropagation();hide()}}}>
    {(side==='open'||chat==='open')&&<button type="button" className="sd-shield" onClick={hide} aria-label="Вернуться к встрече"/>}
    <Sidebar {...{brand,active:id,theme,screen,go,select,remaining,search,query,project,filter}}
      hide={()=>toggleSide('closed')}/>
    <div className="sd-main">
      <div className="sd-line sd-bar">
        <Icon label="Меню встреч" css="sd-menu-icon" onClick={toggleMenu}><PanelLeft/></Icon>
        <div className="sd-compact-brand"><Brand brand={brand}/></div>
        <button type="button" className="sd-back" onClick={()=>detail?go('library'):select(id)}>
          <ArrowLeft size={15}/>{detail?'Все встречи':'К встрече'}
        </button>
        {detail&&<button type="button" className="sd-project" onClick={()=>filter(call.project)}><ChevronRight size={14}/><Folder size={14}/>{call.project}</button>}
        <div className="sd-tray">
          {detail&&<Icon label={'Спросить '+(brand?.name||'Recap')} css="sd-chat-icon" onClick={ask}><Sparkles/></Icon>}
          <Icon label={wide?'Свернуть окно':'Развернуть окно'} onClick={()=>expand(!wide)}>{wide?<Minimize2/>:<Maximize2/>}</Icon>
        </div>
      </div>
      {detail&&<div className="sd-top">
        <h3>{call.title}</h3>
        <div className="sd-meta">
          <span><CalendarDays/>{call.day} ноября<span className="sd-year"> 2026 г.</span> в {call.at}</span>
          <span><Clock3/>{call.time}</span><span className="sd-kind"><Video/>Созвон</span>
          <div className="sd-people" aria-label="Илья, Денис и Марк">{[0,1,2].map(n=><Portrait key={n} index={n}/>)}</div>
        </div>
        <div className="sd-tabs">
          {insideTabs.map(([k,label])=><button key={k} type="button" data-tab={k} aria-pressed={screen===k} onClick={()=>go(k)}>{label}</button>)}
          <div className="sd-tray">
            <span className="sd-status" data-ok={!!accepted[id]}>{accepted[id]?'Подтверждено':'Черновик'}</span>
            <Icon label="Скопировать текст" onClick={copyText}>{copy==='Скопировано'?<Check/>:<Copy/>}</Icon>
          </div>
          {copy&&<span className="sd-toast" role="status">{copy}</span>}
        </div>
      </div>}
      <div className="sd-scroll" ref={scroller} tabIndex={0} aria-label="Содержимое встречи">
        {screen==='summary'&&<Summary {...{call,id,jump,done,toggleTask}}/>}
        {screen==='transcript'&&<Transcript key={id+'-'+target.seq} call={call} focus={target.id===id?target.when:null} seq={target.seq}/>}
        {screen==='notes'&&<div className="sd-notepad">
          <h4>Мои заметки</h4><textarea aria-label="Мои заметки" value={notes[id]} placeholder="Добавьте заметку…" maxLength={5000} onChange={e=>write(notes.map((v,n)=>n===id?e.target.value:v))}/>
          <p>Заметки в примере сохраняются до перезагрузки страницы.</p>
        </div>}
        {screen==='library'&&<Library {...{query,search,select,project,filter,accepted}}/>}
        {screen==='calendar'&&<Calendar {...{day,pick,select}}/>}
        {screen==='tasks'&&<div className="sd-all-tasks"><h3>Задачи</h3>
          {calls.map((c,n)=><div key={c.title}><h4><button type="button" onClick={()=>select(n)}>{c.title}<ChevronRight size={16}/></button></h4>
            <Tasks {...{call:c,id:n,jump,done,toggleTask}}/>
          </div>)}
        </div>}
      </div>
      {screen==='summary'&&<div className="sd-bottom">
        <button className="sd-question" type="button" onClick={showAnswer}><Sparkles size={15}/>{call.question}</button>
        <button className="sd-approve" type="button" aria-pressed={!!accepted[id]} onClick={()=>approve({...accepted,[id]:!accepted[id]})}>
          <Check size={15}/>{accepted[id]?'Итоги подтверждены':'Подтвердить итоги'}
        </button>
      </div>}
    </div>
    {detail&&<Assistant key={id+'-'+replay} {...{call,brand,history:threads[id],add,jump}} hide={()=>toggleChat('closed')}/>}
  </div>
}
