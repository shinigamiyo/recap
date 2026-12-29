import { unit } from './motion';
import { Pencil } from './Stylus';

// The paper drawing has a fixed coordinate system. The pen targets a real
// button, so translate the final stroke from live layout into drawing units.
const W=2048, H=1346;
const mark='M1469 747 C1400 733 1351 771 1377 802 C1405 840 1495 818 1493 777 C1492 746 1418 738 1389 763';
export function InkMark(){
  return <svg className="sd-ink" viewBox="1360 732 145 99" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d={mark}/>
  </svg>
}
const underline='M448 197 Q661 184 801 190 T1003 193';
const divider='M1521 12 Q1515 373 1523 676 T1519 1336';
const note='M487 467 C562 452 648 473 718 462 S876 472 964 463 S1117 467 1171 461 Q1224 459 1165 470 L504 506 Q474 511 515 510 C692 497 788 515 913 503 S1128 510 1262 500';
const pill=(x,y,w,h,r=10)=>'M'+(x+r)+' '+y+'h'+(w-r*2)+'q'+r+' 0 '+r+' '+r+'v'+(h-2*r)+'q0 '+r+' '+(-r)+' '+r+'h'+(2*r-w)+'q'+(-r)+' 0 '+(-r)+' '+(-r)+'v'+(2*r-h)+'q0 '+(-r)+' '+r+' '+(-r);
const Line=({at,ms=420,d,kind='',id})=><path className={'lead '+kind} data-start={at} data-span={ms} data-tip={id} pathLength="1" d={d}/>;
const Fade=({at,ms=230,children})=><g data-appear={at} data-span={ms}>{children}</g>;
const Label=({x,y,size=25,weight=550,center=false,children})=><text x={x} y={y} fontSize={size} textAnchor={center?'middle':'start'} fontWeight={weight}>{children}</text>;

function Sidebar(){
  return <g>
    <Line at={575} ms={655} d="M398 -7 Q391 592 398 884 T395 1352"/>
    <Fade at={700}>
      <image className="wordmark" href="/wordmark.svg" x="31" y="34" width="175" height="59"/>
    </Fade>
    <Line at={800} d={pill(24,127,348,54,18)}/>
    <Fade at={980}>
      <circle cx="54" cy="152" r="10"/><path d="M61 159l7 7"/>
      <Label x={81} y={160} size={22}>Поиск встреч</Label>
    </Fade>
    {['Календарь','Все встречи','Задачи'].map((word,i)=>
      <g key={word} transform={'translate(0 '+(232+i*61)+')'}>
        <Line at={900+i*85} ms={200} d={pill(41,-10,20,20,5)}/>
        <Fade at={1000+i*85}><Label x={81} y={9} size={23}>{word}</Label></Fade>
      </g>)}
    <Line at={1170} ms={180} d="M35 477H356"/>
    <Fade at={1270}><Label x={35} y={529} size={22}>Проекты</Label></Fade>
    {['#5caaff','#9977ff','#10bcab','#f2ba36'].map((color,i)=>
      <g key={color} transform={'translate(40 '+(583+i*51)+')'}>
        <Fade at={1280+i*75}><path stroke={color} d="M0 -9h8l5 4h11V9H0Z"/></Fade>
        <Line at={1350+i*75} ms={260} kind="graphite" d={'M43 0h'+[79,101,123,93][i]}/>
      </g>)}
    <Fade at={1520}><rect className="wash" x="20" y="857" width="356" height="53" rx="15"/>
      <Label x={42} y={891} size={22}>Запуск личного кабинета</Label></Fade>
    <Line at={1610} d="M49 947h218 M49 1008h242 M49 1071h167 M49 1295h124" kind="graphite"/>
  </g>;
}

