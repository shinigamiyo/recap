import { useEffect } from 'react';

export const unit = n => Math.min(1,Math.max(0,n));

// Paint in document space. No scroll interception and no idle frame loop.
// A frame may request another frame while a short, finite entrance is running.
export function useScene(ref, prepare) {
  useEffect(()=>{
    const root=ref.current;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const scene=prepare(root);
    let frame=0, near=true, dirty=true, disposed=false;
    const draw=now=>{
      frame=0;
      if(disposed || document.hidden || !near) return;
      if(dirty) {scene.measure?.();dirty=false}
      if(scene.paint(root.getBoundingClientRect(),innerHeight,reduce.matches,now)) queue();
    };
    const queue=()=>{if(!frame && near && !document.hidden && !disposed) frame=requestAnimationFrame(draw)};
    const layout=()=>{dirty=true;queue()};
    const sizes=window.ResizeObserver && new ResizeObserver(layout);
    sizes?.observe(root);
    const visibility=window.IntersectionObserver && new IntersectionObserver(([entry])=>{
      near=entry.isIntersecting;
      if(near)layout();
    },{rootMargin:'160px'});
    visibility?.observe(root);
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',layout);
    window.addEventListener('pageshow',layout);
    document.addEventListener('visibilitychange',layout);
    document.fonts?.ready.then(layout);
    reduce.addEventListener?.('change',layout);
    queue();
    return ()=>{
      disposed=true;cancelAnimationFrame(frame);
      window.removeEventListener('scroll',queue);
      window.removeEventListener('resize',layout);
      window.removeEventListener('pageshow',layout);
      document.removeEventListener('visibilitychange',layout);
      reduce.removeEventListener?.('change',layout);
      sizes?.disconnect();visibility?.disconnect();scene.destroy?.();
    };
  },[ref,prepare]);
}
