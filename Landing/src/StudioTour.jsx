import { useState, useRef, useEffect } from 'react';
import { CalendarDays, Folders, MessagesSquare, Sparkles, Maximize2, Minimize2 } from 'lucide-react';
import SegmentedTools from './forma/SegmentedTools';
import { StudioSketch, DrawingHand, studioScene } from './StudioSketch';
import { useScene } from './motion';

const screens=[
  {id:'summary',label:'Итоги',icon:Sparkles},
  {id:'transcript',label:'Текст',icon:MessagesSquare},
  {id:'library',label:'Проекты',icon:Folders},
  {id:'calendar',label:'Календарь',icon:CalendarDays}
];
const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Пример Recap</title></head><body><script src="/workspace.js"></script></body></html>';

export function StudioTour({done,setDone}){
  const area=useRef(null),surface=useRef(null),client=useRef(null),toggle=useRef(null);
  const current=useRef('summary');
  const [wide,expand]=useState(false);
  const [screen,navigate]=useState('summary');
  const [failed,fail]=useState(false);
  useEffect(()=>{
    const entry=new URLSearchParams(window.location.search).get("view");
    if(["calendar","library","product","today"].includes(entry))current.current=entry;
    if(client.current.contentWindow.recap)bind();
  },[]);
  useScene(area,studioScene);
  function select(next){
    current.current=next;
    navigate(next);
    client.current.contentWindow.recap?.shortcut(next);
  }
  function bind(){
    const win=client.current.contentWindow;
    if(!win.recap){if(win.location.href!=="about:blank")fail(true);return}
    fail(false);
    navigate(current.current==='product'?'library':current.current);
    win.recap.changed=navigate;
    win.recap.update=keys=>setDone([...keys]);
    win.recap.sync(document.documentElement.dataset.theme,done);
    win.recap.shortcut(current.current);
    const ready=()=>area.current?.dispatchEvent(new window.Event('recap-ready'));
    win.requestAnimationFrame(ready);
    win.document.fonts?.ready.then(ready);
  }
  useEffect(()=>{
    const sync=()=>client.current?.contentWindow.recap?.sync(document.documentElement.dataset.theme,done);
    sync();
    const observer=new MutationObserver(sync);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    return ()=>observer.disconnect();
  },[done]);
  useEffect(()=>{
    if(!wide)return;
    const frame=surface.current;
    const outside=[];
    for(let child=frame;child?.parentElement&&child!==document.body;child=child.parentElement){
      for(const sibling of child.parentElement.children){
        if(sibling!==child&&!sibling.hasAttribute('inert')){
          sibling.setAttribute('inert','');outside.push(sibling);
        }
      }
    }
    const win=client.current.contentWindow;
    const restore=e=>{
      if(e.key==='Escape'&&!win.document.querySelector('dialog[open],.folderDialog,.surface')){
        e.preventDefault();e.stopPropagation();expand(false);
      }
    };
    document.addEventListener('keydown',restore);
    win.addEventListener('keydown',restore,true);
    toggle.current.focus({preventScroll:true});
    return ()=>{
      for(const el of outside)el.removeAttribute('inert');
      document.removeEventListener('keydown',restore);
      win.removeEventListener('keydown',restore,true);
      toggle.current?.focus({preventScroll:true});
    };
  },[wide]);
  return <section className="studio-tour" ref={area} id="inside" aria-labelledby="inside-heading">
    <div className="studio-panel">
      <h2 id="inside-heading">Внутри Recap</h2>
      <div onClickCapture={e=>{
        const item=e.target.closest('button[aria-checked=true]');
        if(item)select(screens.find(s=>s.label===item.title).id);
      }}>
        <SegmentedTools label="Разделы Recap" options={screens} value={screen} onChange={select}/>
      </div>
      <div ref={surface} className="studio-frame" data-screen={screen} data-wide={wide}
        role={wide?'dialog':'region'} aria-modal={wide||undefined} aria-label="Интерактивный пример приложения">
        <div className="canvas-plane">
          <div className="shot-plane">
            <iframe title="Recap с вымышленными встречами" ref={client} className="tour-workspace"
              srcDoc={html} onLoad={bind} loading="lazy"/>
            {failed&&<p role="status" className="tour-failed">Не удалось загрузить пример. Обновите страницу.</p>}
            <StudioSketch/>
          </div>
          <DrawingHand/>
          <div className="tour-foot"><span>Демо с вымышленными встречами. Календарь, запись и ответы ИИ работают на примерах.</span>
            <button type="button" ref={toggle} onClick={()=>expand(!wide)}>
              {wide?<Minimize2/>:<Maximize2/>}{wide?'Свернуть':'Развернуть'}
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
