import { unit, useScene } from './motion';

export function Pencil(){
  return <div className="stylus">
    <img alt="" width="2172" height="724" src="/links/stylus.png" fetchPriority="high" draggable="false"/>
  </div>;
}

// Both the nib and the animated stroke use the browser's own arc-length
// measurements. The pen stays attached after reflow, zoom, and font swaps.
export function Ink() {
  return <div className="ink-stage" aria-hidden="true">
    <svg width="100%" height="100%" fill="none">
      <path className="ink-script" pathLength="1"/>
      <path className="ink-guide"/>
      <path className="ink-draw" pathLength="1"/>
      <circle className="ink-target" r="5"/>
    </svg>
    <Pencil/>
  </div>;
}

function stylusScene(root){
  const words=root.querySelector('.ink-title');
  const stage=root.querySelector('.ink-stage');
  const pen=stage.querySelector('.stylus');
  const ink=stage.querySelector('.ink-script'), guide=stage.querySelector('.ink-guide');
  const trail=stage.querySelector('.ink-draw'), tip=stage.querySelector('.ink-target');
  let intro=0, written=false, length, route, previous=-1;
  function measure(){
    const w=words.offsetWidth, size=words.offsetHeight;
    let x=0,y=0;
    for(let node=words;node && node!==root;node=node.offsetParent) {
      x+=node.offsetLeft;y+=node.offsetTop;
    }
    const width=root.clientWidth, height=root.clientHeight;
    // The tight second pass is the return stroke of a handwritten underline.
    const pt=(a,b)=>(x+w*a)+' '+(y+size*(1+b));
    ink.setAttribute('d','M'+pt(.014,.209)+' C'+pt(.198,.067)+' '+pt(.626,.041)+' '+pt(.903,.118)
      +' C'+pt(.967,.136)+' '+pt(.876,.145)+' '+pt(.756,.158)
      +' Q'+pt(.586,.182)+' '+pt(.52,.3)+' Q'+pt(.65,.231)+' '+pt(width<570 ? .753 : .826,.248));
    length=ink.getTotalLength();
    const start=ink.getPointAtLength(length);
    const ex=width/2, ey=height-7, right=Math.min(width-13,start.x+width*.112);
    const gap=ey-start.y;
    const loop=Math.min(41, width*.046, (right-ex)*.16);
    const hx=right-loop*1.6, hy=start.y+gap*.68;
    const d='M'+start.x+' '+start.y+
      ' C'+right+' '+(start.y+gap*.03)+' '+(right+8)+' '+(hy-loop)+' '+hx+' '+hy+
      ' c'+(-2.2*loop)+' '+(1.38*loop)+' '+(-1.92*loop)+' '+(-1.1*loop)+' '+(-.47*loop)+' '+(-.34*loop)+
      ' C'+(right+loop*.26)+' '+(hy+1.6*loop)+' '+ex+' '+(ey-gap*.22)+' '+ex+' '+ey;
    guide.setAttribute('d',d);trail.setAttribute('d',d);
    route=trail.getTotalLength();previous=-1;
  }
  return {
    measure,
    paint(rect,screen,reduced,now){
      if(!intro) intro=now;
      const scroll=reduced?0:unit(-rect.top/Math.min(rect.height*.61,screen*.68));
      if(reduced || scroll>0 || location.hash==='#demo') written=true;
      const tick=written?1:unit((now-intro-280)/1050);
      if(tick===1 && previous===scroll)return;
      const draw=(1-Math.cos(tick*Math.PI))*.5;
      const travel=scroll;
      const p=travel>0 ? trail.getPointAtLength(route*travel) : ink.getPointAtLength(length*draw);
      const lift=written?1:1-Math.pow(1-unit((now-intro)/285),2);
      const release=unit((travel-.80)/.20);
      const angle=-15+Math.sin(draw*6.28)*3-10*travel-9*Math.sin(travel*3.14)+8*release;
      ink.style.strokeDashoffset=String(1-draw);
      trail.style.strokeDashoffset=String(reduced?0:1-travel);
      guide.style.opacity=String(.42*unit((draw-.9)*10));
      tip.setAttribute('cx',p.x);tip.setAttribute('cy',p.y);
      tip.style.opacity=String(unit(travel*11)*(1-unit((travel-.98)/.02)));
      const dx=117*(1-lift)+release*release*66;
      const dy=-65*(1-lift)-release*release*47;
      pen.style.transform='translate3d('+(p.x+dx)+'px,'+(p.y+dy)+'px,0) rotate('+angle+'deg) scale('+(1+.13*(1-lift)-travel*.19)+')';
      pen.style.opacity=String(lift*(1-release));
      stage.style.opacity='1';
      written=tick===1;
      if(written)previous=scroll;
      return !written;
    }
  };
}
export function useStylus(ref){useScene(ref,stylusScene)}
