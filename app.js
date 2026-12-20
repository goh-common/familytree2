const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const W=150,H=60,G=24,S=36,V=120,MAG=2.5,TOP=46;
const COL={R:'#e5dcc3',A:'#cfe3ff',B:'#ffe0b8',C:'#c9f1d3',D:'#fbd0e6',E:'#e0d6ff',F:'#fff3a8',G:'#bdf0e8',H:'#ffd0d0'};
let D,P,me,own,cof,kids,pos,units,sel=null,hover=null,focus=[],R=80,drag=null,dpr=devicePixelRatio||1,cw,ch;
let v={x:0,y:0,k:.2},mouse={x:-999,y:-999};
const cv=$('#c'),ctx=cv.getContext('2d'),dlg=$('#dlg'),tip=$('#tip'),panel=$('#panel');
const show=h=>{dlg.innerHTML=h;if(!dlg.open)dlg.showModal()};
const closeBtn='<button type=button class=g onclick="this.closest(\'dialog\').close()">Cancel</button>';
const sb=supabase.createClient(CFG.url,CFG.key);
const photoUrl=p=>p?`${CFG.url}/storage/v1/object/public/photos/${p}`:'';
const rpc=async(n,a)=>{const r=await sb.rpc(n,a||{});return r.error?{error:r.error.message}:{data:r.data}};
let prof=null;
const canEdit=p=>me&&(me.role==='admin'||(me.branch&&p.branch===me.branch));

async function load(keep){
 const{data:{session}}=await sb.auth.getSession();me=null;prof=null;
 if(session){prof=(await rpc('my_profile')).data;if(prof&&prof.status==='active')me=prof}
 const r=await rpc(me?'tree_full':'tree_public');
 if(r.error){document.body.insertAdjacentHTML('beforeend','<p style="padding:70px">'+esc(r.error)+'</p>');return}
 D=r.data;P=Object.fromEntries(D.people.map(p=>[p.id,p]));
 own={};cof={};kids={};
 D.couples.forEach(c=>{own[c.p1]??=c;cof[c.p1]??=c;if(c.p2)cof[c.p2]??=c});
 D.people.forEach(p=>p.parent_union_id&&(kids[p.parent_union_id]??=[]).push(p.id));
 const root=D.couples.find(c=>!P[c.p1].parent_union_id);
 units=[];pos={};place(mk(root.p1),0,0);
 ui();size();if(!keep)fit();if(sel&&P[sel])select(sel);
}
function mk(pid){const c=own[pid],ks=c?(kids[c.id]||[]).map(mk):[];
 const kw=ks.reduce((a,u)=>a+u.w,0)+S*Math.max(0,ks.length-1);
 const u={pid,c,ks,kw,w:Math.max(c&&c.p2?2*W+G:W,kw)};units.push(u);return u}
function place(u,left,y){const cx=left+u.w/2,two=u.c&&u.c.p2;
 pos[u.pid]={x:two?cx-G/2-W:cx-W/2,y};if(two)pos[u.c.p2]={x:cx+G/2,y};
 u.cx=cx;u.y=y;let x=left+(u.w-u.kw)/2;u.ks.forEach(k=>{place(k,x,y+H+V);x+=k.w+S})}
function bounds(f){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const id in pos)if(!f||f(P[id])){const q=pos[id];a=Math.min(a,q.x);b=Math.min(b,q.y);c=Math.max(c,q.x+W);d=Math.max(d,q.y+H)}return[a,b,c,d]}
function fit(f,maxk=1){const[a,b,c,d]=bounds(f);const k=Math.min(maxk,cw/(c-a+120),ch/(d-b+120));v={k,x:(cw-(c-a)*k)/2-a*k,y:(ch-(d-b)*k)/2-b*k}}

function lines(p){if(p._l)return p._l;ctx.font='12px system-ui';let L=[],cur='';
 for(const w of p.name.split(' ')){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>W-14&&cur){L.push(cur);cur=w}else cur=t}
 L.push(cur);return p._l=L.slice(0,3)}
