import { useState, useRef, useEffect } from 'react';
import { CalendarDays, LayoutList, MessagesSquare, Sparkles } from 'lucide-react';
import SegmentedTools from './forma/SegmentedTools';
import { StudioSketch, DrawingHand, studioScene } from './StudioSketch';
import { useScene } from './motion';
import StudioDesk from './StudioDesk';

const screens=[
  {id:'summary',label:'Итоги',icon:Sparkles},
  {id:'transcript',label:'Текст',icon:MessagesSquare},
  {id:'library',label:'Встречи',icon:LayoutList},
  {id:'calendar',label:'Календарь',icon:CalendarDays}
];

export function DeskFrame({brand,...props}){
  const [wide,expand]=useState(false);
  const surface=useRef(null);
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
    const restore=e=>{if(e.key==='Escape')expand(false)};
    document.addEventListener('keydown',restore);
    return ()=>{
      for(const el of outside)el.removeAttribute('inert');
      document.removeEventListener('keydown',restore);
    };
  },[wide]);
  return <div ref={surface} className="studio-frame" data-screen={props.screen} data-wide={wide}
    role={wide?'dialog':'region'} aria-modal={wide||undefined} aria-label="Интерактивный пример приложения">
    <div className="canvas-plane">
      <div className="shot-plane">
        <StudioDesk {...props} {...{brand,wide,expand}}/>
        {!brand&&<StudioSketch/>}
      </div>
      {!brand&&<DrawingHand/>}
    </div>
  </div>
}
export function useDesk(){
  const [screen,navigate]=useState('summary');
  const [id,choose]=useState(0);
  return {screen,navigate,id,choose};
}
export function StudioTour(props){
  const area=useRef(null);
  const desk=useDesk();
  useScene(area,studioScene);
  const value=desk.screen==='tasks'?'library':desk.screen==='notes'?'summary':desk.screen;
  return <section className="studio-tour" ref={area} id="inside" aria-labelledby="inside-heading">
    <div className="studio-panel">
      <h2 id="inside-heading">Внутри Recap</h2>
      <div onClick={e=>{
        if(value!==desk.screen && e.target.closest('button[aria-checked="true"]'))desk.navigate(value);
      }}><SegmentedTools label="Разделы Recap" options={screens} value={value}
        onChange={screen=>desk.navigate(screen)}/></div>
      <DeskFrame {...props} {...desk}/>
    </div>
  </section>
}
