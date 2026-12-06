import {DEFAULT_SKIP_AFTER,MAX_SKIP_AFTER,skipClue,seal,unlock,encodeGift,decodeGift,safeURL,normalize} from './crypto.js';
const app=document.querySelector('#app');
const riddles=[{prompt:'What has keys but cannot open a door?',answers:'piano|a piano|keyboard|a keyboard',hint:'You can play a tune on it.'},{prompt:'What gets wetter the more it dries?',answers:'towel|a towel',hint:'You reach for one after a shower.'},{prompt:'What has hands but cannot clap?',answers:'clock|a clock',hint:'It tells you something all day.'},{prompt:'I follow you in the light, but disappear in the dark. What am I?',answers:'shadow|a shadow|your shadow',hint:'Look down on a sunny day.'},{prompt:'What has many teeth but cannot bite?',answers:'comb|a comb',hint:'A bad hair day might need it.'},{prompt:'Unscramble this little gift: E M I L S',answers:'smile|a smile',hint:'It looks good on you.'},{prompt:'I am a number. Double me and add 6 to get 20. What am I?',answers:'7|seven',hint:'First take 6 away from 20, then halve it.'}];
const personal=["What's my go-to comfort food?","Where did we first meet?","What's our most-used inside joke?","What song do I always play?","What's my dream holiday destination?","What nickname do you call me?"];
const empty=()=>({from:'',to:'',teaser:'',title:'A little something for you',message:'',type:'message',url:'',attachment:null,theme:'forest',mode:'riddles',questions:[{...riddles[0]}]});
let draft=empty(),step=0,screen='home',gift=null,node=null,preview=false,error='',notice='',working=false,generated='',saveEnabled=false,attempts=0,firstTries=0,showHint=false;
try{const s=localStorage.getItem('cluehug-draft');if(s){draft={...empty(),...JSON.parse(s)};saveEnabled=true}}catch{}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist(){if(saveEnabled)try{localStorage.setItem('cluehug-draft',JSON.stringify({...draft,attachment:null}))}catch{notice='This device could not save your draft. Keep this tab open.'}}
function btn(t,a,cls='primary'){return `<button class="${cls}" data-action="${a}">${t}</button>`}
function field(label,name,value,placeholder='',area=false,extra=''){return `<label>${label}${area?`<textarea name="${name}" placeholder="${esc(placeholder)}" ${extra}>${esc(value)}</textarea>`:`<input name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${extra}>`}</label>`}
function envelope(open = false) {
  return `<div class="envelope${open ? ' opened' : ''}" aria-hidden="true"><span class="flap"></span><span class="wax">♥</span></div>`;
}
function header() {
  return `<header><a class="brand" href="/" aria-label="ClueHug home"><img src="/icon.svg" alt="" width="32" height="32">ClueHug</a><nav>${btn('Try a demo','demo','text')}${screen==='home'?btn('Make a surprise ↗','create','small'):btn('New surprise','new','text')}</nav></header>`;
}
function fileOpener() {
  return '<label class="secondary file-button">Open puzzle file<input class="sr-only" id="import" type="file" accept=".cluehug,application/json"></label>';
}
function home() {
  return `<main>
    <section class="hero">
      <div><h1>A little mystery.<br>A lovely <em>surprise.</em></h1>
        <p class="lead">Seal a message, photo, video or file inside a puzzle. Send it to someone who knows you.</p>
        <div class="actions">${btn('Make someone smile ↗','create')}${btn('Open an example gift','demo','secondary')}</div>
        <p class="micro">No sign-up. Just a link between you and them.</p>
      </div><div class="hero-art">${envelope()}</div>
    </section>
    <section class="starts"><h2>Start with an occasion</h2><div class="pills">
      <button data-action="template-birthday">✧ Birthday mystery ↗</button>
      <button data-action="template-because">♡ Just because ↗</button>
      <button data-action="template-bestie">☺ Best-friend test ↗</button>
    </div></section>
    <section class="open-file"><div><h3>Someone sent you a puzzle file?</h3><p>Open it here. It stays in your browser.</p></div>${fileOpener()}</section>
  </main>`;
}
function clueSettings(q, i) {
  const enabled = q.hintEnabled !== false;
  const threshold = q.skipAfter ?? DEFAULT_SKIP_AFTER;
  const options = Array.from({length: MAX_SKIP_AFTER + 1}, (_, n) => {
    const label = n === 0 ? 'Always require an answer' : `After ${n} wrong ${n === 1 ? 'guess' : 'guesses'}`;
    return `<option value="${n}" ${threshold === n ? 'selected' : ''}>${label}</option>`;
  }).join('');
  return `<div class="clue-settings">
    <label class="checkbox"><input type="checkbox" name="q${i}-hintEnabled" ${enabled ? 'checked' : ''}> Offer a hint</label>
    <div ${enabled ? '' : 'hidden'}>${field('Hint (optional)',`q${i}-hint`,q.hint,'A gentle nudge',false,'maxlength="160"')}</div>
    <label>Let them skip this clue<select name="q${i}-skipAfter">${options}</select></label>
  </div>`;
}
function creator(){let body='';if(step===0)body=`<h2>What's waiting at the end?</h2><p class="muted">Start with the good part. Your message and media stay hidden until they solve your clues. Names and the teaser are visible before the first clue.</p><div class="two">${field('From (optional)','from',draft.from,'Your name',false,'maxlength="40"')}${field('For (optional)','to',draft.to,'Their name',false,'maxlength="40"')}</div>${field('Envelope teaser (optional)','teaser',draft.teaser,'Remember the bookshop with the blue door?',false,'maxlength="100" aria-describedby="teaser-help"')}<p class="micro" id="teaser-help">One line on the outside of the envelope. Up to 100 characters.</p>${field('Reveal title','title',draft.title,'You did it!',false,'maxlength="100"')}${field('Your message','message',draft.message,'An inside joke, a big thank-you, or a little love note…',true,'maxlength="3000"')}<label>Add something extra<select name="type">${[['message','Just my message'],['link','A link or playlist'],['image','A photo'],['video','A video'],['file','Any file']].map(([v,l])=>`<option value="${v}" ${draft.type===v?'selected':''}>${l}</option>`).join('')}</select></label>${draft.type!=='message'?`${field(draft.type==='image'?'Photo URL (or choose a photo below)':draft.type==='video'?'Video URL (YouTube, Vimeo or a direct video link)':'Link (http or https)','url',draft.url,'https://…',false,'type="url"')}<p class="micro">The original service still controls access. External content is only loaded after the reveal.</p>${['image','video','file'].includes(draft.type)?`<label class="upload">${draft.attachment?'✓ '+esc(draft.attachment.name):'＋ Choose a '+(draft.type==='image'?'photo':'file')}<input type="file" id="attachment" ${draft.type==='image'?'accept="image/*"':draft.type==='video'?'accept="video/*"':''}></label>${draft.attachment?btn('Remove file','remove-file','text'):''}<p class="micro">Images are resized for sharing. Other files up to 8 MB use a downloadable puzzle file instead of a link.</p>`:''}`:''}`;
if(step===1)body=`<h2>Make them a little curious.</h2><p class="muted">Choose ready-made riddles or make it a "how well do you know me?" moment.</p><div class="mode-row">${btn('✧ Riddles & puzzles','mode-riddles',draft.mode==='riddles'?'choice selected':'choice')}${btn('♡ How well do you know me?','mode-personal',draft.mode==='personal'?'choice selected':'choice')}</div><div class="question-list">${draft.questions.map((q,i)=>`<article class="question"><div class="question-head"><strong>Clue ${i+1}</strong><div>${i?btn('↑',`up-${i}`,'icon-button'):''}${draft.questions.length>1?btn('Remove',`remove-${i}`,'text'):''}</div></div>${field('Question',`q${i}-prompt`,q.prompt,'Write a riddle or a personal question',true,'maxlength="300"')}${field('Accepted answer(s)',`q${i}-answers`,q.answers,'e.g. Bengaluru | Bangalore',false,'maxlength="200" autocapitalize="none" autocorrect="off" spellcheck="false"')}<p class="micro">Separate alternatives with | (up to 5). Case, spaces and punctuation don't matter.</p>${clueSettings(q,i)}</article>`).join('')}</div><p class="micro">A skippable clue includes its opening key in the gift. Someone inspecting the file or link can skip it early.</p><div class="actions">${draft.questions.length<6?btn('＋ Write a clue','add','secondary'):''}${btn('Browse question ideas','ideas','text')}</div><div id="idea-bank" class="idea-bank" hidden>${draft.mode==='personal'?personal.map((q,i)=>btn(q,`personal-${i}`,'idea')).join(''):riddles.map((q,i)=>btn(q.prompt,`riddle-${i}`,'idea')).join('')}</div>`;
if(step===2)body=`<h2>Give it your kind of feeling.</h2><p class="muted">Same little mystery. Your personal touch.</p><div class="themes">${[['forest','✧','Evergreen','Warm & thoughtful'],['rose','♡','Rosewater','Soft & sweet'],['night','✦','Midnight','A little dramatic']].map(([v,e,t,d])=>`<button class="theme ${v} ${draft.theme===v?'selected':''}" aria-pressed="${draft.theme===v}" data-action="theme-${v}"><span>${e}</span><strong>${t}</strong><small>${d}</small></button>`).join('')}</div><div class="summary"><strong>${draft.questions.length} clue${draft.questions.length!==1?'s':''} · ${esc(draft.type)} reveal</strong><p>${esc(draft.to?'Made for '+draft.to:'Made for someone special')}. No timer. Unlimited retries. Hints only if you add them.</p></div><label>Scheduled opening (optional)<input type="datetime-local" name="opensLocal" value="${esc(draft.opensLocal||'')}" aria-describedby="schedule-help"></label><p class="micro" id="schedule-help">Choose a time in ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}. Leave blank for immediate opening. The receiver’s device clock controls this delay and can be changed.</p><label class="checkbox"><input type="checkbox" id="save-draft" ${saveEnabled?'checked':''}> Save text draft on this device</label><p class="micro">Off by default on new devices. Files aren't saved. Clear your draft any time below.</p>${btn('Play recipient preview ↗','preview','secondary')}<p class="micro">Your answers won't be shown in the recipient experience. Test your spelling before you share.</p>`;
if(step===3)body=`${envelope()}<h2>A little joy, ready to go.</h2><p class="muted">You choose who gets it. Nothing is sent automatically.</p>${generated?`<label>Your surprise link<textarea id="share-link" readonly>${esc(generated)}</textarea></label><div class="actions">${btn('Copy link','copy')}${navigator.share?btn('Share…','share','secondary'):''}</div><p class="micro">${generated.length.toLocaleString()} characters. If a messenger cuts it off, send the puzzle file below instead.</p>${qrPanel(generated)}`:`<div class="info">Your surprise is too large for a reliable chat link. Download the encrypted puzzle file, send it as an attachment, and ask them to open it on this site.</div>`}${btn('Download puzzle file ↓','download','secondary')}<div class="info"><strong>Before you send</strong><p>Anyone with the link or file can try it and forward it. Familiar answers and built-in riddles are guessable. This isn't a vault.</p><p>Links can't be revoked or edited. Changes make a new link. Keep this site available for recipients.</p><p>No open tracking, scores sent back, or surprise uploads to a server.</p></div>${btn('Edit this surprise','edit','text')}`;
return `<main class="creator"><div class="creator-main"><div class="backline">${btn('← Back',step===0?'home':'back','text')}<span>${step<3?'STEP '+(step+1)+' OF 3':'READY TO SHARE'}</span></div><div class="step-track" aria-label="Gift creation steps">${['The surprise','The clues','The feeling'].map((x,i)=>`<span aria-current="${i===step?'step':'false'}" class="${i<=step?'active':''}">${i+1} ${x}</span>`).join('')}</div>${body}${step<3?`<div class="creator-bottom">${btn(working?'Wrapping…':step===2?'Create surprise link ↗':'Continue →','next')}<span class="micro">${step===0?'Next: add your clues':step===1?'Next: the finishing touch':'No sign-up needed'}</span></div>`:''}<div class="draft-actions">${btn('Clear saved draft','clear','text')}</div></div></main>`}
let celebrate = false;
try { celebrate = localStorage.getItem('cluehug-celebrate') === 'yes'; } catch {}
function qrPanel(url) {
  // Version 40 at error correction L holds 2,953 bytes in a single byte segment.
  if (new TextEncoder().encode(url).length > 2953) {
    return '<p class="micro">This link exceeds the size of a single QR code. Share the link or puzzle file.</p>';
  }
  return '<details class="qr-panel"><summary>QR code for printing</summary><div class="qr-content" aria-live="polite"></div></details>';
}
app.addEventListener('toggle', async event => {
  const panel = event.target;
  if (!panel.matches('details.qr-panel') || !panel.open) return;
  const content = panel.querySelector('.qr-content');
  if (content.childElementCount) return;
  const url = generated;
  try {
    const {makeQrImage} = await import('./qr.js');
    const image = makeQrImage(url);
    const download = document.createElement('a');
    download.href = image.src;
    download.download = 'cluehug-gift-qr.png';
    download.className = 'secondary';
    download.textContent = 'Download QR image';
    content.replaceChildren(image, download);
  } catch {
    content.textContent = 'This QR code could not be created. Share the link or puzzle file instead.';
  }
}, true);
function previewBar() {
  return preview ? `<div class="preview-bar">RECIPIENT PREVIEW ${btn('Back to editor','exit-preview','text')}</div>` : '';
}
let openingTimer;
function waitingForDate() {
  return gift?.opensAt > Date.now();
}
function scheduleLabel() {
  return new Intl.DateTimeFormat(undefined,{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(gift.opensAt);
}
function refreshOpening() {
  clearTimeout(openingTimer);
  if (screen!=='sealed' || !gift.opensAt) return;
  const button=app.querySelector('[data-action="open-gift"]');
  const status=app.querySelector('#opening-status');
  const waiting=waitingForDate();
  button.disabled=waiting;
  status.textContent=waiting ? 'Opens '+scheduleLabel() : 'Ready to open';
  if (waiting) openingTimer=setTimeout(refreshOpening,Math.min(60000, Math.max(1,gift.opensAt-Date.now())));
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refreshOpening()});
function sealedGift() {
  const heading = gift.from.trim() ? 'A gift from ' + esc(gift.from) : 'A gift for you';
  return `<main class="player ${gift.theme}">${previewBar()}
    <div class="player-inner sealed-opening">
      ${envelope()}
      <h1>${heading}</h1>
      ${gift.teaser ? `<p class="teaser">${esc(gift.teaser)}</p>` : ''}
      ${gift.opensAt?'<p class="opening-status" id="opening-status" role="status"></p>':''}
      ${btn('Open the first clue','open-gift')}
      <label class="checkbox motion-choice"><input type="checkbox" id="celebrate" ${celebrate?'checked':''}> Animate the reveal</label>
    </div>
  </main>`;
}
function player(){let n=node;return `<main class="player ${gift.theme}${celebrate && n.kind==='reveal'?' celebrate':''}">${previewBar()}<div class="player-inner"><div class="eyebrow">${gift.from?'A LITTLE SOMETHING FROM '+esc(gift.from):'SOMEONE THOUGHT OF YOU'}</div>${n.kind==='question'?`${envelope()}<p class="clue-count">CLUE ${n.index} OF ${n.total}</p><div class="progress" aria-hidden="true">${Array.from({length:Math.min(6,n.total)},(_,i)=>`<i class="${i+1<n.index?'done':i+1===n.index?'current':''}"></i>`).join('')}</div><h1>${esc(n.prompt)}</h1><p class="muted">${gift.to?esc(gift.to)+', ':''}a surprise is waiting on the other side.</p><form id="answer-form"><label class="sr-only" for="answer">Your answer</label><input id="answer" inputmode="text" enterkeyhint="go" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Your best guess…" maxlength="200" required><button class="primary" ${working?'disabled':''}>${working?'Checking…':'Try my answer →'}</button></form><div class="answer-message" role="status">${esc(error)}</div>${n.hint?`<button class="text" data-action="hint" aria-controls="clue-hint" aria-expanded="${showHint}">${showHint?'Hide hint':'Need a little hint?'}</button><p id="clue-hint" class="hint" ${showHint?'':'hidden'}>${esc(n.hint)}</p>`:`<p class="micro">No hint for this one. Ask the sender for a nudge if you're stuck.</p>`}${n.skip && attempts >= n.skip[0] ? btn('Skip this clue','skip','secondary') : ''}<p class="micro">No rush. Unlimited guesses. Spaces, punctuation and capitals don't matter.</p>`:`${envelope(true)}<p class="clue-count">YOU UNLOCKED IT</p><h1>${esc(n.title||'This is for you.')}</h1><div class="reveal-message">${esc(n.message)}</div><div id="media"></div>${gift.mode==='personal'?`<p class="score">${firstTries} of ${gift.first.total} clues on the first try. Your result stays with you.</p>`:''}<div class="actions centered">${btn('Play again','replay','secondary')}${btn('Make one back ↗','new')}</div>`}</div></main>`}
function focusHeading() {
  const heading = app.querySelector('main h1, main h2');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function render(){
  const previous = document.activeElement;
  const focusKey = previous?.dataset.action ? '[data-action="' + CSS.escape(previous.dataset.action) + '"]'
    : previous?.name ? '[name="' + CSS.escape(previous.name) + '"]'
    : previous?.id ? '#' + CSS.escape(previous.id) : '';
if(typeof mediaURLs!=='undefined'){for(let u of mediaURLs)URL.revokeObjectURL(u);mediaURLs=[]}document.documentElement.dataset.theme=(screen==='play'||screen==='sealed')?gift.theme:draft.theme;app.classList.toggle('working',working);app.innerHTML=header()+((screen==='home')?home():screen==='create'?creator():screen==='invalid'?`<main class="invalid"><h1>This mystery won't open.</h1><p>${esc(error)}</p><p>Ask the sender to copy the full link again, or open their puzzle file below.</p>${fileOpener()}${btn('Make a surprise','new')}</main>`:screen==='sealed'?sealedGift():player())+`<div class="toast" role="status">${screen!=='play'?esc(error||notice):''}</div><footer><span>ClueHug · Good things, a little hidden.</span><button data-action="privacy" class="text">Privacy & how it works</button></footer><dialog id="privacy"><h2>For surprises. Not secrets.</h2><p>Puzzles are encrypted in your browser using AES-GCM and answer-derived keys (PBKDF2). Questions, names, the envelope teaser, scheduled time, hints and theme are visible in the link. Messages and files are encrypted, but familiar answers can be guessed offline. No rate limits or identity checks.</p><p>We don't upload your surprises, add analytics, or send scores. The web host still receives ordinary page requests. Your messenger receives the full link when you share it. External media loads only after solving; its provider may receive your IP and enforce its own access rules.</p><p>Optional text drafts stay in this browser. Files aren't saved. Anyone with your link can forward it. There's no expiry, revocation, cloud backup or edit-in-place. Never include credentials, financial data or sensitive personal details.</p>${btn('Got it','close-privacy')}</dialog>`;if(screen==='play'&&node.kind==='reveal')renderMedia();refreshOpening();if(focusKey)app.querySelector(focusKey)?.focus({preventScroll:true});}
let mediaURLs=[];
function renderMedia(){let host=document.querySelector('#media'),n=node;if(n.attachment){let a=n.attachment;let bytes;try{bytes=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0))}catch{host.textContent='This attachment could not be decoded.';return}const url=URL.createObjectURL(new Blob([bytes],{type:a.mime}));mediaURLs.push(url);if(a.mime.startsWith('image/')&&!a.mime.includes('svg')){let im=new Image();im.src=url;im.alt='The photo in your surprise';im.className='reveal-photo';host.append(im)}else if(a.mime.startsWith('video/')){let v=document.createElement('video');v.controls=true;v.src=url;host.append(v)}let link=document.createElement('a');link.href=url;link.download=a.name;link.textContent='Download '+a.name;link.className='secondary';host.append(link)}else if(n.url){let url=safeURL(n.url);if(!url){host.textContent='This link is not supported.';return}if(n.type==='image'){let im=new Image();im.src=url;im.alt='Your surprise photo';im.className='reveal-photo';im.referrerPolicy='no-referrer';im.onerror=()=>{im.remove();let p=document.createElement('p');p.textContent='The photo could not load. Open it below instead.';host.prepend(p)};host.append(im)}let link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open '+(n.type==='video'?'your video':n.type==='image'?'the original photo':'your surprise')+' ↗';link.className='primary';host.append(link);let p=document.createElement('p');p.className='micro';p.textContent=new URL(url).hostname+' · Opens in a new tab';host.append(p)}}
function validate(){if(step===0){if(!draft.message.trim()&&!draft.url.trim()&&!draft.attachment)throw Error('Add a message, link or file for them to discover.');if(draft.type!=='message'&&draft.url&&!safeURL(draft.url))throw Error('Use a full http or https link.');if(draft.type!=='message'&&!draft.url&&!draft.attachment)throw Error('Add the link or choose a file, or select "Just my message".')}if(step>=1){for(let [i,q] of draft.questions.entries()){const a=q.answers.split('|').map(normalize).filter(Boolean);if(!q.prompt.trim()||!a.length)throw Error('Add a question and answer for clue '+(i+1)+'.');if(a.length>5)throw Error('Use no more than 5 answer alternatives per clue.')}}}
function scheduledTime() {
  if (!draft.opensLocal) return undefined;
  const date = new Date(draft.opensLocal);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw Error('Choose a future opening time or clear the date.');
  const local = new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  if (local !== draft.opensLocal.slice(0,16)) throw Error('That time does not exist in your time zone. Choose another time.');
  return date.getTime();
}
async function prepare(){if(!crypto.subtle||!window.CompressionStream||!window.DecompressionStream)throw Error('Your browser cannot wrap puzzles. Open this site in a recent Chrome, Firefox or Safari browser over HTTPS.');for(let s=0;s<2;s++){const old=step;step=s;try{validate()}finally{step=old}}working=true;error='';render();try{gift=await seal({...draft,opensAt:scheduledTime()});const encoded=encodeGift(gift);const url=location.origin+location.pathname+'#g='+encoded;generated=url.length<=24000?url:'';}finally{working=false}}
function start(g,isPreview=false){if(!crypto.subtle||!window.DecompressionStream){screen='invalid';error='This browser cannot open encrypted puzzles. Try opening this link in a recent Chrome, Firefox or Safari browser.';render();return}gift=g;node=g.first;screen=(Object.hasOwn(g,'teaser')||g.opensAt)?'sealed':'play';preview=isPreview;attempts=0;firstTries=0;showHint=false;error='';render();focusHeading()}
async function action(a){if(working)return;error='';notice='';try{if(a==='open-gift' && screen==='sealed'){if(waitingForDate()){refreshOpening();return}screen='play';render();focusHeading();return}if(a==='create'){screen='create';step=0}if(a.startsWith('template-')){const t=a.slice(9);draft=empty();if(t==='birthday'){draft.title='Another year of being wonderful.';draft.message='Happy birthday! This little puzzle was just the wrapping. You are the real gift. 🎂';draft.questions=[{...riddles[5]}]}if(t==='because'){draft.title='No occasion needed.';draft.message='Just a little reminder: I am really glad you are in my life. ♡';draft.questions=[{...riddles[3]}]}if(t==='bestie'){draft.mode='personal';draft.title='Certified favorite human.';draft.message='A few questions could never sum up our friendship. Here’s to our next adventure!';draft.questions=[{prompt:personal[1],answers:'',hint:''},{prompt:personal[0],answers:'',hint:''}]}screen='create';step=0;persist()}if(a==='home'){screen='home'}if(a==='new'){if(screen==='create'&&!confirm('Start a new surprise? Save or share your current one first.'))return;draft=empty();screen='create';step=0;history.replaceState(null,'',location.pathname);gift=null;generated='';persist()}if(a==='back')step=Math.max(0,step-1);if(a==='next'){if(working)return;validate();if(step===2){await prepare();step=3}else step++;persist()}if(a==='edit')step=0;if(a==='add'){draft.questions.push({prompt:'',answers:'',hint:''});persist()}if(a==='ideas'){document.querySelector('#idea-bank').hidden=!document.querySelector('#idea-bank').hidden;return}if(a.startsWith('riddle-')||a.startsWith('personal-')){let [t,i]=a.split('-');let q=t==='riddle'?{...riddles[+i]}:{prompt:personal[+i],answers:'',hint:''};if(draft.questions.length===1&&!draft.questions[0].answers)draft.questions[0]=q;else if(draft.questions.length<6)draft.questions.push(q);else throw Error('Up to six clues keeps this little gift fun.');persist()}if(a.startsWith('remove-')&&a!=='remove-file'){draft.questions.splice(+a.split('-')[1],1);persist()}if(a.startsWith('up-')){let i=+a.split('-')[1];[draft.questions[i-1],draft.questions[i]]=[draft.questions[i],draft.questions[i-1]];persist()}if(a==='remove-file'){draft.attachment=null;persist()}if(a.startsWith('mode-')){let mode=a.slice(5);if(draft.mode!==mode){draft.mode=mode;if(draft.questions.length===1&&(draft.questions[0].prompt===riddles[0].prompt||draft.questions[0].prompt===personal[0]))draft.questions=mode==='personal'?[{prompt:personal[0],answers:'',hint:''}]:[{...riddles[0]}];persist()}}if(a.startsWith('theme-')){draft.theme=a.slice(6);persist()}if(a==='preview'){await prepare();start(gift,true);return}if(a==='exit-preview'){screen='create';step=2;preview=false}if(a==='demo'){
  working=true;
  const example=empty();
  example.from='Mira';
  example.teaser='Two clues before our next coffee.';
  example.title='Coffee is on me.';
  example.message='Saturday, ten o’clock. I’ll save you the window seat.';
  example.questions=[{...riddles[0]},{...riddles[5]}];
  try { start(await seal(example)); }
  finally { working=false; }
  return;
}if(a==='skip'){
  working=true;
  try { advance(await skipClue(node,attempts)); }
  catch { working=false;error='This clue could not be skipped. You can still try an answer.';render(); }
  return;
}
if(a==='hint'){
  showHint=!showHint;
  const toggle=app.querySelector('[data-action="hint"]');
  toggle.setAttribute('aria-expanded',String(showHint));
  toggle.textContent=showHint?'Hide hint':'Need a little hint?';
  app.querySelector('#clue-hint').hidden=!showHint;
  return;
}if(a==='replay'){start(gift,preview);return}if(a==='copy'){try{await navigator.clipboard.writeText(generated);notice='Link copied. Send it to your person.'}catch{document.querySelector('#share-link').select();throw Error('Select and copy the link above. Clipboard access is unavailable.')}}if(a==='share'){try{await navigator.share({title:'A little surprise for you',url:generated})}catch(e){if(e.name!=='AbortError')throw Error('Sharing unavailable. Copy the link instead.')}}if(a==='download'){const url=URL.createObjectURL(new Blob([JSON.stringify(gift)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='a-little-surprise.cluehug';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}if(a==='clear'){localStorage.removeItem('cluehug-draft');saveEnabled=false;notice='Saved draft cleared. Your open editor is unchanged.'}if(a==='privacy'){document.querySelector('#privacy').showModal();return}if(a==='close-privacy'){document.querySelector('#privacy').close();return}render();if(['create','new','home','edit','next','back','exit-preview'].includes(a)||a.startsWith('template-'))focusHeading()}catch(e){working=false;error=e.message||'Something went wrong. Please try again.';render()}}
app.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action)});
app.addEventListener('input',e=>{let n=e.target.name;if(!n)return;if(n.startsWith('q')){let [i,k]=n.slice(1).split('-');const q=draft.questions[+i];
  if(k==='hintEnabled'){
    q.hintEnabled=e.target.checked;
    e.target.closest('.clue-settings').querySelector('div').hidden=!q.hintEnabled;
  } else if(k==='skipAfter') q.skipAfter=Number(e.target.value);
  else q[k]=e.target.value}else draft[n]=e.target.value;generated='';persist()});
app.addEventListener('change',async e=>{try{if(e.target.id==='celebrate'){
  celebrate=e.target.checked;
  try { localStorage.setItem('cluehug-celebrate',celebrate?'yes':'no'); } catch {}
  return;
}if(e.target.name==='type'){draft.type=e.target.value;draft.url='';draft.attachment=null;render();persist()}if(e.target.id==='save-draft'){saveEnabled=e.target.checked;if(saveEnabled)persist();else localStorage.removeItem('cluehug-draft')}if(e.target.id==='attachment'){let f=e.target.files[0];if(!f)return;if(f.size>8*1024*1024)throw Error('Choose a file under 8 MB, or use a link instead.');let blob=f;if(draft.type==='image'){if(!f.type.startsWith('image/'))throw Error('Choose an image file.');const bitmap=await createImageBitmap(f);const canvas=document.createElement('canvas');let ratio=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.78));bitmap.close()}const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let b of buf)s+=String.fromCharCode(b);draft.attachment={name:draft.type==='image'?f.name.replace(/\.[^.]+$/,'')+'.jpg':f.name,mime:blob.type||'application/octet-stream',data:btoa(s)};draft.url='';notice='File added. Large surprises share as a puzzle file.';render()}if(e.target.id==='import'){const f=e.target.files[0];if(!f)return;if(f.size>14*1024*1024)throw Error('This puzzle file is too large. Ask for a smaller one.');const raw=JSON.parse(await f.text());start(decodeGift(encodeGift(raw)));history.replaceState(null,'',location.pathname)}}catch(err){error=err.message;render()}});
function advance(next) {
  node=next;
  attempts=0;
  showHint=false;
  working=false;
  error='';
  render();
  focusHeading();
}
app.addEventListener('submit',async e=>{if(e.target.id!=='answer-form')return;e.preventDefault();if(working)return;const answer=document.querySelector('#answer').value;if(!normalize(answer))return;working=true;error='';const submit=e.target.querySelector('button');submit.disabled=true;submit.textContent='Checking…';try{const next=await unlock(node,answer);if(attempts===0)firstTries++;advance(next)}catch{working=false;attempts++;error=node.skip && attempts>=node.skip[0] ? 'Not quite. Try again or skip this clue.' : 'Not quite. Try again'+(node.hint?' or take a hint.':'.');render();document.querySelector('#answer')?.focus()}});
function loadHash(){if(location.hash.startsWith('#g=')){try{if(location.hash.length>19000000)throw Error('This link is too long. Ask for the puzzle file instead.');start(decodeGift(location.hash.slice(3)))}catch{screen='invalid';error='The link is incomplete or damaged. Nothing was opened.';render()}}else render()}
window.addEventListener('hashchange',loadHash);loadHash();
