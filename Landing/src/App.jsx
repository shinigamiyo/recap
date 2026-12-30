import { useState, useRef, useEffect } from 'react';
import { ArrowUpRight, ArrowUp, Download, Plus, X } from 'lucide-react';
import { Apple, Github } from './Platform';
import { Logo, LinkHero } from './Heroes';
import { FeatureCall } from './LinksStory';
import { StudioTour } from './StudioTour';
import { launch } from './meetingData';
import GlassSwitch from './forma/GlassSwitch';
import { source, url, version, dmg } from './story';

const linksQuestions = [
  ['Где хранятся мои записи?', 'На вашем Mac. При использовании локальных моделей записи, расшифровки и переписка с ИИ остаются на устройстве.'],
  ['Можно работать без интернета?', 'Да. Запись и расшифровка работают офлайн. Для анализа встреч и ИИ-чата достаточно один раз скачать модель прямо в приложении.'],
  ['Можно загрузить готовую запись?', 'Да. Выберите аудио или видео, и Recap расшифрует разговор. Затем можно получить краткие итоги и задать вопросы по содержанию встречи.'],
  ['Нужна ли подписка?', 'Нет. Все функции с локальными моделями доступны бесплатно и без подписки.'],
  ['На каких устройствах работает Recap?', 'На Mac с чипом M1 или новее и macOS 15+. Версия для Windows планируется позже.']
];
function useTheme() {
  const [light,set]=useState(true);
  useEffect(()=>{set(document.documentElement.dataset.theme!=='dark')},[]);
  const change=on=>{
    const value=on?'light':'dark';
    set(on);
    document.documentElement.dataset.theme=value;
    document.querySelector('meta[name=theme-color]').content=on?'#ffffff':'#101116';
    try{localStorage.setItem('recap-tone',value)}catch{}
  };
  return <GlassSwitch checked={light} label="Светлая тема" bare onChange={change}/>;
}
function Install({dialog}) {
  return <dialog id="install" ref={dialog} aria-labelledby="modal-title" onClick={e=>{if(e.target===e.currentTarget) dialog.current.close()}}>
    <div className="install-body">
      <button type="button" className="dismiss" aria-label="Закрыть" onClick={()=>dialog.current.close()}><X/></button>
      <img width="66" height="66" alt="" src="/recap.svg"/>
      <h2 id="modal-title">Recap</h2>
      <p className="specs">{version} · macOS 15+ · Apple Silicon · 61,5 МБ</p>
      <p>У приложения локальная подпись. При проверке macOS заблокировала запуск. У этой версии нет подписи Developer ID и нотариализации Apple.</p>
      <p>Обновляетесь со Studio 0.8.0? Завершите запись и закройте приложение. Recap откроет вашу библиотеку.</p>
      <a className="solid" href={dmg}><Download/>Скачать DMG</a>
      <div className="download-links"><a href={source+'#build'}>Сборка из кода</a><a href={url+'/blob/v'+version+'/docs/release.md#verify'}>Проверка файла</a></div>
    </div>
  </dialog>;
}

const islandStates = [
  ['Панель','/island-open.webp','Панель записи Recap с последней репликой и кнопками управления'],
  ['Метка','/island-mark.webp','Важная фраза отмечена на 00:13'],
  ['Пауза','/island-paused.webp','Запись на паузе, таймер остановлен на 00:15']
];

function RecordingPanel() {
  const [selected,select] = useState(0);
  const [,src,alt] = islandStates[selected];
  return <section id="recording" aria-labelledby="recording-heading" className="recording">
    <div>
      <h2 id="recording-heading">Во время звонка</h2>
      <p>Панель записи остаётся вверху экрана. Отметьте важную фразу, чтобы вернуться к ней после встречи.</p>
      <div className="island-switch" role="group" aria-label="Вид панели записи">
        {islandStates.map(([label],i)=><button type="button" key={label} aria-pressed={i===selected}
          onClick={()=>select(i)}>{label}</button>)}
      </div>
    </div>
    <figure aria-live="polite">
      <img src={src} width="1104" height="432" decoding="async" alt={alt}/>
    </figure>
  </section>;
}

export default function App() {
  const theme=useTheme();
  const [done,setDone]=useState([]);
  const [index,choose]=useState(0);
  const dialog=useRef(null);
  const download=()=>dialog.current.showModal();
  useEffect(()=>{
    const install=()=>{ if(location.hash==='#install' && !dialog.current.open) download() };
    window.addEventListener('hashchange',install);
    install();
    return ()=>window.removeEventListener('hashchange',install);
  },[]);
  const toggleTask=(id,person)=>{
    const key=id+'-'+person;
    setDone(prev=>prev.includes(key)?prev.filter(i=>i!==key):[...prev,key]);
  };
  const live={theme,done,toggleTask};
  const props={meeting:launch,current:launch.lines[index],index,choose};
  return <div id="top" className="page links">
    <a className="skip" href="#demo">К примеру встречи</a>
    <main>
      <LinkHero {...props} download={download} theme={theme}/>
      <FeatureCall {...props} {...live}/>
      <StudioTour done={done} setDone={setDone}/>
      <RecordingPanel/>
      <section className="faq" id="faq">
        <h2>Частые вопросы</h2>
        <div>{linksQuestions.map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div>
      </section>
    </main>
    <footer>
      <div className="end-title"><Logo/><h2><img className="wordmark" src="/wordmark.svg" alt="Recap" width="207" height="70"/></h2>
        <button type="button" className="solid" onClick={download}><Apple/>Скачать для Mac</button>
        <small>Recap {version} · macOS 15+ · Apple Silicon · Локальная&nbsp;подпись</small>
      </div>
      <div className="credits">
        <a href="https://bolshakov-ai.vercel.app/">Владимир Большаков <ArrowUpRight/></a>
        <a href="https://bolshakov-ai.vercel.app/cases/shini-mac">Как я сделал Recap <ArrowUpRight/></a>
        <a href={source}><Github/>GitHub</a>
        <a href="#top" className="toplink">Наверх <ArrowUp/></a>
      </div>
    </footer>
    <Install dialog={dialog}/>
  </div>;
}
