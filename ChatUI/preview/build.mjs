import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here, "../..");
const out=join(root,"out/preview");
const source=join(root,"Sources/Shini/Web/chat.js");
const read=file=>readFileSync(join(here,file),"utf8");
const native="window.webkit.messageHandlers.chat.postMessage";
const bundle=readFileSync(source,"utf8");
if(bundle.split(native).length!==2)throw Error("Check preview bridge and rebuild.");
const nonce=randomBytes(16).toString("base64");
mkdirSync(out,{recursive:true});
const sample=join(out,"letter-demo-denis.m4a");
if(!existsSync(sample)) {
  const temp=join(root,"out/media/note.aiff");
  mkdirSync(dirname(temp),{recursive:true});
  execFileSync("say",["-v","Milena","-r","170","-o",temp,"Идея для первого письма. Объяснить, где найти договор, как сверить данные и куда написать, если в них ошибка. Пока банк проверяет оплату, уберём из письма кнопку с тарифами. В четверг покажу новый текст Денису."]);
  execFileSync("afconvert",["-f","m4af","-d","aac","-b","48000",temp,sample]);
}
const data="const sampleCall="+read("launch.json")+";\nconst voiceSample='data:audio/mp4;base64,"+readFileSync(sample).toString("base64")+"';\n";
const offline="(()=>{\n"+data+["examples.js","bridge.js","sheets.js","agenda.js"].map(read).join("\n")+"\n})();\n";
const wrap=code=>'<script nonce="'+nonce+'">'+code.replace(/<\/script/gi,"<\\/script")+"</script>";
const licenseFiles=["ChatUI/studio/fonts/LICENSE","Sources/Shini/Web/chat-licenses.md","Sources/Shini/Lucide/LICENSE"];
const credits=licenseFiles.map(p=>readFileSync(join(root,p),"utf8")).join("\n").replaceAll("--","- -");
const html=[
  '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-'+nonce+'\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; media-src data: blob:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">',
  '<title>Recap · Интерактивный пример</title><style>'+read("preview.css")+'</style></head><body>',
  wrap(offline),wrap(bundle.replace(native,"window.shiniPreviewBridge")),
  '</body></html><!--\n'+credits+'\n-->'
].join("\n");
writeFileSync(join(out,"Recap.html"),html);
console.log("Recap.html",Buffer.byteLength(html),"bytes");
