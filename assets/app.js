'use strict';
const STATUS=['Baru','Diverifikasi','Menunggu petugas','Dijadwalkan','Pendampingan','Dalam proses Dukcapil','Selesai','Terkendala'];
const PRIORITY=['Normal','Tinggi','Mendesak'];
const REGIONS=['Kota Tanjungpinang','Kota Batam','Kabupaten Bintan','Kabupaten Karimun','Kabupaten Natuna','Kabupaten Lingga','Kabupaten Kepulauan Anambas'];
const ROLES={admin_provinsi:'Admin Provinsi',admin_kabkota:'Admin Kabupaten/Kota',petugas:'Petugas Pendamping',desa:'Desa/Kelurahan'};
const PAGES={dashboard:'Dashboard',pelaporan:'Pelaporan Warga',kasus:'Manajemen Kasus',rekap:'Laporan & Rekap',akun:'Kelola Akun',regulasi:'Regulasi & Pedoman',panduan:'Panduan Pengguna',backend:'Pengaturan Backend'};
const DEFAULT_GAS_URL='https://script.google.com/macros/s/AKfycbzXwiGVxCoT5qaQ__DNApuJLBO4T3nutX62YkHc_4NgQ1qxgfj12XPDp1ebnp5rJCRQWw/exec';
const GAS_PATTERN=/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(?:\?.*)?$/;

const $=id=>document.getElementById(id);
const store={
  get(k,f){try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch(e){return f}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Penyimpanan perangkat penuh atau diblokir.')}},
  raw(k){try{return localStorage.getItem(k)}catch(e){return null}},
  setRaw(k,v){try{localStorage.setItem(k,v)}catch(e){}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};

/* ---------- Tanggal ---------- */
function isoDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const today=()=>isoDate(new Date());
const plusDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return isoDate(d)};
// Data v0.3 menyimpan "16 Des 2026" atau "16/12/2026".
function toIso(s){
  s=String(s||'');
  if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
  let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  m=s.match(/^(\d{1,2}) (\w{3})\w* (\d{4})$/);
  const i=m?['jan','feb','mar','apr','mei','jun','jul','agu','sep','okt','nov','des'].indexOf(m[2].toLowerCase()):-1;
  return i>=0?m[3]+'-'+String(i+1).padStart(2,'0')+'-'+m[1].padStart(2,'0'):'';
}
function fmtDate(s){const iso=toIso(s);return iso?new Date(iso+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):(s||'—')}

/* ---------- Data ---------- */
function normalize(c){return Object.assign({priority:'Normal',dueDate:'',visitDate:'',companion:'Belum ditugaskan',companionUser:'',reporter:'',notes:'',rev:''},c,{date:toIso(c.date)||today(),history:Array.isArray(c.history)?c.history:[]})}

// Bersihkan sisa data mode demo.
['pm_cases','pm_activity','pm_backend_mode'].forEach(k=>store.del(k));
let session=store.get('pm_session',null);
let outbox=store.get('pm_outbox',[]);
let officers=[],users=[],cases=[],syncing=false;
function loadCases(){
  const c=session?store.get('pm_remote',{}):{},mine=session&&c.user===session.user.username;
  cases=mine?c.cases.map(normalize):[];officers=mine?c.officers||[]:[];
}
function persist(){if(session)store.set('pm_remote',{user:session.user.username,cases,officers})}
const role=()=>session?session.user.role:'';
const isAdmin=()=>role()==='admin_provinsi'||role()==='admin_kabkota';
const canCreate=()=>isAdmin()||role()==='desa';
const canUpdate=()=>isAdmin()||role()==='petugas';
const isDone=c=>c.status==='Selesai';
const isLate=c=>!isDone(c)&&c.dueDate&&c.dueDate<today();

/* ---------- Backend ---------- */
function gasUrl(){return(store.raw('pm_gas_url')||DEFAULT_GAS_URL).trim()}
// POST text/plain agar tidak memicu preflight CORS; jawaban JSON dapat dibaca langsung.
async function api(action,data){
  if(!GAS_PATTERN.test(gasUrl()))throw new Error('URL harus berupa Web App Apps Script yang berakhiran /exec.');
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),30000);
  let out,res;
  try{
    res=await fetch(gasUrl(),{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(Object.assign({action,token:session&&session.token},data)),signal:ctl.signal});
    out=await res.json();
  }catch(e){
    const why=e.name==='AbortError'?'tidak ada jawaban dalam 30 detik':!navigator.onLine?'perangkat sedang offline':res?'jawaban bukan data aplikasi, HTTP '+res.status:'permintaan diblokir atau gagal terkirim';
    const err=new Error('Backend tidak dapat dihubungi ('+why+').');err.code='NETWORK';throw err;
  }
  finally{clearTimeout(timer)}
  if(!out||out.ok!==true){const err=new Error(out&&out.error||'Respons backend tidak valid.');err.code=out&&out.code||'ERROR';throw err}
  return out;
}
function handleError(e){
  if(e.code==='AUTH'&&session){session=null;store.del('pm_session');store.del('pm_remote');loadCases();render();openLogin()}
  toast(e.message);
}

