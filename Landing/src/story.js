export const url = 'https://github.com/shinigamiyo/shini-mac';
export const version = '0.8.1';
export const source = url+'/tree/v'+version;
export const dmg = url+'/releases/download/v'+version+'/Recap-'+version+'-arm64.dmg';
export const stamp = s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