function Details(){
  return <g>
    <Fade at={910}>
      <path d="M450 64l15 -10M450 64l15 10M450 64h25"/>
      <Label x={486} y={71} size={22}>Все встречи　/　Продукт</Label>
    </Fade>
    <Fade at={1090} ms={345}><Label x={447} y={178} size={45} weight={710}>Запуск личного кабинета</Label></Fade>
    <Fade at={1410}>
      <Label x={448} y={234} size={22}>18 ноября 2026 г.　 ·　 05:27　 ·　 Созвон</Label>
      <circle className="wash" cx="980" cy="226" r="17"/><circle className="wash" cx="1025" cy="226" r="17"/>
      <circle className="wash" cx="1070" cy="226" r="17"/>
      <Label x={448} y={303} size={23}>Итоги　　 Расшифровка　　 Заметки</Label>
    </Fade>
    <Line at={1450} ms={450} d="M448 332Q1032 327 1471 332"/>
    <Line at={1570} ms={200} d="M448 331h59" kind="blue"/>
    <Fade at={1540}>
      <Label x={447} y={396} size={28} weight={655}>Коротко</Label>
      <rect x="448" y="424" width="1022" height="118" className="wash" rx="19"/>
    </Fade>
    <Line at={1650} ms={375} d="M450 424L448 542" kind="blue"/>
    <Fade at={1750}><Label x={447} y={602} size={28} weight={655}>Что решили</Label></Fade>
    <Line at={1810} ms={365} d="M451 643Q665 637 840 645T1168 642" kind="graphite"/>
    <Fade at={1900}><Label x={447} y={717} size={28} weight={655}>Задачи</Label></Fade>
    {['Уточнить сроки у банка', 'Передать Анне список клиентов'].map((task,i)=>
      <g key={task} transform={'translate(0 '+(785+i*88)+')'}>
        <Line at={1975+i*130} ms={240} d={pill(448,-12,24,24,6)}/>
        <Fade at={2050+i*130}>
          <Label x={495} y={9} size={23}>{task}</Label>
          <rect x="1390" y="-18" width="80" height="36" rx="11" className="wash"/>
          <Label x={1404} y={7} size={21}>{i?'01:12':'04:53'}</Label>
          <Label x={975} y={9} size={22}>{i?'Илья':'Марк'}</Label>
        </Fade>
        <Line at={2010+i*130} ms={375} d="M448 44h1022"/>
      </g>)}
    <Fade at={2190}><Label x={447} y={974} size={29} weight={655}>Открытый вопрос</Label>
      <Label x={447} y={1023} size={24}>Когда сможем подключить оплату?</Label></Fade>
    <Line at={2160} ms={480} d="M448 1246h1022"/>
    <Line at={2250} ms={470} d={pill(1217,1268,253,55,18)} kind="blue"/>
    <Fade at={2500}><Label x={1343} y={1303} size={21} center>✓ Подтвердить итоги</Label></Fade>
  </g>;
}

function Chat(){
  return <g>
    <Fade at={965}>
      <Label x={1550} y={71} size={27} weight={660}>✧　Спросить Recap</Label>
      <rect className="wash" x="1548" y="113" width="474" height="51" rx="15"/>
      <Label x={1633} y={147} size={22}>Встреча　　　　　Проект</Label>
    </Fade>
    <Line at={1100} ms={380} d={pill(1713,199,305,56,25)} kind="blue"/>
    <Fade at={1250}><Label x={1865} y={235} size={21} center>Когда подключим оплату?</Label></Fade>
    <Line at={1310} ms={540} d="M1551 301H1962 M1551 334H1997 M1551 368H1956 M1551 400H1701" kind="graphite"/>
    <Line at={1400} ms={700} d={pill(1549,486,468,296,22)}/>
    <Fade at={1530}>
      <Label x={1573} y={568} size={25} weight={670}>04:53　Марк</Label>
      <Label x={1573} y={622} size={21}>Я уточню у банка сроки проверки</Label>
      <Label x={1573} y={652} size={21}>и напишу в чат.</Label>
    </Fade>
    <Line at={1860} d="M1573 704h112" kind="blue"/>
    <Line at={1980} ms={550} d={pill(1549,1200,468,123,26)}/>
    <Fade at={2110}><Label x={1574} y={1252} size={22}>Спросить о встрече…</Label></Fade>
  </g>;
}

