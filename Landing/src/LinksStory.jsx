import { useState, useRef } from 'react';
import { ArrowDownRight, Check, Clock3, Sparkles } from 'lucide-react';
import { stamp } from './story';
import { unit, useScene } from './motion';
import { launch } from './meetingData';
export function Portrait({index}) {
  return <img alt="" className="portrait" src={launch.lines[index][5]} width="44" height="44"/>;
}

function caseScene(el) {
  const rows=[...el.querySelectorAll('.route-row')];
  const wires=[...el.querySelectorAll('.route-lines .cable')];
  const hub=el.querySelector('.hub-button');
  const map=el.querySelector('.route-map');
  const small=matchMedia('(max-width: 760px)');
  const summary=el.querySelector('.agreed');
  let lit=false;
  return {
    paint(box,h,reduced){
      const compact=small.matches;
      const frame=map.getBoundingClientRect();
      const bounds=compact&&rows.map(item=>item.getBoundingClientRect());
      const base=summary.getBoundingClientRect();
      if(frame.top>h&&lit){
        lit=false;
        map.classList.remove('arriving');
      }
      if(!lit&&!reduced&&!compact&&frame.top<h*.57&&frame.bottom>h*.25){
        lit=true;
        map.classList.add('arriving');
      }
      rows.forEach((row,i)=>{
        const local=compact ? (h*.99-bounds[i].top)/Math.min(h*.34,199) :
          (h*.98-frame.top-i*Math.min(frame.height*.21,h*.14))/Math.min(h*.33,255);
        const t=reduced ? 1 : unit(local);
        const ink=t*t*(3-2*t);
        row.style.setProperty('--reveal',ink.toFixed(3));
        if(!compact)wires[i].style.setProperty('--reveal',ink.toFixed(3));
        row.style.setProperty('--appear',unit(ink*2.7).toFixed(3));
        row.style.setProperty('--arrive',unit((ink-.35)/.65).toFixed(3));
      });
      const center=reduced ? 1 : unit((h*.94-frame.top)/Math.min(h*.43,280));
      hub.style.setProperty('--pop',center.toFixed(3));
      summary.style.setProperty('--enter',reduced ? '1' : unit((h*.98-base.top)/125).toFixed(3));
    }
  };
}

function Cables({index,cycle}) {
  return <svg className="route-lines" viewBox="0 0 360 360" fill="none" preserveAspectRatio="none" aria-hidden="true">
    {[60,180,300].map((y,i)=>{
      const d='M0 '+y+' C96 '+y+' 79 180 180 180 S266 '+y+' 360 '+y;
      return <g className={'cable person-'+i+(index===i?' live':'')} key={y}>
        <path className="cable-dots" d={d}/>
        <path pathLength="1" className="cable-ink" d={d}/>
        <path pathLength="1" className="bead" d={d}/>
        <path pathLength="100" className="arrival-dot" d={d}/>
        {index===i&&cycle>0&&<path pathLength="100" className="pulse" d={d} key={cycle}/>}
      </g>
    })}
  </svg>;
}

export function FeatureCall({meeting,index,choose,done,toggleTask}){
  const area=useRef(null);
  const [cycle,setCycle]=useState(0);
  useScene(area,caseScene);
  const steps=meeting.lines;
  function pick(i){
    choose(i);setCycle(n=>n+1);
  }
  function toggle(i){
    pick(i);toggleTask(0,i);
  }
  return <section className="feature-case" ref={area} id="demo" aria-labelledby="example-heading">
    <div className="case-head">
      <div className="case-meta"><span>Пример встречи</span><i/><Clock3 size={15}/>05:27</div>
      <h2 id="example-heading">{meeting.title}</h2>
      <p>Банк ещё проверяет приём платежей. Что успеем запустить в пятницу?</p>
    </div>
    <div className="route-map">
      <Cables index={index} cycle={cycle}/>
      <button type="button" className="hub-button" onClick={()=>pick((index+1)%steps.length)} aria-label="Следующая реплика" title="Следующая реплика">
        <img alt="" width="58" height="58" src="/recap.svg"/>
      </button>
      {steps.map(([name,time,text,task,date],i)=>{
        const active=index===i, checked=done.includes('0-'+i);
        return <div key={name} className={'route-row person-'+i+(active?' chosen':'')}>
          <button type="button" className="speaker" aria-pressed={active} onClick={()=>pick(i)} aria-controls={'commitment-'+i}>
            <Portrait index={i}/>
            <span className="said"><span className="by"><b>{name}</b><time>{stamp(time)}</time></span>
              <span className="words">{text}</span>
            </span>
          </button>
          <div className={'commitment'+(checked?' done':'')} id={'commitment-'+i}>
            <svg className="mobile-turn" aria-hidden="true" fill="none" viewBox="0 0 56 50" preserveAspectRatio="none">
              <path d="M4 0V22 Q4 50 32 50 H56" className="cable-dots"/>
              <path pathLength="1" d="M4 0V22 Q4 50 32 50 H56" className="cable-ink"/>
              <path pathLength="1" d="M4 0V22 Q4 50 32 50 H56" className="bead"/>
              {active&&cycle>0&&<path key={cycle} pathLength="100" d="M4 0V22 Q4 50 32 50 H56" className="pulse"/>}
            </svg>
            <button type="button" role="checkbox" className="tick" aria-checked={checked} aria-label={task} onClick={()=>toggle(i)}><span><Check size={17} strokeWidth={2.6}/></span></button>
            <button type="button" className="owner" aria-pressed={active} onClick={()=>pick(i)}>
              <strong>{task}</strong><span>{name}<i/>{date}</span>
            </button>
          </div>
        </div>;
      })}
    </div>
    <div className="agreed">
      <div><Sparkles size={18}/><span>Решили</span></div>
      <p>В пятницу откроем кабинет для&nbsp;20&nbsp;клиентов. Оплату подключим после ответа банка.</p>
      <a href="#inside" aria-label="Посмотреть итоги в приложении" title="К интерфейсу Recap"><ArrowDownRight/></a>
    </div>
  </section>;
}
