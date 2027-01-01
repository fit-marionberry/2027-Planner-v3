/* Private single-user cloud sync; plain Supabase Auth + PostgREST. */
(function(){
'use strict';
const conf=window.CLOUD_CONFIG||{}, scope=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')||'/', prefix='planner.cloud.'+scope+'.', storeKey=prefix+'yyp.mine';
const localKey=k=>prefix+k;
const read=(k)=>{try{return JSON.parse(localStorage.getItem(prefix+k)||'null')}catch(e){return null}};
const write=(k,v)=>localStorage.setItem(prefix+k,JSON.stringify(v));
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const equal=(a,b)=>{if(a===b)return true;if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>equal(x,b[i]));if(obj(a)&&obj(b)){const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&equal(a[k],b[k]))}return false};
function merge(base,local,remote,path='',conflicts=[]){
 if(equal(local,remote))return clone(local);
 if(equal(local,base))return clone(remote);
 if(equal(remote,base))return clone(local);   if(path==='state.px_focus.logs' &&    (base===undefined||Array.isArray(base)) &&    Array.isArray(local) && Array.isArray(remote)){    const valid=xs=>xs.every(x=>obj(x)&&     typeof x.id==='string'&&x.id.length>0)     &&new Set(xs.map(x=>x.id)).size===xs.length;    if([base||[],local,remote].every(valid)){     const b=new Map((base||[]).map(x=>[x.id,x]));     const l=new Map(local.map(x=>[x.id,x]));     const r=new Map(remote.map(x=>[x.id,x]));     const out=[];      for(const id of new Set([...l.keys(),...r.keys(),...b.keys()])){       const v=merge(b.get(id),l.get(id),r.get(id),         path+'.'+id,conflicts);       if(v!==undefined)out.push(v);     }     return out;   }  }
 if(obj(base)&&obj(local)&&obj(remote)||base===undefined&&obj(local)&&obj(remote)){
  const out=Object.create(null);for(const k of new Set([...Object.keys(base||{}),...Object.keys(local),...Object.keys(remote)])){
   const v=merge(base&&base[k],local[k],remote[k],path?path+'.'+k:k,conflicts);if(v!==undefined)out[k]=v;
  }return out;
 }
 conflicts.push(path||'planner');return clone(local);
}
window.Cloud={merge,equal,storeKey:localKey};
let session=read('session'),meta=read('meta'),raw=null,active=false,busy=false,timer,blocked=false,conflict=null,refreshing=null,bar,status,signout,syncButton;
function validConf(){return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(conf.url||'')&&/^sb_publishable_/.test(conf.key||'')}
function say(t){if(status)status.textContent=t}
function message(t){const e=document.querySelector('.cloud-error');if(e)e.textContent=t}
function gate(title,body){document.documentElement.classList.add('ready');document.getElementById('app').innerHTML='<div class="cloud-gate"><section class="cloud-card"><h1>'+C.esc(title)+'</h1>'+body+'<p class="cloud-error" role="alert"></p></section></div>'}
async function req(path,opts={},token){
 const headers={'apikey':conf.key,'Content-Type':'application/json',...opts.headers};
 if(token)headers.Authorization='Bearer '+token;
 const r=await fetch(conf.url.replace(/\/$/,'')+path,{...opts,headers,cache:'no-store'});
 const t=await r.text();let data;try{data=t?JSON.parse(t):null}catch(e){data=null}
 if(!r.ok){const error=new Error(data?.message||data?.msg||data?.error_description||'Request failed ('+r.status+')');error.status=r.status;throw error}
 return data;
}
function saveSession(s){session={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in,user:s.user};write('session',session)}
async function token(){
 if(!session)throw new Error('Please sign in.');
 if(session.expires_at>Date.now()/1000+60)return session.access_token;
 if(!refreshing)refreshing=(async()=>{const s=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});saveSession(s);return session.access_token})().finally(()=>refreshing=null);
 return refreshing;
}
async function rest(path,opts){return req('/rest/v1/planner_sync'+path,opts,await token())}
function filter(){return '?user_id=eq.'+encodeURIComponent(session.user.id)}
async function getRemote(){const rows=await rest(filter()+'&select=revision,payload');return rows[0]||null}
function validPayload(p){return obj(p)&&obj(p.plan)&&!PlannerCheck(p.plan).length&&obj(p.state)&&obj(p.state.days)}
function persistMeta(row){meta={owner:session.user.id,revision:row.revision,base:clone(row.payload)};write('meta',meta)}
function snapshot(){return {plan:clone(raw),state:clone(C.store.state)}}
function editing(){return !!document.querySelector('#modal.open')||!!document.querySelector('#wl.open')||(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))}
function apply(p){if(!validPayload(p))throw new Error('Invalid remote planner; no changes applied.');const old=C.store.state;C.store.replaceRemote(clone(p.state));if(!equal(raw,p.plan)||!equal(old.hab_list,p.state.hab_list)){write('plan',p.plan);location.reload();return}const theme=p.state.settings?.theme||App.P.theme;if(['meadow','blush','summit'].includes(theme)){App.P.theme=theme;document.documentElement.dataset.theme=theme}App.render()}
function makeBar(){bar=document.createElement('div');bar.className='cloud-bar';bar.innerHTML='<strong role="status">Connecting…</strong><button type="button" data-sync>Sync now</button><button type="button" data-out>Sign out</button>';document.body.appendChild(bar);status=bar.querySelector('strong');signout=bar.querySelector('[data-out]');syncButton=bar.querySelector('[data-sync]');syncButton.onclick=()=>{if(conflict)resolveConflict();else if(blocked){localStorage.removeItem(prefix+'session');location.reload()}else run(true)};signout.onclick=logout}
function start(p){raw=clone(p.plan);write('plan',raw);localStorage.setItem(storeKey,JSON.stringify(p.state));window.PLANNER=clone(raw);App.start(window.PLANNER,PlannerCheck(window.PLANNER));active=true;makeBar();say(navigator.onLine?'Ready to sync':'Offline · saved here');setInterval(()=>run(false),15000);window.addEventListener('online',()=>run(false));window.addEventListener('offline',()=>say('Offline · saved here'));window.addEventListener('focus',()=>run(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden)run(false)});run(false)}
function schedule(){if(!active)return;say(conflict?'Conflict · review':navigator.onLine?'Saved here · pending':'Offline · saved here');clearTimeout(timer);timer=setTimeout(()=>run(false),850)}
Cloud.changed=k=>{if(k===storeKey)schedule()};
async function run(manual){
 if(!active||busy||blocked||conflict||!navigator.onLine)return;
 if(editing())return;
 busy=true;say('Syncing…');
 try{
  const remote=await getRemote();if(!remote)throw new Error('Cloud planner missing. Your local copy is safe.');
  if(!validPayload(remote.payload))throw new Error('Unexpected cloud data.');
  if(editing()){say('Saved here · pending');return}
  const before=snapshot(), conflicts=[], next=merge(meta.base,before,remote.payload,'',conflicts);
  if(conflicts.length){conflict={remote,before,next,base:clone(meta.base),paths:conflicts};write('conflict',{local:before,remote:remote.payload});say('Conflict · review');syncButton.textContent='Review';return}
  let result=remote;
  if(!equal(next,remote.payload)){
    const rows=await rest(filter()+'&revision=eq.'+remote.revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({revision:remote.revision+1,payload:next,updated_at:new Date().toISOString()})});
    if(!rows.length){say('Changed elsewhere · retrying');setTimeout(()=>run(false),1000);return}
    result=rows[0];
  }
  // Edits made while a request was in flight must remain local and be merged on the next pass.
  const current=snapshot(), late=[];const combined=merge(before,current,result.payload,'',late);
  if(late.length){conflict={remote:result,before:current,next:combined,base:before,paths:late};write('conflict',{local:current,remote:result.payload});say('Conflict · review');syncButton.textContent='Review';return}
  if(editing()&&!equal(current,combined)){say('Saved here · pending');return}
  persistMeta(result);if(!equal(current,combined))apply(combined);say(equal(combined,result.payload)?'Synced '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'Saved here · pending');
 }catch(e){if(e.status===401||e.status===403||e.status===400){blocked=true;say('Sign in again');syncButton.textContent='Reconnect'}else say('Sync unavailable · saved here');console.warn('Cloud sync:',e.message)}
 finally{busy=false}
}
function download(v,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(v,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function resolveConflict(){
 if(!conflict)return;
 const c=conflict;const choice=prompt('Both devices changed the same fields: '+c.paths.slice(0,5).join(', ')+'. Type device to keep this device’s conflicting values, or cloud to keep the cloud values. Cancel to decide later.');
 if(choice!=='device'&&choice!=='cloud')return;
 download({local:snapshot(),cloud:c.remote.payload},'planner-conflict-backup.json');
 // Keep edits in unrelated fields; conflicting values chosen by the user.
 if(choice==='cloud') {
   const paths=[];c.next=merge(c.base,c.remote.payload,snapshot(),'',paths);
 }else {const paths=[];c.next=merge(c.base,snapshot(),c.remote.payload,'',paths)}
 persistMeta(c.remote);apply(c.next);conflict=null;syncButton.textContent='Sync now';run(false);
}
async function logout(){
 if(!confirm('Sign out? This removes the cached planner from this browser. Download a backup first if sync is pending.'))return;
 if(busy){say('Please wait for sync');return}
 if(meta&&!equal(snapshot(),meta.base)){download(snapshot(),'planner-unsynced-backup.json');if(!confirm('Unsynced changes were downloaded. Continue signing out?'))return}
 try{await req('/auth/v1/logout',{method:'POST'},await token())}catch(e){}
 for(const k of ['session','meta','plan','conflict'])localStorage.removeItem(prefix+k);
 for(const k of [storeKey,localKey('yyp.undo'),localKey('yyp.welcomed')])localStorage.removeItem(k);location.reload();
}
function login(){
 gate('Your year planner','<p>Sign in to your private planner.</p><form id="cloud-login"><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button>Sign in</button></form>');
 const f=document.getElementById('cloud-login');f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;message('Signing in…');try{const s=await req('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.elements.email.value,password:f.elements.password.value})});if(meta&&meta.owner!==s.user.id){for(const k of ['meta','plan','conflict'])localStorage.removeItem(prefix+k);localStorage.removeItem(storeKey);meta=null}saveSession(s);await connect()}catch(e){message(e.message);b.disabled=false}};
}
function setup(){
 gate('Set up your planner','<p>Only once, import your private planner configuration. If you have used the old planner, also import its Settings backup.</p><form id="cloud-setup"><label>Private planner JSON<input name="plan" type="file" accept=".json" required></label><label>Previous tracking backup (optional)<input name="backup" type="file" accept=".json"></label><button>Save and open planner</button></form>');
 const f=document.getElementById('cloud-setup');f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{const plan=JSON.parse(await f.elements.plan.files[0].text()),state=f.elements.backup.files[0]?JSON.parse(await f.elements.backup.files[0].text()):{v:1,days:{}};const payload={plan,state};if(!validPayload(payload))throw new Error('Choose the supplied private/my-planner.json and a valid planner backup.');const rows=await rest('',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({user_id:session.user.id,revision:1,payload})});persistMeta(rows[0]);start(payload)}catch(e){message(e.message);b.disabled=false}};
}
async function connect(){
 gate('Opening your planner','<p>Connecting to your account…</p>');
 try{const row=await getRemote();if(!row){setup();return}if(!validPayload(row.payload))throw new Error('Cloud data cannot be opened.');const cached=read('plan');if(meta&&meta.owner===session.user.id&&cached&&localStorage.getItem(storeKey)){start({plan:cached,state:JSON.parse(localStorage.getItem(storeKey))});return}persistMeta(row);start(row.payload)}
 catch(e){if(e.status===401||e.status===403||e.status===400){localStorage.removeItem(prefix+'session');session=null;login();message('Please sign in again.')}else if(meta&&meta.owner===session?.user?.id&&read('plan')&&localStorage.getItem(storeKey)){start({plan:read('plan'),state:JSON.parse(localStorage.getItem(storeKey))});return}else{gate('Could not connect','<p>Check your internet and project configuration, then reload.</p><button id="retry">Retry</button>');message(e.message);document.getElementById('retry').onclick=()=>connect()}}
}
Cloud.boot=()=>{if(!validConf()){gate('Setup required','<p>Set your Supabase project URL and publishable key in cloud-config.js. Then reload.</p>');return}if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(console.warn);if(session)connect();else login()};
})();