// The phone sketch has its own one-column layout. Text and the nib use
// the same isotropic coordinates, even on a short or very narrow phone.
function Pocket(){
  return <g className="draft-phone">
    <Fade at={760}>
      <image className="wordmark" href="/wordmark.svg" x="5%" y="34" width="175" height="59"/>
    </Fade>
    <Fade at={1100} ms={345}><Label x="5%" y={164} size={40} weight={710}>Запуск личного кабинета</Label></Fade>
    <Fade at={1350}>
      <Label x="5%" y={231} size={24}>18 ноября в 11:30　·　05:27</Label>
      {['86%','90%','94%'].map(cx=><circle key={cx} className="wash" cx={cx} cy="221" r="13"/>)}
      <Label x="5%" y={304} size={25} weight={610}>Итоги　　 Расшифровка　　 Заметки</Label>
      <rect x="5%" y="331" width="90%" height="2" fill="currentColor" opacity=".38"/>
    </Fade>
    <Line at={1540} ms={205} d="M35 331h60" kind="blue"/>
    <Fade at={1580}>
      <Label x="5%" y={395} size={31} weight={670}>Коротко</Label>
      <rect x="5%" y="420" width="90%" height="188" className="wash" rx="18"/>
      <rect x="5%" y="420" width="6" height="188" rx="3" fill="var(--sky)"/>
    </Fade>
    <Fade at={1740}>
      <Label x="5%" y={679} size={30} weight={670}>Что решили</Label>
      <Label x="5%" y={724} size={24}>Оплату подключим после проверки банка.</Label>
    </Fade>
    <Fade at={1900}><Label x="5%" y={810} size={30} weight={670}>Задачи</Label></Fade>
    {['Уточнить сроки у банка','Передать Анне список клиентов','Открыть доступ к документам'].map((task,i)=>
      <g key={task} transform={'translate(0 '+(864+i*114)+')'}>
        <Line at={1975+i*130} ms={240} d={pill(36,-12,28,28,7)}/>
        <Fade at={2040+i*130}>
          <Label x={84} y={10} size={24}>{task}</Label>
          <Label x={84} y={48} size={21}>{['Марк','Илья　·　До четверга','Денис　·　В пятницу'][i]}</Label>
          <rect x="81%" y="-8" width="14%" height="51" rx="15" className="wash"/>
          <Label x="88%" y={25} size={22} center>{['04:53','01:12','01:54'][i]}</Label>
          <rect x="5%" y="77" width="90%" height="2" fill="currentColor" opacity=".32"/>
        </Fade>
      </g>)}
    <Fade at={2410}>
      <Label x="5%" y={1267} size={21}>Когда подключим оплату?</Label>
      <rect x="52%" width="43%" y="1227" height="65" rx="18" className="wash"/>
      <Label x="73.5%" y={1267} size={21} weight={620} center>Подтвердить итоги</Label>
    </Fade>
  </g>;
}

export function StudioSketch(){
  return <svg className="sketch" aria-hidden="true" viewBox="0 0 2048 1346" preserveAspectRatio="none" fill="none">
    <defs>
      <pattern id="notebook" width="32" height="32" patternUnits="userSpaceOnUse">
        <circle cx="16" cy="16" r="1.85" fill="currentColor" opacity=".18"/>
      </pattern>
      <clipPath id="sheet-cut"><path className="paper-cut" d="M0 0H2048V1346H0Z"/></clipPath>
    </defs>
    <g className="draft" clipPath="url(#sheet-cut)">
      <rect width="2048" height="1346" fill="var(--sheet)"/>
      <rect width="2048" height="1346" fill="url(#notebook)"/>
      <g className="draft-lines" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
        <Line id="frame" at={270} ms={540} d="M7 56 Q7 7 56 7H1995Q2041 7 2041 53" kind="border"/>
        <Line id="rim" at={288} ms={1000} d="M7 56V1293Q7 1339 53 1339H1995Q2041 1339 2041 1293V53" kind="border"/>
        <g className="draft-wide"><Sidebar/><Chat/><Details/></g>
        <Pocket/>
        <Line id="divider" at={955} ms={335} d={divider}/>
        <Line id="title" at={1480} ms={315} d={underline} kind="blue"/>
        <Line id="note" at={1970} ms={515} d={note} kind="pencil"/>
      </g>
    </g>
    <path className="seam" strokeLinecap="round"/>
    <path className="ink-ring" d={mark} pathLength="1"/>
  </svg>;
}

export function DrawingHand(){
  return <div className="artist" aria-hidden="true"><div className="pencil-contact"/><Pencil/></div>;
}

const ease=t=>t*t*(3-2*t);
const part=(t,from,to)=>unit((t-from)/(to-from));
const total=4610;
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const coord=(x,y)=>({x,y});

