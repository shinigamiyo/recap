import { createSignal, createEffect, Show, onCleanup } from "solid-js";
import { Button } from "@kobalte/core/button";
import { Dialog } from "@kobalte/core/dialog";
import { TextField } from "@kobalte/core/text-field";
import { desk, state, Glyph, post } from "../bridge";
import { Menu } from "../controls";

const plural = new Intl.PluralRules("ru");
export const meetings = n => n+" "+({one:"встреча", few:"встречи"}[plural.select(n)] || "встреч");
export const projectCount = name => Number(desk().projectCounts?.[name]) || 0;
const key = s=>s.trim().replace(/\s+/g," ").toLocaleLowerCase("ru");
const [action, edit] = createSignal(null);
export const projectsLocked = ()=>!!(desk().busy || desk().incomplete || state().locked);

export function editProject(operation,from="") {
  if (projectsLocked()) return;
  edit({operation,from,count:projectCount(from)});
}

export function projectItems(name) {
  return [
    ["Переименовать…",()=>editProject("rename",name),projectsLocked(),"pencil"],
    ["Удалить проект…",()=>editProject("remove",name),projectsLocked(),"trash-2",true]
  ];
}

export function ProjectMenu(p) {
  return <Menu class="folderMore" label={"Действия с проектом «"+p.name+"»"} items={projectItems(p.name)}/>;
}

export function contextProject(e) {
  e.preventDefault();
  const button = e.currentTarget.querySelector(".folderMore");
  if (button && button.getAttribute("aria-expanded")!=="true") button.click();
}

export function ProjectDialogs(p) {
  onCleanup(()=>edit(null));
  return <Show keyed when={action()}>{operation=>
    <ProjectDialog data={operation} folder={p.folder}/>
  }</Show>;
}

function ProjectDialog(p) {
  const {operation,from,count} = p.data;
  const remove = operation==="remove", create = operation==="create";
  const [name, change] = createSignal(remove?"":from);
  const [request, wait] = createSignal("");
  const [failure, error] = createSignal("");
  let field, cancel;
  const duplicate = ()=> !remove && name().trim() && desk().projects.some(s=>s!==from && key(s)===key(name()));
  const problem = ()=>failure() || (duplicate() ? "Проект с таким названием уже есть." : "");
  const disabled = ()=> !!request() || projectsLocked() || (!remove && (
    !name().trim() || name().trim()===from || !!duplicate()
  ));
  const close = ()=>{ if (!request()) edit(null); };
  function submit() {
    if (disabled()) return;
    const token = crypto.randomUUID?.() || String(Date.now());
    wait(token);
    post("manageProject",JSON.stringify({request:token,operation,from,title:name().trim(),count}));
  }
  createEffect(()=>{
    const result = desk().projectResult;
    if (!request() || result?.request!==request()) return;
    wait("");
    if (result.error) { error(result.error); field?.focus(); return; }
    edit(null);
    if (create) p.folder(result.title);
  });
  return <Dialog open={true} onOpenChange={v=>{if(!v) close()}}>
    <Dialog.Portal>
      <Dialog.Overlay class="folderShade"/>
      <Dialog.Content class="folderDialog" classList={{removing:remove}}
        onOpenAutoFocus={e=>{
          e.preventDefault();
          requestAnimationFrame(()=>{if(remove) cancel?.focus(); else {field?.focus();field?.select()}});
        }}
        onEscapeKeyDown={e=>e.stopPropagation()}>
        <div class="folderDialogHead">
          <span class="folderEmblem"><Glyph name={remove?"trash-2":create?"folder":"pencil"}/></span>
          <div>
            <Dialog.Title>{remove?"Удалить проект?":create?"Новый проект":"Переименовать проект"}</Dialog.Title>
            <Dialog.Description>
              {create ? "Соберите связанные встречи в одной папке." :
                remove ? "«"+from+"»" : (count ? meetings(count)+" в проекте" : "Пока без встреч")}
            </Dialog.Description>
          </div>
        </div>
        <Show when={remove} fallback={
          <TextField class="folderField" value={name()} onChange={v=>{change(v);error("")}}>
            <TextField.Label>Название проекта</TextField.Label>
            <TextField.Input ref={field} placeholder="Например, Собеседования" maxLength={80}
              spellcheck={false} aria-invalid={!!problem()} onKeyDown={e=>{
                if(e.key==="Enter"&&!e.isComposing){e.preventDefault();submit()}
              }}/>
          </TextField>
        }>
          <div class="folderKeep">
            <Glyph name={count?"audio-lines":"folder"}/>
            <div><b>{count ? "В проекте "+meetings(count) : "В проекте нет встреч"}</b>
              <p>{count ? "Записи, расшифровки и заметки останутся во «Всех встречах». Общий чат проекта станет недоступен." :
                "Удалится только пустая папка."}</p>
            </div>
          </div>
        </Show>
        <Show when={problem() || projectsLocked()}>
          <p role="alert" class="folderProblem">{problem() || (desk().incomplete ? "Часть встреч недоступна." : "Дождитесь завершения операции.")}</p>
        </Show>
        <div class="folderActions">
          <Button ref={cancel} onClick={close} disabled={!!request()}>Отмена</Button>
          <Button class="folderConfirm" onClick={submit} disabled={disabled()}>
            {request() ? "Сохраняем…" : remove ? "Удалить проект" : create ? "Создать" : "Сохранить"}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog>;
}