/* ---------- Antrean offline & sinkronisasi ---------- */
const myQueue=()=>session?outbox.filter(o=>o.user===session.user.username):[];
function saveOutbox(){store.set('pm_outbox',outbox)}
function enqueue(op){outbox.push(Object.assign({user:session.user.username,opId:Date.now().toString(36)+Math.random().toString(36).slice(2,8)},op));saveOutbox();renderNet();syncNow(true)}
async function syncNow(quiet){
  if(!session){if(!quiet)openLogin();return}
  if(session.user.mustChange)return openAccount();
  if(syncing)return;
  syncing=true;
  try{
    let out;
    do{
    let op;
    while((op=myQueue()[0])){
      try{
        const out=await api(op.action,op.action==='createCase'?{case:op.case}:{id:op.id,baseRev:op.baseRev,changes:op.changes,note:op.note,opId:op.opId});
        // Perubahan berikutnya pada kasus yang sama memakai revisi terbaru.
        outbox.forEach(o=>{if(o!==op&&o.action==='updateCase'&&o.id===out.case.id&&o.user===op.user)o.baseRev=out.case.rev});
      }catch(e){
        if(e.code==='NETWORK'||e.code==='AUTH')throw e;
        // Disimpan agar isian petugas tidak hilang diam-diam.
        store.set('pm_rejected',[...store.get('pm_rejected',[]),{user:op.user,id:op.id||op.case.id,note:op.note||'',changes:op.changes||op.case,error:e.message}].slice(-20));
        toast('Perubahan '+(op.id||op.case.id)+' ditolak: '+e.message);
      }
      outbox.splice(outbox.indexOf(op),1);saveOutbox();
    }
    out=await api('listCases');
    }while(myQueue().length);
    cases=out.cases.map(normalize);officers=out.officers||[];persist();render();
    if(!quiet)toast('Data sudah sinkron.');
  }catch(e){
    if(e.code==='NETWORK'){if(!quiet||myQueue().length)toast(myQueue().length?'Belum terkirim. Perubahan tersimpan di perangkat.':e.message)}
    else handleError(e);
  }finally{syncing=false;renderNet()}
}
function renderNet(){
  const n=myQueue().length,el=$('netState');
  el.hidden=navigator.onLine&&!n;
  el.textContent=(navigator.onLine?'':'Offline')+(n?(navigator.onLine?'':' · ')+n+' antre':'');
  $('outboxInfo').textContent=n?n+' perubahan menunggu dikirim.':'Tidak ada antrean.';
  const bad=session?store.get('pm_rejected',[]).filter(r=>r.user===session.user.username):[];
  if(bad.length)$('outboxInfo').insertAdjacentHTML('beforeend','<br><b>Ditolak backend:</b><br>'+bad.map(r=>esc(r.id+' — '+r.error+(r.note?' (catatan: '+r.note+')':''))).join('<br>'));
}

/* ---------- Tampilan ---------- */
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function cls(s){return s==='Selesai'?'green':s==='Terkendala'?'red':s==='Pendampingan'||s==='Dalam proses Dukcapil'?'blue':s==='Menunggu petugas'||s==='Dijadwalkan'?'amber':''}
const tag=s=>'<span class="tag '+cls(s)+'">'+esc(s)+'</span>';
const priTag=c=>c.priority&&c.priority!=='Normal'?'<span class="tag pri '+(c.priority==='Mendesak'?'red':'amber')+'">'+esc(c.priority)+'</span>':'';
const due=c=>c.dueDate?'<span class="'+(isLate(c)?'late':'')+'">'+fmtDate(c.dueDate)+(isLate(c)?' (lewat)':'')+'</span>':'—';
const empty=t=>'<div class="empty">'+t+'</div>';
let toastTimer;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3500)}
function showPage(p){
  if(p==='akun'&&role()!=='admin_provinsi')p='dashboard';
  document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));
  document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===p));
  $('crumb').textContent=PAGES[p];$('sidebar').classList.remove('open');
  render();
  if(p==='backend')renderBackendSettings();
  if(p==='akun'){loadUsers();loadAudit()}
  window.scrollTo({top:0});
}
function filtered(searchId,filterId){
  const q=$(searchId).value.toLowerCase(),f=$(filterId).value;
  return cases.filter(c=>(f==='all'||c.status===f)&&[c.id,c.name,c.category,c.region,c.need,c.companion,c.reporter].join(' ').toLowerCase().includes(q));
}
const rank=c=>[isLate(c)?0:1,2-PRIORITY.indexOf(c.priority),c.dueDate||'9999'].join('|');
function count(list,key){const m=new Map();list.forEach(c=>m.set(c[key],(m.get(c[key])||0)+1));return m}
function bars(labels,list,key){
  const all=count(list,key),done=count(list.filter(isDone),key),max=Math.max(1,...all.values());
  if(!list.length)return empty('Belum ada data.');
  return labels.filter(l=>all.get(l)).map(l=>{const n=all.get(l),d=key==='status'?0:done.get(l)||0;
    return'<div class="bar"><span>'+esc(l)+'</span><div class="track" title="'+esc(l)+': '+n+' kasus'+(key==='status'?'':', '+d+' selesai')+'"><div class="fill" style="width:'+n/max*100+'%"><div class="part" style="width:'+d/n*100+'%"></div></div></div><b>'+n+'</b></div>'}).join('');
}
const cell=(label,html)=>'<td data-label="'+label+'">'+html+'</td>';
const openBtn=(c,label)=>'<td><button class="action" data-case="'+esc(c.id)+'">'+label+'</button></td>';

