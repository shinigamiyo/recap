import {readFileSync} from "node:fs";

// The installed Mac client and the tour use the very same Solid bundle. Replace
// the single Swift message handler with the offline demo's in-memory adapter.
export function makeDemo(){
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  const preview=p=>read('ChatUI/preview/'+p);
  const native='window.webkit.messageHandlers.chat.postMessage';
  const client=read('Sources/Shini/Web/chat.js');
  if(client.split(native).length!==2)throw Error('Check the workspace bridge.');
  const licenses=['ChatUI/studio/fonts/LICENSE','Sources/Shini/Web/chat-licenses.md','Sources/Shini/Lucide/LICENSE'];
  const styles=preview('preview.css')+read('Landing/src/phone.css');
  return [
    '/*! '+licenses.map(read).join('\n').replaceAll('*/','* /')+' */',
    '(()=>{const sampleCall='+preview('launch.json')+'; const voiceSample="";',
    ...['examples.js','bridge.js','sheets.js','agenda.js'].map(preview),
    read('Landing/src/tour-adapter.js'),
    '})();',
    client.replace(native,'window.shiniPreviewBridge'),
    'document.head.appendChild(document.createElement("style")).textContent='+JSON.stringify(styles)+';',
  ].join('\n');
}