// The nib drives both the dashed path length and the leading edge of the
// workspace. Between strokes it lifts, turns and lands at the next start.
function createArtist(frame){
  const scene=frame.querySelector('.sketch');
  const hand=frame.querySelector('.artist');
  const draft=scene.querySelector('.draft');
  const mask=scene.querySelector('.paper-cut');
  const seam=scene.querySelector('.seam');
  const ring=scene.querySelector('.ink-ring');
  const sheet=frame.querySelector('.shot-plane');
  const paths={};
  const ink=[...scene.querySelectorAll('[data-start],[data-appear]')].map(node=>{
    const line=node.hasAttribute('data-start');
    const start=Number(node.dataset.start??node.dataset.appear);
    const step={node,start,end:start+Number(node.dataset.span),line,previous:-1};
    if(node.dataset.tip)paths[node.dataset.tip]=step;
    return step;
  });
  const point=(step,t)=>step.node.getPointAtLength(step.length*ease(part(t,step.start,step.end)));
  const circle={node:ring,start:3690,end:4240};
  let left=0, width=W, kx=1, ky=1;
  function fit(){
    const phone=sheet.offsetWidth<=708;
    width=phone ? Math.max(580, H*sheet.offsetWidth/Math.max(1,sheet.offsetHeight)) : W;
    scene.dataset.layout=phone?'phone':'wide';
    const end=width*.90;
    paths.divider.node.setAttribute('d',phone?pill(width*.95-56,32,56,56,15):divider);
    paths.title.node.setAttribute('d',phone?'M'+width*.05+' 185q158 -13 262 -4t205 -3':underline);
    paths.note.node.setAttribute('d',phone?
      'M'+width*.1+' 474Q'+width*.35+' 457 '+end+' 471L'+width*.1+' 526Q'+width*.5+' 513 '+end+' 522L'+width*.1+' 568Q'+width*.29+' 563 '+width*.58+' 565':note);
    const a=left+7,b=left+width-7;
    scene.setAttribute('viewBox',[left,0,width,H].join(' '));
    paths.frame.node.setAttribute('d','M'+a+' 52Q'+a+' 7 '+(a+45)+' 7Q'+(a+width*.47)+' 2 '+(b-45)+' 7Q'+b+' 7 '+b+' 52');
    paths.rim.node.setAttribute('d','M'+a+' 52V1296Q'+a+' 1339 '+(a+45)+' 1339H'+(b-45)+'Q'+b+' 1339 '+b+' 1296V52');
    if(!frame.dataset.ink)frame.dataset.ink='waiting';
    kx=sheet.offsetWidth/width;ky=sheet.offsetHeight/H;
    const pin=sheet.querySelector('.source-pin');
    if(pin && kx && ky){
      // Use untransformed offsets. The page can be mid-tilt as the pen enters.
      let x=-10,y=-9;
      for(let node=pin;node&&node!==sheet;node=node.offsetParent){
        x+=node.offsetLeft;y+=node.offsetTop;
      }
      const dx=(pin.offsetWidth+20)/145,dy=(pin.offsetHeight+18)/99;
      ring.setAttribute('d',mark.replace(/(\d+) (\d+)/g,(_,a,b)=>
        (left+(x+(a-1360)*dx)/kx)+' '+((y+(b-732)*dy)/ky)));
    }
    if(frame.dataset.screen==='summary'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(const step of [...Object.values(paths),circle]){
        step.length=step.node.getTotalLength();
      }
    }

  }
  function draw(t){
    const working=t<total;
    const phase=t===0?'waiting':t<1020?'outline':t<2360?'details':t<2840?'paper':t<3500?'develop':t<3880?'mark':t<total?'signature':'ready';
    if(frame.dataset.ink!==phase)frame.dataset.ink=phase;
    if(!working)return;
    const progress=ease(part(t,circle.start,circle.end));
    const wipe=ease(part(t,2710,3500));
    const px=left+width*(wipe*1.35-.13), py=811-23*Math.sin(Math.PI*wipe);
    const bend=width*(.12+.05*Math.sin(wipe*Math.PI));
    const edge='M'+(px-bend)+' -10 Q'+px+' '+(py*.47)+' '+px+' '+py+' Q'+px+' '+(py+(H-py)*.69)+' '+(px-bend*.6)+' 1356';
    if(t<3500) {
      for(const s of ink){
        const p=ease(part(t,s.start,s.end));
        if(s.previous===p)continue;
        if(s.line){
          if(p===0||s.previous<=0)s.node.style.visibility=p===0?'hidden':'visible';
          s.node.style.strokeDashoffset=String(1-p);
        }
        else s.node.style.opacity=String(p);
        s.previous=p;
      }
      if(wipe || mask.dataset.start!=='yes'){
        mask.setAttribute('d',edge+' H2300V-10Z');
        seam.setAttribute('d',edge);
        mask.dataset.start=wipe?'no':'yes';
      }
    }
    draft.style.opacity=String(1-part(wipe,.86,1));
    seam.style.opacity=String(Math.min(part(wipe,0,.125),1-part(wipe,.87,1)));
    ring.style.strokeDashoffset=String(1-progress);
    ring.style.opacity=progress===0?'0':'1';
    let p, lift=0, angle=-24;
    const fly=(from,to,start,end,up=120)=>{
      const s=part(t,start,end), u=ease(s);
      lift=Math.sin(s*Math.PI);
      return coord(mix(from.x,to.x,u)+lift*45,mix(from.y,to.y,u)-lift*up);
    };
    const {frame:edgePath,divider,title,note}=paths;
    if(t<270){
      lift=1-ease(t/270);
      p=coord(left+7+lift*232,52-lift*40);
    }else if(t<810)p=point(edgePath,t);
    else if(t<955)p=fly(point(edgePath,810),point(divider,955),810,955,55);
    else if(t<1290)p=point(divider,t);
    else if(t<1480)p=fly(point(divider,1290),point(title,1480),1290,1480,100);
    else if(t<1795)p=point(title,t);
    else if(t<1970)p=fly(point(title,1795),point(note,1970),1795,1970,88);
    else if(t<2485)p=point(note,t);
    else if(t<2710)p=fly(point(note,2485),coord(left-.13*width,811),2485,2710);
    else if(t<3500)p=coord(px,py);
    else if(t<3690)p=fly(coord(left+width*1.22,811),point(circle,3690),3500,3690);
    else if(t<4240)p=point(circle,t);
    else{
      const end=point(circle,t);
      lift=ease(part(t,4240,total));
      p=coord(end.x+lift*450,end.y-lift*272);
    }
    angle+=Math.sin(t/1720*TAU)*4+progress*6-lift*8;
    // Keep the barrel low while the nib is tracing the top border.
    angle=mix(-1.6,angle,ease(unit((p.y-28)/530)));
    hand.style.transform='translate3d('+(p.x-left)*kx+'px,'+p.y*ky+'px,0) rotate('+angle+'deg) scale('+(1+.09*lift)+')';
    hand.style.opacity=String(part(t,0,180)*(1-part(t,4330,total)));
    hand.style.setProperty('--weight',String(1-lift));
  }
  return {fit,draw};
}