function scene(vx,vy,k){
 ctx.save();ctx.translate(vx,vy);ctx.scale(k,k);
 ctx.strokeStyle='#6b7f72';ctx.lineWidth=2;ctx.beginPath();
 units.forEach(u=>{if(!u.c)return;const y=u.y,two=u.c.p2;
  if(two){const a=pos[u.c.p1],b=pos[u.c.p2];ctx.moveTo(a.x+W,y+H/2);ctx.lineTo(b.x,y+H/2)}
  if(!u.ks.length)return;const y0=two?y+H/2:y+H,ym=y+H+V/2,xs=u.ks.map(c=>pos[c.pid].x+W/2);
  ctx.moveTo(u.cx,y0);ctx.lineTo(u.cx,ym);ctx.moveTo(Math.min(...xs,u.cx),ym);ctx.lineTo(Math.max(...xs,u.cx),ym);
  xs.forEach(x=>{ctx.moveTo(x,ym);ctx.lineTo(x,y+H+V)})});
 ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(const p of D.people){const q=pos[p.id];if(!q)continue;
  const sx=q.x*k+vx,sy=q.y*k+vy;if(sx>cw||sy>ch||sx+W*k<0||sy+H*k<0)continue;
  ctx.beginPath();ctx.roundRect(q.x,q.y,W,H,8);ctx.fillStyle=p.is_placeholder?'#fff':COL[p.branch]||'#eee';ctx.fill();
  ctx.setLineDash(p.is_placeholder?[6,4]:[]);ctx.strokeStyle='#6b7f72';ctx.lineWidth=1.5;
  if(focus.includes(p.id)||p.id===sel){ctx.strokeStyle=p.id===sel?'#1f3d2b':'#e8a33d';ctx.lineWidth=4}
  ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#1f2a24';
  if(p.is_placeholder){ctx.font='30px system-ui';ctx.fillStyle='#999';ctx.fillText('+',q.x+W/2,q.y+H/2)}
  else{ctx.font='12px system-ui';const L=lines(p);L.forEach((t,i)=>ctx.fillText(t,q.x+W/2,q.y+H/2+(i-(L.length-1)/2)*15))}}
 ctx.restore()}
function frame(){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);if(!D)return requestAnimationFrame(frame);
 scene(v.x,v.y,v.k);
 if(mouse.x>=0&&$('#lens').checked){
  if(true){ctx.save();ctx.beginPath();ctx.arc(mouse.x,mouse.y,R,0,7);ctx.clip();ctx.fillStyle='#f7faf4';ctx.fillRect(mouse.x-R,mouse.y-R,2*R,2*R);
   scene(mouse.x-(mouse.x-v.x)*MAG,mouse.y-(mouse.y-v.y)*MAG,v.k*MAG);ctx.restore()}
  ctx.beginPath();ctx.arc(mouse.x,mouse.y,R,0,7);ctx.strokeStyle='#e8a33d';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.arc(mouse.x,mouse.y,3,0,7);ctx.fillStyle='#e8a33d';ctx.fill()}
 requestAnimationFrame(frame)}
function probe(){focus=[];hover=null;if(!D||mouse.x<0)return;
 const on=$('#lens').checked,k=v.k*(on?MAG:1),wx=(mouse.x-v.x)/v.k,wy=(mouse.y-v.y)/v.k,r=on?R/k:0;let bd=1e9;
 for(const id in pos){const q=pos[id],d=Math.hypot(Math.max(q.x-wx,0,wx-q.x-W),Math.max(q.y-wy,0,wy-q.y-H));
  if(d<=r)focus.push(+id);if(d===0)hover=+id}
 if(me&&hover&&!P[hover].is_placeholder){tip.innerHTML=card(P[hover]);tip.hidden=false;
  tip.style.left=Math.min(innerWidth-270,mouse.x+(on?R:0)+14)+'px';tip.style.top=Math.min(innerHeight-tip.offsetHeight-8,mouse.y+TOP)+'px'}else tip.hidden=true}

function card(p){
 const life=p.birth_year||p.death_year?`${p.birth_year||'?'}${p.death_year?' – '+p.death_year:''}`:'';
 const row=(l,t,h)=>t?`<div class=row><span>${l}</span> ${h||esc(t)}</div>`:'';
 const lk=(p.links||[]).map(l=>`<a href="${esc(l.url)}" target=_blank rel="noopener noreferrer">${esc(l.label)}</a>`).join(' · ');
 return `<div style="display:flex;gap:10px">${p.photo?`<img class=ph src="${esc(photoUrl(p.photo))}">`:'<div class=ph>+</div>'}<div><h3>${esc(p.name)}</h3>${row('aka',p.alt_name)}${row('Year',life)}</div></div>`+
  row('Origin',p.birth_place)+row('Now in',p.current_location)+row('Email',p.email,p.email&&`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`)+row('Phone',p.phone)+(lk?`<div class=row><span>Links</span> ${lk}</div>`:'')}
