// Fictional data. Times are local to the person opening the example.
const dateAt=(d,h=0,m=0)=>+new Date(2026,10,d,h,m);
const demoTime=dateAt(18,13,45);
const stamp=n=>[Math.floor(n/60),Math.floor(n%60)].map(v=>String(v).padStart(2,"0")).join(":");
const shortDate=ms=>new Date(ms).toLocaleDateString("ru-RU",{day:"numeric",month:"short"});
const timeOf=ms=>new Date(ms).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
const longDate=ms=>new Date(ms).toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"})+" в "+timeOf(ms);
const events=[
  ["design","Дизайн-ревью продукта","Google Meet",14,0,45,5,"Продукт"],
  ["studio","Планирование спринта","Zoom",15,30,45,6,"Команда"],
  ["sync","Встреча с маркетингом","Телемост",17,0,30,3,"Маркетинг"]
].map(([id,title,service,h,m,min,invited,calendar])=>({id,title,service,from:dateAt(18,h,m),to:dateAt(18,h,m+min),invited,calendar}));
let seq=0;
function meeting(seed) {
  const {title, project, created, seconds, overview, notes="", questions=[], status="draft",
    source="Созвон", audioURL="", mark=-1, topics=[],items=[],lines=[]}=seed;
  const id="meeting-"+(++seq);
  const rows=lines.map(([at,name,text],idx)=>({id:id+"-"+idx,at,time:stamp(at),end:lines[idx+1]?.[0]??seconds,name,key:name,text,marked:mark===idx}));
  const refs=items.map(([i,text,owner="",due="",done=false],index)=>({
    id:id+"-item-"+index,topic:title,text,owner,due,done,kind:owner?"task":"agreement",mine:owner==="Я",
    draft:status==="draft",blocked:false,time:rows[i]?.time||"",line:rows[i]?.id||""
  }));
  return {id,title,project,created,seconds,source,duration:stamp(seconds),date:longDate(created),
    overview,questions,topics,notes,lines:rows,items:refs,status,audioURL,remindAt:0};
}
const launch=()=>meeting({
  title:"Запуск личного кабинета",project:"Продукт",created:dateAt(18,11,30),seconds:327,
  overview:"В пятницу откроем личный кабинет для первых 20 клиентов. Они смогут проверить свои данные и документы. Оплату подключим после проверки банка.",
  notes:"Перед запуском проверить, что в приглашении есть адрес поддержки.",
  questions:["Когда сможем подключить оплату?"],mark:4,
  topics:[{title:"Первая группа",text:"Анна получит список клиентов до четверга."},{title:"Банк",text:"Марк уточнит сроки и сообщит команде."}],
  lines:[
    [0,"Анна","Мы успеваем открыть кабинет на этой неделе?"],
    [18,"Марк","С кабинетом всё готово. Банк ещё проверяет приём платежей."],
    [72,"Я","До четверга я соберу список первых двадцати клиентов и передам Анне."],
    [114,"Я","Давайте дадим первой группе посмотреть личные данные и документы."],
    [162,"Анна","Договорились, в пятницу открываем кабинет для первой группы без оплаты."],
    [212,"Я","Когда сможем подключить оплату?"],
    [293,"Марк","Я уточню у банка сроки проверки и напишу в чат."],
    [316,"Анна","Хорошо. Пока клиентам конкретную дату не обещаем."]
  ],
  items:[[6,"Уточнить у банка срок проверки","Марк",""],[2,"Передать Анне список первых 20 клиентов","Я","До четверга"],[7,"Не обещать клиентам дату подключения оплаты до ответа банка."]]
});
const note=()=>meeting({
  title:"Идея для первого письма",project:"Маркетинг",created:dateAt(17,17,8),seconds:14,source:"Диктофон",status:"sent",audioURL:voiceSample,
  overview:"В первом письме покажем, где найти договор и как сообщить об ошибке. Кнопку с тарифами временно уберём.",
  notes:"Для примера использована синтезированная речь.",mark:1,
  lines:[[0,"Я","Идея для первого письма. Объяснить, где найти договор, как сверить данные и куда написать, если в них ошибка."],
    [7,"Я","Пока банк проверяет оплату, уберём из письма кнопку с тарифами."],
    [11,"Я","В четверг покажу новый текст Анне."]],
  items:[[1,"Убрать кнопку с тарифами до подключения оплаты."],[2,"Показать Анне текст письма","Я","В четверг"]]
});
const design=()=>meeting({
  title:"Обновление дизайн-системы",project:"Дизайн",created:dateAt(17,14,30),seconds:1338,status:"confirmed",
  overview:"Сначала обновим поля ввода и кнопки. Перед передачей в разработку проверим, как читаются ошибки в тёмной теме.",
  questions:["Какие экраны стоит проверить в первую очередь?"],
  lines:[[0,"Ира","Поля в тёмной теме теряются на фоне формы."],[302,"Я","Начнём с полей и кнопок. Остальные компоненты пойдут во вторую итерацию."],
    [576,"Ира","В среду пришлю таблицу цветов для обеих тем."],[901,"Марк","Я проверю контраст текста ошибок на экране входа до пятницы."],[1300,"Ира","Какие экраны стоит проверить в первую очередь?"]],
  items:[[1,"Первыми обновить поля и кнопки."],[2,"Обновить таблицу цветов","Ира","В среду",true],[3,"Проверить контраст сообщений об ошибках","Марк","До пятницы"]]
});
const sprint=()=>meeting({
  title:"Планы на неделю",project:"Команда",created:dateAt(16,10),seconds:1810,status:"sent",
  overview:"Неделю посвятим запуску кабинета и поддержке первых пользователей. В пятницу после обеда разберём обратную связь.",
  lines:[[0,"Марк","На неделе делаем запуск."],[355,"Я","Давайте оставим пятницу для обратной связи."],[715,"Анна","Я заведу таблицу обращений в понедельник."],[926,"Я","Я соберу отзывы первой группы к пятнице."],[1651,"Анна","Тогда в пятницу после обеда разбираем отзывы вместе."]],
  items:[[4,"В пятницу обсудить отзывы клиентов."],[2,"Завести таблицу обращений","Анна","В понедельник",true],[3,"Собрать отзывы первой группы","Я","К пятнице"]]
});
const research=()=>meeting({
  title:"Интервью с пользователями",project:"Продукт",created:dateAt(13,15),seconds:1540,status:"sent",
  overview:"Четырём клиентам из пяти нужен быстрый доступ к документам. Начнём с удобного поиска договора в личном кабинете.",
  questions:["Как показать документы, если их больше ста?"],
  lines:[[0,"Ира","Нам чаще всего говорили про документы."],[451,"Ира","Четыре из пяти человек хотели открыть договор прямо из кабинета."],[589,"Я","В первой версии сделаем поиск по номеру договора."],[751,"Марк","Как показать документы, если их больше ста?"],[1012,"Ира","К четвергу подготовлю прототип выдачи."]],
  items:[[2,"Искать документы по номеру договора."],[4,"Подготовить прототип поиска","Ира","До четверга",true]]
});
const checkin=()=>meeting({
  title:"Итоги рекламной кампании",project:"Маркетинг",created:dateAt(12,12),seconds:973,status:"sent",
  overview:"На следующей неделе сравним два варианта письма. В первом оставим короткую инструкцию, во втором добавим пример заполнения.",
  lines:[[0,"Анна","Укоротим письмо?"],[124,"Я","Давайте сравним два варианта. Один с примером, другой без него."],[726,"Анна","Хорошо, завтра соберу две версии."]],
  items:[[1,"Сравнить письмо с примером и без него."],[2,"Собрать два варианта письма","Анна","В пятницу",true]]
});
const templateFor = event => {
  const info={
    design:["Дизайн","Для мобильного экрана согласовали один столбец. Поиск останется над списком.","Проверить длинные названия в макете","Ира","Учли ли мы крупный системный шрифт?"],
    studio:["Команда","Приоритет спринта получили личный кабинет и обработка обращений.","Обновить список задач на спринт","Марк","Кто дежурит в пятницу?"],
    sync:["Маркетинг","Первое письмо отправим только участникам тестовой группы.","Передать команде текст приглашения","Анна","Какой адрес указать для поддержки?"],
    custom:["Команда","Договорились проверить прототип на двух устройствах и обсудить замечания в пятницу.","Собрать замечания по прототипу","Я","Кого пригласим на следующий показ?"]
  }[event?.id||"custom"];
  const [project,text,task,owner,q]=info;
  return {project,overview:text,questions:[q],lines:[[0,"Анна","Предлагаю зафиксировать, о чём договорились."],[4,"Я",text],[12,owner,task+" могу взять на себя до четверга."],[19,"Анна",q]],items:[[1,text],[2,task,owner,"До четверга"]]};
};
const models=[{id:"sample",title:"Демоответы",ready:true,visible:true,cloud:false,detail:"По репликам примера"}];
const systemTheme=matchMedia("(prefers-color-scheme: dark)");
const settings={theme:"Светлая",version:"0.8.1 · Демо",island:true,dock:true,voices:false,voiceSize:"",voiceEngine:"SpeakerKit",voiceEngines:[],
  haptics:true,suggest:true,external:false,idle:false,showText:true,showResult:true,left:false,autoHide:true,foregroundOnly:false,whisperX:false,
  chatTitle:"Демоответы",summaryTitle:"Итоги примера",speechTitle:"Готовый текст",speechReady:true,summaryReady:true,chatReady:true,
  terms:[],speechAvailable:true,models,speech:[{id:"prepared",name:"Готовый текст",ready:true,active:true,size:""}],current:"sample",summary:"sample",standard:"sample",levels:["Обычный"],effort:"Обычный"};
const examples=()=>[launch(),note(),design(),sprint(),research(),checkin()];