// The drawing starts on entry. Scroll can advance it, but a reader who
// pauses still gets the complete interface. Never trap wheel or touch input.
export function studioScene(root){
  const frame=root.querySelector('.studio-frame');
  const panel=root.querySelector('.studio-panel');
  const artist=createArtist(frame);
  let t=0,last=null,playing=false,manual=false,previous=-1,top=0,hold=0;
  const finish=()=>{
    manual=true;playing=false;t=total;previous=total;
    artist.draw(total);
    root.style.setProperty('--open','1');
  };
  root.addEventListener('click',finish,true);
  root.addEventListener('pointerdown',finish,true);
  root.addEventListener('wheel',quickFinish,{passive:true});
  function quickFinish(e){if(frame.contains(e.target)&&t>3250)finish()}
  root.addEventListener('focusin',finish);
  return {
    measure(){
      const height=panel.offsetHeight;
      top=Math.max(-172,Math.min(50,(innerHeight-height)/2));
      hold=Math.max(0,root.offsetHeight-height);
      panel.style.top=top+'px';
      artist.fit();
      previous=-1;
    },
    paint(box,h,reduced,now){
      const rect=frame.getBoundingClientRect();
      if(!manual&&rect.top>h+24&&frame.dataset.screen==='summary'&&!reduced){
        t=0;last=null;playing=false;manual=false;
      }
      if(reduced||manual||frame.dataset.screen!=='summary'||rect.bottom<0){
        if(rect.bottom<0||reduced){t=total;playing=false;last=null}
        if(previous!==total){artist.draw(total);previous=total;root.style.setProperty('--open','1')}
        return;
      }
      const entered=unit((h-rect.top)/Math.min(h,rect.height));
      const advance=unit((h*.70-rect.top)/(.66*h));
      if(!playing&&entered>.12){playing=true;last=now}
      if(playing&&t<total){
        const dt=Math.min(68,Math.max(0,now-last));last=now;
        const goal=unit(advance*.76+unit(-box.top/Math.max(h*.4,1))*.24)*total;
        // A fast trackpad swipe should still reach the circled time by
        // the end of the sticky stretch. Pausing never halts the drawing.
        const scrollTime=hold>0 ? total*ease(unit((top-box.top)/hold)) : 0;
        t=Math.max(scrollTime,Math.min(total,t+dt*(1+.48*unit((goal-t)/1500))));
      }
      if(t!==previous){artist.draw(t);previous=t}
      root.style.setProperty('--open',String(Math.max(ease(unit(entered*1.4)),unit(t/total))));
      return playing&&t<total;
    },
    destroy(){
      root.removeEventListener('click',finish,true);
      root.removeEventListener('pointerdown',finish,true);
      root.removeEventListener('wheel',quickFinish);
      root.removeEventListener('focusin',finish);
    }
  };
}