async function delPerson(p){if(!confirm('Delete '+p.name+'?'+(me.role==='admin'?'':' The request will be sent to an admin for approval.')))return;
 const r=await rpc('delete_person',{p_pid:p.id});if(r.error){alert(r.error);return}
 if(r.data&&r.data.queued)alert('Deletion request sent to the admins for approval.');else{sel=null;panel.hidden=true}load(true)}
function select(id){sel=id;const p=P[id];let h=`<button class=g style="float:right" id=x>✕</button>`;
 if(!me)h+=`<h3>${esc(p.name)}</h3><p>Log in to see more details.</p>`;
 else{h+=card(p);const c=cof[id];if(c&&c.year_married)h+=`<div class=row><span>Married</span> ${c.year_married}</div>`;
  if(canEdit(p))h+=`<p><button id=ed>${p.is_placeholder?'Fill in details':'Edit'}</button> <button class=g id=ac>+ Child</button> ${c?'':'<button class=g id=as>+ Spouse</button>'} ${p.branch==='R'?'':'<button class=r id=dl>Delete</button>'}</p>
   <small>${me.role==='admin'?'Changes apply immediately.':'Changes are sent to an admin for approval.'}</small>`}
 panel.innerHTML=h;panel.hidden=false;$('#x').onclick=()=>{sel=null;panel.hidden=true};
 if($('#ed'))$('#ed').onclick=()=>editDlg(p);if($('#ac'))$('#ac').onclick=()=>editDlg(p,'add','child');if($('#as'))$('#as').onclick=()=>editDlg(p,'add','spouse');if($('#dl'))$('#dl').onclick=()=>delPerson(p)}

function ui(){
 $('#who').textContent=me?(me.display_name||me.email)+(me.role==='admin'?' (admin)':me.branch?' · Branch '+me.branch:''):(prof?(prof.status==='pending'?'Awaiting admin approval':'Registration rejected'):'');
 $('#authBtn').textContent=(me||prof)?'Log out':'Log in / Register';$('#adminBtn').hidden=!(me&&me.role==='admin');
 const br=[...new Set(D.people.map(p=>p.branch))].filter(b=>b&&b!=='R').sort();
 $('#jump').innerHTML=br.map(b=>`<button data-b=${b}>${b}</button>`).join('');
 if(me&&me.role==='admin')rpc('admin_data').then(r=>{const d=r.data||{};$('#badge').textContent=((d.changes||[]).length+(d.users||[]).filter(u=>u.status==='pending').length)||''})}
$('#jump').onclick=e=>{const b=e.target.dataset.b;if(b)fit(p=>p.branch===b,1.2)};
$('#fit').onclick=()=>fit();
$('#authBtn').onclick=async()=>{if(me||prof){await sb.auth.signOut();sel=null;panel.hidden=true;tip.hidden=true;load(true)}else authDlg()};
$('#adminBtn').onclick=adminDlg;

function authDlg(mode='login'){
 const reg=mode==='register',opts=D.people.filter(p=>!p.is_placeholder).map(p=>`<option value="${esc(p.name)} [${p.branch}] #${p.id}">`).join('');
 show(`<h3>${reg?'Register':'Log in'}</h3><div class=tabs><button class=g data-m=login>Log in</button><button class=g data-m=register>Register</button></div><form id=f>
 ${reg?`<label>Your name<input name=display_name required></label><label>Which person in the tree are you?<input name=who list=pl required placeholder="Start typing, then pick from the list" autocomplete=off></label><datalist id=pl>${opts}</datalist>`:''}
 <label>Email<input type=email name=email required></label><label>Password${reg?' (8+ characters)':''}<input type=password name=password required minlength=${reg?8:1}></label>
 <p class=err id=e></p><button>${reg?'Register':'Log in'}</button> ${closeBtn}</form>`);
 dlg.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>authDlg(b.dataset.m));
 $('#f').onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target)),E=$('#e');E.textContent='';const em=d.email.trim().toLowerCase();
  if(reg){const m=/#(\d+)$/.exec(d.who||'');if(!m){E.textContent='Please pick your name from the suggestions';return}
   const ok=await rpc('person_available',{p_pid:+m[1]});if(!ok.data){E.textContent='That person is not available (they may already have an account)';return}
   const r=await sb.auth.signUp({email:em,password:d.password,options:{data:{person_id:+m[1],display_name:d.display_name}}});
   if(r.error){E.textContent=r.error.message;return}
   await sb.auth.signOut();show('<p>Registered. If you receive a confirmation email, click it. An admin must then approve your account before you can log in.</p><button onclick="this.closest(\'dialog\').close()">OK</button>');return}
  const r=await sb.auth.signInWithPassword({email:em,password:d.password});
  if(r.error){E.textContent=r.error.message;return}
  const pr=(await rpc('my_profile')).data;
  if(!pr||pr.status!=='active'){await sb.auth.signOut();E.textContent=pr&&pr.status==='rejected'?'Your registration was rejected':'Your registration is awaiting admin approval';return}
  dlg.close();load(true)}}