function render(){
  const done=cases.filter(isDone).length,open=cases.filter(c=>!isDone(c));
  $('total').textContent=cases.length;$('active').textContent=open.length;$('done').textContent=done;
  $('issues').textContent=open.filter(c=>c.status==='Terkendala'||isLate(c)).length;

  const top=[...open].sort((a,b)=>rank(a).localeCompare(rank(b))).slice(0,5);
  $('priority').innerHTML=top.length?top.map(c=>'<div class="caseitem"><div><b>'+esc(c.id)+' · '+esc(c.name)+priTag(c)+'</b><small>'+esc(c.need)+' · '+esc(c.region)+(c.dueDate?' · tenggat '+due(c):'')+'</small></div>'+tag(c.status)+'</div>').join(''):empty(!session?'Masuk untuk melihat kasus.':'Tidak ada kasus aktif.');
  $('chartStatus').innerHTML=bars(STATUS,cases,'status');
  $('chartRegion').innerHTML=bars(REGIONS,cases,'region');
  $('chartCategory').innerHTML=bars([...count(cases,'category').keys()],cases,'category');
  const visits=open.filter(c=>c.visitDate>=today()).sort((a,b)=>a.visitDate.localeCompare(b.visitDate)).slice(0,6);
  $('visits').innerHTML=visits.length?visits.map(c=>'<div class="caseitem"><div><b>'+fmtDate(c.visitDate)+' · '+esc(c.region)+'</b><small>'+esc(c.id)+' · '+esc(c.need)+' · '+esc(c.companion)+'</small></div><button class="action" data-case="'+esc(c.id)+'">Buka</button></div>').join(''):empty('Belum ada jadwal.');
  $('quickregs').innerHTML=['pmd96','pmd109','uu27'].map(id=>{const r=regs.find(x=>x.id===id);return'<div class="caseitem"><div><b>'+esc(r.no)+'</b><small>'+esc(r.title)+'</small></div><span class="tag '+(id==='pmd109'?'amber':'green')+'">'+(id==='pmd109'?'2026':'Rujukan')+'</span></div>'}).join('');

  const rp=filtered('reportSearch','reportFilter');
  $('reports').innerHTML=rp.length?rp.map(c=>'<tr><td><b>'+esc(c.id)+'</b><small>'+esc(c.name)+' · '+esc(c.reporter)+'</small></td>'+cell('Kategori',esc(c.category))+cell('Wilayah',esc(c.region))+cell('Kebutuhan',esc(c.need))+cell('Status',tag(c.status))+openBtn(c,'Detail')+'</tr>').join(''):'<tr><td colspan="6" class="empty">Tidak ada laporan yang cocok.</td></tr>';
  const pf=$('priorityFilter').value,cs=filtered('caseSearch','caseFilter').filter(c=>pf==='all'||c.priority===pf).sort((a,b)=>(isDone(a)-isDone(b))||rank(a).localeCompare(rank(b)));
  $('cases').innerHTML=cs.length?cs.map(c=>'<tr><td><b>'+esc(c.id)+'</b>'+priTag(c)+'<small>'+esc(c.name)+'</small></td>'+cell('Kebutuhan',esc(c.need))+cell('Pendamping',esc(c.companion))+cell('Wilayah',esc(c.region))+cell('Tenggat',due(c))+cell('Status',tag(c.status))+openBtn(c,canUpdate()?'Kelola':'Detail')+'</tr>').join(''):'<tr><td colspan="7" class="empty">Tidak ada kasus yang cocok.</td></tr>';

  const q=$('regSearch').value.toLowerCase(),f=$('regFilter').value,rr=regs.filter(r=>(f==='all'||r.cat===f)&&[r.no,r.title,r.summary,r.status].join(' ').toLowerCase().includes(q));
  $('regGrid').innerHTML=rr.map(r=>'<article class="regcard"><div><span class="tag '+(r.cat==='privasi'?'blue':r.id==='pmd109'?'amber':'green')+'">'+esc(r.cat)+'</span></div><h3>'+esc(r.no)+'<br>'+esc(r.title)+'</h3><p>'+esc(r.summary)+'</p><div class="regfoot"><small>'+esc(r.date)+' · '+esc(r.status)+'</small><button class="action" data-reg="'+esc(r.id)+'">Detail ↗</button></div></article>').join('')||empty('Regulasi tidak ditemukan.');

  renderReport();
  $('userBtn').textContent=session?session.user.name:'Masuk';
  $('navAkun').hidden=role()!=='admin_provinsi';
  document.querySelectorAll('[onclick="openReport()"]').forEach(b=>b.hidden=!!session&&!canCreate());
  renderNet();
}

