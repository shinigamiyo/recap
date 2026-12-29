import { useState, useRef, useEffect } from 'react';
import { ArrowDown, ArrowRight, ArrowDownRight, Command, Download, Menu, X } from 'lucide-react';
import { Apple, Github } from './Platform';
import { source } from './story';
import { Portrait } from './LinksStory';
import { Ink, useStylus } from './Stylus';

export function Logo({word = false}) {
  return <a className="logo" href="#top" aria-label="Recap, в начало">
    {word ? <img className="wordmark" width="111" height="37" alt="Recap" src="/wordmark.svg"/>
      : <i><img width="70" height="70" alt="" src="/recap.svg"/></i>}
  </a>;
}

function Thread({kind}) {
  return kind==='side'?<svg className="thread side-thread" viewBox="0 0 270 105" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d="M2 101H76 Q101 101 101 76 V29 Q101 4 126 4 H270" />
    <path className="spark-trail" pathLength="100" d="M2 101H76 Q101 101 101 76 V29 Q101 4 126 4 H270"/>
    <circle cx="2" cy="101" r="5"/>
  </svg>:<svg className="thread elbow" viewBox="0 0 112 100" preserveAspectRatio="none" aria-hidden="true" fill="none">
    <path d="M6 6 V72 Q6 94 28 94H105"/>
    <path className="spark-trail" pathLength="100" d="M6 6 V72 Q6 94 28 94H105"/>
    <circle cx="6" cy="6" r="5"/>
    <path className="tip" d="M112 94L102 89V99Z" />
  </svg>;
}
function LinkHeader({theme,download}){
  const [open,setOpen]=useState(false);
  const rail=useRef(null),trigger=useRef(null);
  useEffect(()=>{
    if(!open)return;
    rail.current?.querySelector('nav a')?.focus({preventScroll:true});
    const away=e=>{if(!rail.current?.contains(e.target))setOpen(false)};
    const escape=e=>{if(e.key==='Escape'){setOpen(false);trigger.current.focus()}};
    document.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',away);
    document.addEventListener('focusin',away);
    return ()=>{
      document.removeEventListener('keydown',escape);
      document.removeEventListener('pointerdown',away);
      document.removeEventListener('focusin',away);
    };
  },[open]);
  return <header className="rail" ref={rail} data-expanded={open}>
    <Logo word/>
    <nav id="links-menu" aria-label="Основное меню" onClick={()=>setOpen(false)}>
      <a href="#demo">Пример встречи</a><a href="#inside">Интерфейс</a><a href="#faq">Вопросы</a>
    </nav>
    <div className="rail-end">
      <a href={source} aria-label="Код на GitHub"><Github/></a>
      {theme}
      <button className="rail-download" type="button" onClick={()=>{setOpen(false);download()}}><Download size={15}/>Скачать</button>
      <button ref={trigger} className="rail-menu" type="button" aria-controls="links-menu" aria-expanded={open} aria-label={open?'Закрыть меню':'Открыть меню'} onClick={()=>setOpen(!open)}>
        {open?<X size={18}/>:<Menu size={18}/>}
      </button>
    </div>
  </header>
}
export function LinkHero({theme,download,current,index,choose}) {
  const hero=useRef(null);
  useStylus(hero);
  const [active,show]=useState(false);
  const position = active?index:1;
  function move(i) { show(true);choose(i); }
  const next=()=>move((position+1)%3);
  return <section className="hero link-hero" aria-label="Recap" ref={hero}>
    <LinkHeader theme={theme} download={download}/>
    <div className="link-center">
      <h1 className="puzzle" aria-label="Что решили на встрече?">
        <span className="puzzle-line">
          <span>Что</span>
          <button type="button" className="green-key" onClick={next} aria-label="Следующая договорённость" title="Следующая договорённость"><ArrowRight strokeWidth={1.4}/></button>
          <span className="ranger" style={{'--value':position/2}}>
            <i className="ranger-fill"/><i className="ranger-dial"><i/></i>
            <input type="range" min="0" max="2" value={position} step="1" onChange={e=>move(Number(e.target.value))}
              onClick={()=>{if(!active)move(position)}} aria-label="Выберите одну из трёх договорённостей" aria-valuetext={'Задача '+(position+1)+' из 3'}/>
          </span>
        </span>
        <span className="puzzle-line">
          <button type="button" className="sun-key" aria-label="Показать или скрыть пример" title="Пример договорённости" onClick={()=>active?show(false):move(0)} aria-pressed={active}><Thread kind="elbow"/></button>
          <span>решили</span>
          <button type="button" className="wire-key" onClick={next} aria-label="Следующая задача" title="Следующая задача">
            <i className="socket"><i style={{'--n':position}}/></i><Thread kind="side"/>
          </button>
        </span>
        <span className="puzzle-line">
          <a className="twin" href="#demo" aria-label="Перейти к списку задач" title="К задачам встречи"><i/><i/><b><Command strokeWidth={2}/></b></a>
          <span className="ink-title">на встрече?</span>
        </span>
      </h1>
      <div aria-live="polite" className="puzzle-output">
        {active ? <a href="#demo" key={index}>
          <span><Portrait index={index}/>{current[0]} · {current[4]}</span>{current[3]} <ArrowDownRight size={18}/></a>
          :<p>Recap запишет встречу на Mac и покажет,<br/>кто что обещал и к какому сроку.</p>}
      </div>
      <div className="hero-buttons">
        <button type="button" className="solid" onClick={download}><Apple/>Скачать для Mac</button>
        <a className="example-jump" href="#demo">
          <span className="headshots">{[0,1,2].map(n=><Portrait key={n} index={n}/>)}</span>
          Пример встречи <ArrowDown size={16}/>
        </a>
      </div>
    </div>
    <Ink/>
  </section>;
}