function shrink(file){return new Promise(res=>{const im=new Image();im.onload=()=>{const s=Math.min(1,800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(res,'image/jpeg',.85)};im.onerror=()=>res(null);im.src=URL.createObjectURL(file)})}
function editDlg(p,kind='edit',rel){
 const ed=kind==='edit',x=ed?p:{},adm=me.role==='admin';
 const f=(n,l,t='text')=>`<label>${l}<input name=${n} type=${t} value="${esc(n==='name'&&x.is_placeholder?'':x[n])}"></label>`;
 show(`<h3>${ed?'Edit '+esc(p.name):'Add '+(rel==='spouse'?'spouse / partner':'child')+' of '+esc(p.name)}</h3><form id=f>
 ${f('name','Full name')}${f('alt_name','Also known as')}${f('birth_year','Year born','number')}${f('death_year','Year died','number')}${f('birth_place','Place of origin / birth')}${f('current_location','Current location')}${f('email','Email','email')}${f('phone','Telephone','tel')}
 <label>Photo (JPG/PNG/WEBP, max 2MB)<input type=file name=photo accept="image/jpeg,image/png,image/webp"></label>
 <label>Social media links - one per line: Label | URL<textarea name=links rows=3>${esc((x.links||[]).map(l=>l.label+' | '+l.url).join('\n'))}</textarea></label>
 <p class=err id=e></p><button>${adm?'Save':'Submit for approval'}</button> ${closeBtn}</form>`);
 $('#f').onsubmit=async ev=>{ev.preventDefault();const fd=new FormData(ev.target),E=$('#e');E.textContent='';
  const fields={};['name','alt_name','birth_year','death_year','birth_place','current_location','email','phone'].forEach(k=>fields[k]=fd.get(k));
  const links=String(fd.get('links')||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const i=l.indexOf('|');return i<0?{label:'Link',url:l}:{label:l.slice(0,i).trim(),url:l.slice(i+1).trim()}});
  let photo=null;const fl=fd.get('photo');
  if(fl&&fl.size){const b=await shrink(fl);if(!b){E.textContent='Could not read that image';return}
   const n=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('')+'.jpg';
   const up=await sb.storage.from('photos').upload(n,b,{contentType:'image/jpeg'});if(up.error){E.textContent='Photo upload failed: '+up.error.message;return}photo=n}
  const r=await rpc('save_person',{p_pid:p.id,p_kind:kind,p_relation:rel||null,p_fields:fields,p_links:links,p_photo:photo});
  if(r.error){E.textContent=r.error;return}
  dlg.close();if(r.data&&r.data.queued)alert('Thanks! Your change was sent to the admins for approval.');load(true)}}