function renderReport(){
  const from=$('repFrom').value,to=$('repTo').value,region=$('repRegion').value;
  const list=cases.filter(c=>(!from||c.date>=from)&&(!to||c.date<=to)&&(region==='all'||c.region===region));
  const table=(title,key,labels)=>{
    const rows=labels.map(l=>[l,list.filter(c=>c[key]===l)]).filter(r=>r[1].length);
    return'<h2>'+title+'</h2><table><thead><tr><th>'+title.replace('Rekap per ','')+'</th><th>Jumlah</th><th>Selesai</th><th>Berjalan</th><th>Lewat tenggat</th></tr></thead><tbody>'+rows.map(([l,x])=>'<tr><td>'+esc(l)+'</td><td>'+x.length+'</td><td>'+x.filter(isDone).length+'</td><td>'+x.filter(c=>!isDone(c)).length+'</td><td>'+x.filter(isLate).length+'</td></tr>').join('')+'</tbody></table>';
  };
  const done=list.filter(isDone).length;
  $('reportSheet').innerHTML='<div class="rep"><h2>Rekapitulasi PELUK MANTAN</h2><p>Periode: '+(from?fmtDate(from):'awal')+' s.d. '+(to?fmtDate(to):fmtDate(today()))+' · '+esc(region==='all'?'Semua wilayah':region)+'<br>Dibuat '+fmtDate(today())+(session?' oleh '+esc(session.user.name):'')+'</p>'+
    (list.length?'<p><b>'+list.length+'</b> kasus · <b>'+done+'</b> selesai ('+Math.round(done/list.length*100)+'%) · <b>'+list.filter(c=>!isDone(c)).length+'</b> berjalan · <b>'+list.filter(isLate).length+'</b> lewat tenggat</p>'+
    table('Rekap per wilayah','region',REGIONS)+table('Rekap per kategori','category',[...count(list,'category').keys()])+table('Rekap per kebutuhan','need',[...count(list,'need').keys()])+table('Rekap per status','status',STATUS):empty('Tidak ada kasus pada periode ini.'))+'</div>';
}

/* ---------- Kasus ---------- */
function modal(title,sub,html){$('detailTitle').textContent=title;$('detailSub').textContent=sub;$('detailBody').innerHTML=html;$('detailModal').classList.add('show')}
function closeModal(id){
  $(id).classList.remove('show');
  if(id==='authModal')$('authBody').innerHTML='';
  if(id==='detailModal'){hideNik();$('detailBody').innerHTML=''}
}
const options=(list,current)=>list.map(v=>{const[val,label]=Array.isArray(v)?v:[v,v];return'<option value="'+esc(val)+'"'+(val===current?' selected':'')+'>'+esc(label)+'</option>'}).join('');
const field=(label,control,full)=>'<div class="field'+(full?' full':'')+'"><label>'+label+'</label>'+control+'</div>';

function openReport(){
  if(!session)return openLogin();
  if(!canCreate())return toast('Peran Anda tidak dapat membuat laporan.');
  $('reportForm').reset();
  const fixed=role()!=='admin_provinsi';
  if(fixed)$('fRegion').value=session.user.region;
  $('fRegion').disabled=fixed;
  $('reportModal').classList.add('show');
}
function newId(){return'PM-'+new Date().getFullYear()+'-'+(Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,6)).toUpperCase()}
// Sama dengan pemeriksaan backend, agar laporan offline tidak ditolak belakangan.
const risky=s=>/\b(NIK|NOMOR\s*KK|NO\.?\s*KK|ALAMAT\s*LENGKAP|DIAGNOSIS|REKAM\s*MEDIS)\b/i.test(s)||/\d{8,}/.test(s);
async function submitReport(e){
  e.preventDefault();
  if(!session)return openLogin();
  const v=id=>$(id).value.trim(),nik=v('fNik');
  if([v('fName'),v('fReporter'),v('fNotes')].some(risky))return toast('NIK hanya di kolom NIK. Jangan tulis nomor panjang, alamat rinci, atau info kesehatan di kolom lain.');
  if(nik&&!/^\d{16}$/.test(nik))return toast('NIK harus 16 angka.');
  if(nik&&!navigator.onLine)return toast('Sedang offline. Kosongkan NIK, lalu isi dari menu kasus saat ada sinyal.');
  const item=normalize({id:newId(),name:v('fName'),category:v('fCategory'),region:v('fRegion'),need:v('fNeed'),status:'Baru',reporter:v('fReporter')||session.user.name,date:today(),notes:v('fNotes'),priority:v('fPriority'),dueDate:v('fDue'),history:[{at:new Date().toISOString(),by:'Anda',action:'Laporan dibuat',note:''}]});
  const{history,companion,companionUser,visitDate,rev,status,...data}=item;
  if(nik){
    // NIK tidak pernah disimpan di perangkat, jadi dikirim langsung tanpa antrean.
    const btn=e.submitter;btn.disabled=true;
    try{const out=await api('createCase',{case:{...data,nik}});cases.unshift(normalize(out.case));toast('Laporan tersimpan.')}
    catch(err){return handleError(err)}finally{btn.disabled=false}
  }else{cases.unshift(item);toast('Laporan disimpan. Mengirim…')}
  persist();$('reportForm').reset();closeModal('reportModal');showPage('pelaporan');
  if(!nik)enqueue({action:'createCase',case:data});
}

