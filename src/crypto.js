export const normalize = s => String(s).normalize('NFKC').trim().toLocaleLowerCase('en-US').replace(/[\p{P}\p{Z}\s]+/gu,'');
const enc=new TextEncoder(), dec=new TextDecoder();
export function b64(bytes){let s='';for(const b of new Uint8Array(bytes))s+=String.fromCharCode(b);return btoa(s).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}
export function unb64(s){if(typeof s!=='string'||s.length>19000000)throw Error('Invalid puzzle data.');return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))}
async function compress(bytes){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())}
async function decompress(bytes){const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));const reader=stream.getReader();let chunks=[],total=0;while(true){let {value,done}=await reader.read();if(done)break;total+=value.length;if(total>19000000){await reader.cancel();throw Error('Puzzle is too large.')}chunks.push(value)}let result=new Uint8Array(total),offset=0;for(let chunk of chunks){result.set(chunk,offset);offset+=chunk.length}return result}
async function key(answer,salt){const base=await crypto.subtle.importKey('raw',enc.encode(normalize(answer)),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:180000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export const DEFAULT_SKIP_AFTER = 3;
export const MAX_SKIP_AFTER = 10;
export async function seal(draft){let next={kind:'reveal',title:draft.title,message:draft.message,type:draft.type,url:draft.url,attachment:draft.attachment};for(let i=draft.questions.length-1;i>=0;i--){let q=draft.questions[i],salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const raw=crypto.getRandomValues(new Uint8Array(32));const dataKey=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);const data=b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},dataKey,await compress(enc.encode(JSON.stringify(next)))));let locks=[];for(const a of [...new Set(q.answers.split('|').map(normalize).filter(Boolean))]){let k=await key(a,salt);locks.push(b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,raw)))}next={kind:'question',prompt:q.prompt,hint:q.hintEnabled === false ? '' : q.hint,salt:b64(salt),iv:b64(iv),locks,data,index:i+1,total:draft.questions.length};
  const threshold = q.skipAfter ?? DEFAULT_SKIP_AFTER;
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > MAX_SKIP_AFTER) throw Error('Invalid skip threshold.');
  // Skippable clues carry their own content key. The counter is a local UX preference.
  if (threshold > 0) next.skip = [threshold, b64(raw)];
}
  const schedule = draft.opensAt == null ? {} : {opensAt:checkedTime(draft.opensAt)};
  return {v:1,...schedule,teaser:cleanTeaser(draft.teaser),from:draft.from,to:draft.to,theme:draft.theme,mode:draft.mode,first:next}}
async function openClue(node, raw) {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const bytes = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(node.iv)}, key, unb64(node.data));
  return validateNode(JSON.parse(dec.decode(await decompress(bytes))));
}
export async function skipClue(node, wrongTries) {
  if (!node.skip || !Number.isInteger(wrongTries) || wrongTries < node.skip[0]) throw Error('Keep guessing for now.');
  return openClue(node, unb64(node.skip[1]));
}
export async function unlock(node, answer) {
  const answerKey = await key(answer, unb64(node.salt));
  for (const lock of node.locks) {
    let raw;
    try {
      raw = await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(node.iv)}, answerKey, unb64(lock));
    } catch { continue; }
    return openClue(node, raw);
  }
  throw Error('Not quite. Try another answer, or open the hint.');
}
export function encodeGift(gift){return b64(enc.encode(JSON.stringify(gift)))}
export function validateNode(n){if(!n||typeof n!=='object')throw Error('Invalid puzzle data.');if(n.kind==='question'){
  if (n.skip !== undefined && (!Array.isArray(n.skip) || n.skip.length !== 2 ||
      !Number.isInteger(n.skip[0]) || n.skip[0] < 1 || n.skip[0] > MAX_SKIP_AFTER ||
      typeof n.skip[1] !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(n.skip[1]))) throw Error('Invalid skip settings.');
  if(typeof n.prompt!=='string'||n.prompt.length>300||typeof n.hint!=='string'||n.hint.length>160||!Number.isInteger(n.total)||n.total<1||n.total>6||!Number.isInteger(n.index)||n.index<1||n.index>n.total||!Array.isArray(n.locks)||n.locks.length<1||n.locks.length>5||n.locks.some(x=>typeof x!=='string'||x.length>100)||typeof n.data!=='string'||n.data.length>19000000||typeof n.iv!=='string'||n.iv.length!==16||typeof n.salt!=='string'||n.salt.length!==22)throw Error('Invalid clue data.')}else if(n.kind==='reveal'){for(let x of ['title','message','type','url'])if(n[x]!=null&&typeof n[x]!=='string')throw Error('Invalid reveal data.');if((n.message||'').length>3000||(n.title||'').length>100)throw Error('Invalid reveal data.');if(n.attachment&&(typeof n.attachment.name!=='string'||typeof n.attachment.mime!=='string'||typeof n.attachment.data!=='string'||n.attachment.data.length>12000000))throw Error('Invalid attachment.')}else throw Error('Unknown puzzle format.');return n}
function checkedTime(value) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > 8640000000000000) throw Error('Invalid scheduled opening.');
  return value;
}
function cleanTeaser(text = '') {
  if (typeof text !== 'string' || text.length > 100) throw Error('Invalid gift teaser.');
  return text.replace(/[\r\n\u2028\u2029]+/g, ' ').trim();
}
export function decodeGift(s){const g=JSON.parse(dec.decode(unb64(s)));if(g.v!==1||g.first?.kind!=='question')throw Error('This puzzle file or link is not supported.');validateNode(g.first);if (Object.hasOwn(g,'opensAt')) checkedTime(g.opensAt);if (Object.hasOwn(g,'teaser')) g.teaser=cleanTeaser(g.teaser);return {...g,from:String(g.from||'').slice(0,40),to:String(g.to||'').slice(0,40),theme:['forest','rose','night'].includes(g.theme)?g.theme:'forest',mode:g.mode==='personal'?'personal':'riddles'}}
export function safeURL(s){try{let u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}}
