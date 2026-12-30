// Runs in the demo frame. Shortcuts drive the same controls as the sidebar.
// Calendar is a browser implementation of the native SwiftUI sheet.
const find=selector=>document.querySelector(selector);
const sample=()=>library.find(m=>m.id===sampleId);
let sampleId=library[0].id;
const sampleTasks=()=>sampleCall.lines.map(([,at])=>sample()?.items.find(t=>t.time===stamp(at)&&t.kind==="task"));
const ticked=()=>sampleTasks().flatMap((t,i)=>t?.done?["0-"+i]:[]);
window.onSampleTasks=()=>window.recap.update?.(ticked());
function shortcut(screen){
  document.querySelectorAll("dialog[open]").forEach(d=>d.close());
  find('.settingsNav .back')?.click();
  find('.folderDialog button[aria-label="Закрыть"]')?.click();
  const nav=i=>{
    if(!find(".navRail"))find(".unfold")?.click();
    document.querySelectorAll(".navRail nav button")[i]?.click();
  };
  if(screen==="calendar"){nav(0);calendarPanel();return}
  if(screen==="today"){nav(0);return}
  if(screen==="library"||screen==="product"){
    nav(0);nav(1);
    find('.archive-layout input[value="Сетка"]')?.click();
    if(screen==="product")find('.archive-tile[title="Продукт"]')?.click();
    return;
  }
  if(!sample()){
    const item=launch();
    sampleId=item.id;
    library.unshift(item);
  }
  openMeeting(sampleId);
  if(screen==="transcript")find('.readingTabs input[value="Расшифровка"]')?.click();
}
window.recap={
  shortcut,
  sync(theme,done){
    settings.theme=theme==="dark"?"Тёмная":"Светлая";
    sampleTasks().forEach((item,i)=>{if(item&&!item.draft)item.done=done.includes("0-"+i)});
    renderDesk();
  }
};
let active;
const observer=new MutationObserver(()=>{
  const screen=find('.ag[open]')?'calendar':find('.archive')?'library':
    find('.dayHeading')?'today':find('.speech,.lineQuery,.readingTabs input[value="Расшифровка"]:checked')?'transcript':
    find('.paper')?'summary':'other';
  if(screen!==active){active=screen;window.recap.changed?.(screen)}
});
window.addEventListener("pagehide",e=>{if(!e.persisted)observer.disconnect()});
observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open","data-checked"]});