function openCase(id){
  const c=cases.find(x=>x.id===id);if(!c)return;
  const info=[['Kategori',c.category],['Kebutuhan',c.need],['Pelapor',c.reporter],['Pendamping',c.companion],['Tanggal lapor',fmtDate(c.date)],['Tenggat',c.dueDate?fmtDate(c.dueDate):'—'],['Jadwal kunjungan',c.visitDate?fmtDate(c.visitDate):'—'],['Prioritas',c.priority],['Status',c.status],['Catatan awal',c.notes||'—']];
  let form='';
  if(canUpdate()){
    const list=officers.filter(o=>o.region===c.region).map(o=>[o.username,o.name]);
    if(c.companionUser&&!list.some(o=>o[0]===c.companionUser))list.push([c.companionUser,c.companion]);
    form='<hr><form id="caseForm"><div class="formgrid">'+
      field('Status','<select id="eStatus">'+options(STATUS,c.status)+'</select>')+
      field('Jadwal kunjungan','<input type="date" id="eVisit" value="'+esc(c.visitDate)+'">')+
      (isAdmin()?field('Pendamping','<select id="eOfficer">'+options([['','Belum ditugaskan'],...list],c.companionUser)+'</select>')+
        field('Prioritas','<select id="ePriority">'+options(PRIORITY,c.priority)+'</select>')+
        field('Tenggat','<input type="date" id="eDue" value="'+esc(c.dueDate)+'">'):'')+
      field('Catatan tindak lanjut (tanpa data sensitif)','<textarea id="eNote" maxlength="300"></textarea>',true)+
      '</div><div class="modalactions"><button type="button" class="btn ghost" data-close="detailModal">Batal</button><button class="btn">Simpan</button></div></form>';
  }
  const canReveal=canUpdate()&&c.nikLast4,canSetNik=role()!=='desa'||!c.nikLast4;
  const nikBox='<div class="nikbox"><div><small>NIK</small><b id="nikValue">'+(c.nikLast4?'•••• •••• •••• '+esc(c.nikLast4):'Belum diisi')+'</b></div>'+(canReveal?'<button class="action" id="nikShow">Lihat (PIN)</button>':'')+(canSetNik?'<button class="action" id="nikEdit">'+(c.nikLast4?'Ubah':'Isi NIK')+'</button>':'')+'</div>';
  const hist=c.history.length?'<hr><b>Riwayat tindak lanjut</b><ul class="history">'+[...c.history].reverse().map(h=>'<li>'+esc(h.action)+(h.note?'<br>“'+esc(h.note)+'”':'')+'<small>'+esc(new Date(h.at).toLocaleString('id-ID'))+' · '+esc(h.by)+'</small></li>').join('')+'</ul>':'';
  modal('Kasus '+c.id,c.name+' · '+c.region,nikBox+'<div class="detailgrid">'+info.map(([k,v])=>'<div>'+k+'</div><div>'+esc(v)+'</div>').join('')+'</div>'+form+hist);
  $('caseForm')?.addEventListener('submit',e=>{e.preventDefault();saveCase(c)});
  $('nikShow')?.addEventListener('click',()=>askPin(c));
  $('nikEdit')?.addEventListener('click',()=>askNik(c));
}
function saveCase(c){
  const note=$('eNote').value.trim();
  if(risky(note))return toast('Catatan mengandung data yang tidak boleh disimpan.');
  const next={status:$('eStatus').value,visitDate:$('eVisit').value};
  if(isAdmin()){
    next.priority=$('ePriority').value;next.dueDate=$('eDue').value;
    next.companionUser=$('eOfficer').value;
  }
  const changes=Object.fromEntries(Object.entries(next).filter(([k,v])=>String(c[k]||'')!==v));
  if(!Object.keys(changes).length&&!note){closeModal('detailModal');return}
  const labels={status:'Status',visitDate:'Jadwal kunjungan',priority:'Prioritas',dueDate:'Tenggat',companion:'Pendamping',companionUser:'Pendamping'};
  Object.assign(c,changes);
  if('companionUser'in changes)c.companion=officers.find(o=>o.username===changes.companionUser)?.name||'Belum ditugaskan';
  c.history.push({at:new Date().toISOString(),by:session.user.name,action:Object.keys(changes).map(k=>labels[k]+': '+(k==='companionUser'?c.companion:k.endsWith('Date')?fmtDate(changes[k]):changes[k]||'dikosongkan')).join('; ')||'Catatan tindak lanjut',note});
  persist();closeModal('detailModal');render();
  enqueue({action:'updateCase',id:c.id,baseRev:c.rev,changes,note});toast('Perubahan disimpan. Mengirim…');
}
function openReg(id){
  const r=regs.find(x=>x.id===id);
  modal(r.no,r.title,'<div class="detailgrid"><div>Kategori</div><div>'+esc(r.cat)+'</div><div>Status katalog</div><div>'+esc(r.status)+'</div><div>Tanggal</div><div>'+esc(r.date)+'</div><div>Hubungan</div><div>'+esc(r.relation)+'</div></div><hr><p>'+esc(r.summary)+'</p><div class="notice">Ringkasan bukan pengganti naskah resmi atau pendapat hukum. Periksa perubahan dan status peraturan di sumber resmi.</div><div class="modalactions"><a class="btn" href="'+esc(r.url)+'" target="_blank" rel="noopener">Buka sumber resmi ↗</a><button class="btn ghost" data-close="detailModal">Tutup</button></div>');
}
function exportCSV(){
  // Awalan kutip mencegah isian dijalankan sebagai rumus di Excel.
  const safe=x=>{x=String(x??'');return'"'+(/^[=+\-@]/.test(x)?"'":'')+x.replace(/"/g,'""')+'"'};
  const rows=[['Nomor','Nama','Kategori','Wilayah','Kebutuhan','Status','Prioritas','Pendamping','Pelapor','Tanggal','Tenggat','Kunjungan'],...cases.map(c=>[c.id,c.name,c.category,c.region,c.need,c.status,c.priority,c.companion,c.reporter,c.date,c.dueDate,c.visitDate])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='peluk-mantan-kasus.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

/* ---------- NIK & PIN ---------- */
let nikTimer;
function hideNik(){clearTimeout(nikTimer);const el=$('nikValue');if(el&&el.dataset.mask){el.textContent=el.dataset.mask;delete el.dataset.mask}}
const pinField=(id,label)=>field(label,'<input id="'+id+'" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off">');
function askPin(c){
  if(!navigator.onLine)return toast('NIK hanya bisa dilihat saat online.');
  if(!session.user.hasPin)return makePin(()=>askPin(c));
  authForm('Masukkan PIN','NIK tampil 30 detik. Setiap akses dicatat.',pinField('vPin','PIN 6 angka'),'Tampilkan NIK',async()=>{
    const out=await api('revealNik',{id:c.id,pin:$('vPin').value});
    closeModal('authModal');
    const el=$('nikValue');if(!el)return;
    hideNik();el.dataset.mask=el.textContent;el.textContent=out.nik;nikTimer=setTimeout(hideNik,30000);
  });
}
function makePin(then){
  authForm('Buat PIN','PIN melindungi akses NIK. Masukkan sandi akun untuk konfirmasi.',pass('pPass','Sandi akun','current-password')+pinField('pPin','PIN baru (6 angka)')+pinField('pPin2','Ulangi PIN'),'Simpan PIN',async()=>{
    if($('pPin').value!==$('pPin2').value)throw new Error('PIN tidak sama.');
    const out=await api('setPin',{password:$('pPass').value,pin:$('pPin').value});
    session.user=out.user;store.set('pm_session',session);closeModal('authModal');toast('PIN disimpan.');then?.();
  });
}
function askNik(c){
  if(!navigator.onLine||myQueue().length)return toast('Isi NIK saat online dan antrean sudah terkirim.');
  authForm('Isi NIK','Dienkripsi di server. Masukkan hanya NIK yang sah diproses.',field('NIK (16 angka)','<input id="nNik" inputmode="numeric" pattern="[0-9]{16}" maxlength="16" required autocomplete="off">'),'Simpan NIK',async()=>{
    const out=await api('setNik',{id:c.id,nik:$('nNik').value});
    cases[cases.findIndex(x=>x.id===c.id)]=normalize(out.case);persist();render();closeModal('authModal');openCase(c.id);toast('NIK tersimpan.');
  });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideNik()});
async function loadAudit(){
  try{const out=await api('listAudit');$('audit').innerHTML=out.audit.map(a=>'<tr>'+cell('Waktu',esc(new Date(a.at).toLocaleString('id-ID')))+cell('Akun',esc(a.username))+cell('Tindakan',esc(a.action))+cell('Objek',esc(a.target||'—'))+cell('Hasil',esc(a.result))+'</tr>').join('')||'<tr><td colspan="5" class="empty">Belum ada catatan.</td></tr>'}
  catch(e){handleError(e)}
}

/* ---------- Login & akun ---------- */
function authForm(title,sub,fields,button,onSubmit,extra){
  $('authTitle').textContent=title;$('authSub').textContent=sub;
  $('authBody').innerHTML='<form class="stack">'+fields+'<p class="formerror"></p><button class="btn">'+button+'</button></form>'+(extra||'');
  $('authModal').classList.add('show');
  const form=$('authBody').querySelector('form');
  form.addEventListener('submit',async e=>{
    e.preventDefault();const btn=form.querySelector('button'),err=form.querySelector('.formerror');btn.disabled=true;err.textContent='';
    try{await onSubmit()}catch(x){err.textContent=x.message}finally{btn.disabled=false}
  });
}
const pass=(id,label,auto)=>field(label,'<input id="'+id+'" type="password" required autocomplete="'+auto+'">');
function openLogin(){
  authForm('Masuk','Akun dibuat oleh Admin Provinsi.',field('Nama pengguna','<input id="lUser" required autocomplete="username" autocapitalize="none">')+pass('lPass','Sandi','current-password'),'Masuk',async()=>{
    session=null;
    const out=await api('login',{username:$('lUser').value.trim(),password:$('lPass').value});
    session={token:out.token,user:out.user};store.set('pm_session',session);
    closeModal('authModal');loadCases();render();toast('Selamat datang, '+out.user.name+'.');
    if(out.user.mustChange)openAccount();else await syncNow(true);
  });
}
function openAccount(){
  if(!session)return openLogin();
  const u=session.user;
  authForm(u.mustChange?'Ganti sandi awal':u.name,u.mustChange?'Wajib diganti sebelum memakai aplikasi.':ROLES[u.role]+(u.region?' · '+u.region:''),pass('oldPass','Sandi lama','current-password')+pass('newPass','Sandi baru (minimal 8 karakter)','new-password'),'Ganti sandi',async()=>{
    await api('changePassword',{oldPassword:$('oldPass').value,newPassword:$('newPass').value});
    session=null;store.del('pm_session');loadCases();render();openLogin();toast('Sandi diganti. Silakan masuk kembali.');
  },'<hr><div class="modalactions">'+(u.mustChange||u.role==='desa'?'':'<button class="btn ghost" id="pinBtn">'+(u.hasPin?'Ganti PIN':'Buat PIN')+'</button>')+'<button class="btn ghost" id="logoutBtn">Keluar</button></div>');
  $('logoutBtn').addEventListener('click',logout);
  $('pinBtn')?.addEventListener('click',()=>makePin());
}
async function logout(){
  if(myQueue().length&&!confirm('Masih ada perubahan yang belum terkirim. Tetap keluar? (Akan dikirim saat akun ini masuk lagi.)'))return;
  try{await api('logout')}catch(e){}
  session=null;store.del('pm_session');store.del('pm_remote');users=[];loadCases();closeModal('authModal');showPage('dashboard');toast('Anda sudah keluar.');
}
async function loadUsers(){
  $('users').innerHTML='<tr><td colspan="5" class="empty">Memuat…</td></tr>';
  try{
    users=(await api('listUsers')).users;
    $('users').innerHTML=users.map(u=>'<tr><td><b>'+esc(u.name)+'</b><small>'+esc(u.username)+'</small></td>'+cell('Peran',esc(ROLES[u.role]||u.role))+cell('Wilayah',esc(u.region||'Seluruh provinsi'))+cell('Status',u.active?'<span class="tag green">Aktif</span>':'<span class="tag red">Nonaktif</span>')+'<td><button class="action" data-user="'+esc(u.username)+'">Ubah</button></td></tr>').join('');
  }catch(e){$('users').innerHTML='<tr><td colspan="5" class="empty">'+esc(e.message)+'</td></tr>';handleError(e)}
}
function openUser(username){
  const u=users.find(x=>x.username===username)||{username:'',name:'',role:'petugas',region:'',active:true},isNew=!username;
  modal(isNew?'Akun baru':'Ubah akun',isNew?'Sampaikan sandi awal lewat jalur yang aman.':u.username,'<form id="userForm"><div class="formgrid">'+
    field('Nama pengguna','<input id="uUser" required autocapitalize="none" value="'+esc(u.username)+'"'+(isNew?'':' readonly')+'>')+
    field('Nama / instansi','<input id="uName" required maxlength="80" value="'+esc(u.name)+'">')+
    field('Peran','<select id="uRole">'+options(Object.entries(ROLES),u.role)+'</select>')+
    field('Kabupaten/Kota','<select id="uRegion">'+options([['','—'],...REGIONS.map(r=>[r,r])],u.region)+'</select>')+
    field(isNew?'Sandi awal':'Sandi baru (kosongkan bila tetap)','<input id="uPass" type="password" minlength="8" autocomplete="new-password"'+(isNew?' required':'')+'>')+
    field('Status','<select id="uActive">'+options([['1','Aktif'],['0','Nonaktif']],u.active?'1':'0')+'</select>')+
    '</div><div class="modalactions"><button type="button" class="btn ghost" data-close="detailModal">Batal</button><button class="btn">Simpan</button></div></form>');
  $('userForm').addEventListener('submit',async e=>{
    e.preventDefault();
    try{await api('saveUser',{user:{isNew,username:$('uUser').value,name:$('uName').value,role:$('uRole').value,region:$('uRegion').value,password:$('uPass').value,active:$('uActive').value==='1'}});closeModal('detailModal');toast('Akun disimpan.');loadUsers()}
    catch(x){handleError(x)}
  });
}

/* ---------- Pengaturan backend ---------- */
function setGasStatus(message,kind){
  const el=$('gasStatus'),c={ok:['#b9dfcb','#effaf3','#176044'],error:['#edc4c1','#fff3f2','#9a3434']}[kind]||['#efdcb6','#fff9ed','#76531e'];
  el.textContent=message;[el.style.borderColor,el.style.background,el.style.color]=c;
}
function renderBackendSettings(){
  if(document.activeElement!==$('gasUrl'))$('gasUrl').value=gasUrl();
  setGasStatus('Tekan Tes koneksi untuk memeriksa backend.');
  renderNet();
}
function saveGasUrl(){
  const value=$('gasUrl').value.trim();
  if(!GAS_PATTERN.test(value))return setGasStatus('URL tidak valid. Tempel URL Web App yang berakhiran /exec.','error');
  // Sesi milik backend lama tidak boleh dikirim ke alamat baru.
  if(value!==gasUrl()){session=null;officers=[];['pm_session','pm_remote'].forEach(k=>store.del(k))}
  store.setRaw('pm_gas_url',value);loadCases();render();setGasStatus('URL disimpan. Tekan Tes koneksi.','ok');
}
async function checkBackend(){
  let data;
  try{data=await api('ping',{token:undefined})}
  catch(e){if(/tidak dikenal/.test(e.message))e.message='Backend masih versi lama. Salin Code.gs terbaru lalu Deploy → New version.';throw e}
  if(!(parseFloat(data.version)>=1))throw new Error('Backend masih v'+data.version+'. Salin Code.gs terbaru lalu Deploy → New version.');
  if(!data.databaseReady)throw new Error('Database belum siap. Jalankan setupDatabase() pada Apps Script.');
  return data;
}
async function testGasConnection(){
  setGasStatus('Menghubungkan…');
  try{const d=await checkBackend();setGasStatus('Terhubung — '+d.app+' v'+d.version+'. Database siap.','ok')}
  catch(e){setGasStatus(e.code==='NETWORK'?e.message+' '+await diagnose():e.message,'error')}
}
// Membandingkan GET dan POST ke alamat yang sama untuk melokalkan gangguan.
async function diagnose(){
  let get='gagal';
  try{const r=await fetch(gasUrl(),{cache:'no-store',signal:AbortSignal.timeout(30000)});const d=await r.json();get='berhasil (backend v'+d.version+')'}catch(e){}
  return'Uji GET: '+get+'. Uji POST: gagal. Alamat diuji: …'+gasUrl().slice(-20)+' · aplikasi v1.0.0';
}
/* ---------- Inisialisasi ---------- */
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
['menuBtn','moreBtn'].forEach(id=>$(id).addEventListener('click',e=>{e.stopPropagation();$('sidebar').classList.toggle('open')}));
$('userBtn').addEventListener('click',openAccount);
$('reportForm').addEventListener('submit',submitReport);
['reportSearch','reportFilter','caseSearch','caseFilter','priorityFilter','regSearch','regFilter'].forEach(id=>$(id).addEventListener('input',render));
$('repRegion').insertAdjacentHTML('beforeend',options(REGIONS));
['repFrom','repTo','repRegion'].forEach(id=>$(id).addEventListener('input',renderReport));
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-case],[data-reg],[data-user],[data-close]');
  if(t){if(t.dataset.case)openCase(t.dataset.case);else if(t.dataset.reg)openReg(t.dataset.reg);else if(t.dataset.user)openUser(t.dataset.user);else closeModal(t.dataset.close)}
  else if(e.target.classList.contains('modal'))e.target.classList.remove('show');
  if($('sidebar').classList.contains('open')&&!e.target.closest('#sidebar'))$('sidebar').classList.remove('open');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'))});
window.addEventListener('online',()=>{renderNet();if(session)syncNow(true)});
window.addEventListener('offline',renderNet);
let installEvent;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('installBtn').hidden=false});
$('installBtn').addEventListener('click',()=>{installEvent?.prompt();$('installBtn').hidden=true});

loadCases();render();
if(session)syncNow(true);else openLogin();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
