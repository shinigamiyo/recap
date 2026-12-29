// A direct link should open at its destination. Smooth scrolling is reserved
// for navigation once the reader is on the page.
if (location.hash) {
  document.documentElement.style.scrollBehavior='auto';
  window.addEventListener('load',()=>requestAnimationFrame(()=>{
    document.documentElement.style.removeProperty('scroll-behavior');
  }),{once:true});
}
try {
  const override=new URLSearchParams(location.search).get('theme');
  if (override==='dark' || (override!=='light' && localStorage.getItem('recap-tone') === 'dark')) {
    document.documentElement.dataset.theme = 'dark';
    document.querySelector('meta[name=theme-color]').content='#101116';
  }
} catch { /* The visitor can still change the theme if storage is off. */ }