const LBL={name:'Name',alt_name:'Also known as',birth_year:'Born',death_year:'Died',birth_place:'Origin',current_location:'Now in',email:'Email',phone:'Phone'};
async function adminDlg(){
 const rr=await rpc('admin_data');if(rr.error){alert(rr.error);return}const r=rr.data;
 const pend=r.users.filter(u=>u.status==='pending');
 const diff=c=>{const old=P[c.person_id]||{},pl=c.payload;if(pl.delete)return '<div class=err><b>Delete this person</b></div>';let h=c.kind==='add'?`<div>Add <b>${pl.relation}</b> of ${esc(old.name)}</div>`:'';
  for(const[k,n]of Object.entries(pl.fields||{}))if(c.kind==='add'?n!=null:(old[k]??null)!==n)h+=`<div>${LBL[k]}: ${c.kind==='add'?'':`<span class=old>${esc(old[k])}</span> → `}<span class=new>${esc(n)}</span></div>`;
  if(pl.photo)h+=`<img class=ph src="${esc(photoUrl(pl.photo))}">`;
  if(JSON.stringify(pl.links||[])!==JSON.stringify((old.links||[]).map(l=>({label:l.label,url:l.url}))))h+=`<div>Links: <span class=new>${esc((pl.links||[]).map(l=>l.label+' '+l.url).join(', ')||'(none)')}</span></div>`;return h};
 show(`<h3>Admin</h3><h4>Registrations awaiting approval (${pend.length})</h4>${pend.map(u=>`<div class=card>${esc(u.display_name)} &lt;${esc(u.email)}&gt; claims <b>${esc(u.pname)}</b><br><button data-u=${u.id} data-d=approve>Approve</button> <button class=r data-u=${u.id} data-d=reject>Reject</button></div>`).join('')||'<p>None</p>'}
 <h4>Change requests (${r.changes.length})</h4>${r.changes.map(c=>`<div class=card><small>${esc(c.display_name)} · ${esc(c.created_at)}</small> <b>${esc((P[c.person_id]||{}).name)}</b>${diff(c)}<br><button data-c=${c.id} data-d=approve>Approve</button> <button class=r data-c=${c.id} data-d=reject>Reject</button></div>`).join('')||'<p>None</p>'}
 <h4>Users</h4>${r.users.filter(u=>u.status==='active').map(u=>`<div class=row>${esc(u.display_name||u.email)} · ${esc(u.pname||'-')} · ${u.role} ${u.id==me.id?'':`<button class=g data-u=${u.id} data-d=${u.role==='admin'?'member':'admin'}>${u.role==='admin'?'Remove admin':'Make admin'}</button>`}</div>`).join('')}
 <p><button class=g onclick="this.closest('dialog').close()">Close</button></p>`);
 dlg.onclick=async e=>{const b=e.target.closest('button[data-d]');if(!b)return;
  const res=b.dataset.c?await rpc('decide_change',{p_id:+b.dataset.c,p_decision:b.dataset.d,p_note:null}):await rpc('decide_user',{p_id:b.dataset.u,p_decision:b.dataset.d});
  if(res.error)alert(res.error);await load(true);adminDlg()}}

function size(){cw=innerWidth;ch=innerHeight-TOP;cv.width=cw*dpr;cv.height=ch*dpr;cv.style.width=cw+'px';cv.style.height=ch+'px'}
addEventListener('resize',size);
cv.addEventListener('wheel',e=>{e.preventDefault();const nk=Math.min(3,Math.max(.04,v.k*Math.exp(-e.deltaY*.0015))),r=nk/v.k,mx=e.clientX,my=e.clientY-TOP;
 v.x=mx-(mx-v.x)*r;v.y=my-(my-v.y)*r;v.k=nk;mouse={x:mx,y:my};probe()},{passive:false});
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,vx:v.x,vy:v.y,m:false}});
cv.addEventListener('pointermove',e=>{mouse={x:e.clientX,y:e.clientY-TOP};
 if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.m||Math.hypot(dx,dy)>4){drag.m=true;v.x=drag.vx+dx;v.y=drag.vy+dy}}probe()});
function zoomAt(mx,my,f){const k0=v.k,k1=Math.min(3,Math.max(.04,k0*f)),a={...v},t0=performance.now();
 (function st(t){const s=Math.min(1,(t-t0)/250),e=1-(1-s)**3,k=k0+(k1-k0)*e,r=k/k0;v={k,x:mx-(mx-a.x)*r,y:my-(my-a.y)*r};probe();if(s<1)requestAnimationFrame(st)})(t0)}
cv.addEventListener('pointerup',e=>{if(drag&&!drag.m){if(hover)select(hover);if($('#lens').checked)zoomAt(mouse.x,mouse.y,e.shiftKey?1/MAG:MAG)}drag=null});
$('#lens').onchange=()=>{cv.style.cursor=$('#lens').checked?'none':'default';probe()};
cv.addEventListener('pointerleave',()=>{mouse={x:-999,y:-999};probe()});
$('#ring').oninput=e=>R=+e.target.value;
addEventListener('keydown',e=>{if(dlg.open)return;if(e.key==='['||e.key===']'){R=Math.min(200,Math.max(30,R+(e.key==='['?-10:10)));$('#ring').value=R}});
size();load();frame();
