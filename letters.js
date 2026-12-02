/* Letters & pledges: fills the school's own Word templates (templates/*.docx) and downloads the result.
   The template files are never changed; only the blank fields are filled. If signature.png exists next to
   this file, the supervisor's signature is placed automatically where a supervisor signature is needed. */
(function(){
'use strict';
const SUP={name:'Mustafa Omar',title:'Middle School Students’ Supervisor'};
const KINDS={
  tardiness:{file:'templates/MS_Tardiness.docx',label:'Tardiness letter',out:'Tardiness_Letter',violation:'Late to school',action:'Tardiness letter issued'},
  pledge:{file:'templates/Mobile_Pledge.docx',label:'Mobile phone pledge',out:'Mobile_Phone_Pledge',violation:'Mobile phone in school',action:'Mobile phone pledge issued'}
};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RF='<w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
const run=(text,sz)=>'<w:r><w:rPr>'+RF+'<w:sz w:val="'+sz+'"/><w:szCs w:val="'+sz+'"/></w:rPr><w:t xml:space="preserve">'+esc(text)+'</w:t></w:r>';
function once(xml,from,to,what){
  const i=xml.indexOf(from);
  if(i<0||xml.indexOf(from,i+1)>=0)throw new Error('The template changed: could not find '+what+'.');
  return xml.slice(0,i)+to+xml.slice(i+from.length);
}
function pngSize(u8){const d=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);return u8.length>24&&d.getUint32(12)===0x49484452?[d.getUint32(16),d.getUint32(20)]:null;}
function pic(rid,id,wIn,hIn,float){
  const w=Math.round(wIn*914400),h=Math.round(hIn*914400);
  return '<w:r><w:rPr>'+RF+'<w:noProof/></w:rPr><w:drawing>'+(float?'<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="251659264" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>'+Math.round(3.1*914400)+'</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>'+Math.round(-0.06*914400)+'</wp:posOffset></wp:positionV>':'<wp:inline distT="0" distB="0" distL="0" distR="0">')+'<wp:extent cx="'+w+'" cy="'+h+'"/>'+(float?'<wp:wrapNone/>':'')+'<wp:docPr id="'+id+'" name="Supervisor signature" descr="Supervisor signature"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="signature.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+w+'" cy="'+h+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>'+(float?'</wp:anchor>':'</wp:inline>')+'</w:drawing></w:r>';
}
/* data: {kind, name, grade, day, date}; sig: Uint8Array PNG or null */
async function build(JSZip,templateBuf,data,sig){
  const zip=await JSZip.loadAsync(templateBuf);
  let x=await zip.file('word/document.xml').async('string');
  const name=data.name||'',grade=data.grade||'';
  let sigRun='';
  if(sig){
    const size=pngSize(sig)||[3,1],h=data.kind==='pledge'?0.55:0.5,w=Math.min(h*size[0]/size[1],2.2);
    zip.file('word/media/signature.png',sig);
    let rels=await zip.file('word/_rels/document.xml.rels').async('string');
    rels=rels.replace('</Relationships>','<Relationship Id="rIdSupSig" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/signature.png"/></Relationships>');
    zip.file('word/_rels/document.xml.rels',rels);
    sigRun=pic('rIdSupSig',9001,w,h,data.kind==='tardiness');
  }
  if(data.kind==='tardiness'){
    const n0=x.indexOf('<w:t>Name of Student:</w:t>'),s0='<w:t xml:space="preserve"> </w:t>',n1=x.indexOf(s0,n0);
    if(n0<0||n1<0||n1-n0>1200)throw new Error('The template changed: could not find student name (letter).');
    x=x.slice(0,n1)+'<w:t xml:space="preserve"> '+esc(name)+'</w:t>'+x.slice(n1+s0.length);
    x=once(x,'<w:t xml:space="preserve">Class: </w:t></w:r>','<w:t xml:space="preserve">Class: </w:t></w:r>'+run(grade,24),'class (letter)');
    x=once(x,'<w:t xml:space="preserve"> _______________________________</w:t>','<w:t xml:space="preserve"> '+esc(name)+'</w:t>','student name (acknowledgment)');
    x=once(x,'<w:t xml:space="preserve"> __________________</w:t>','<w:t xml:space="preserve"> '+esc(grade)+'</w:t>','class (acknowledgment)');
    if(sigRun){ /* signature beside the supervisor's printed name (floating, so the one-page layout never moves) */
      x=once(x,'<w:t>Mustafa Omar</w:t>','<w:t>Mustafa Omar</w:t>','supervisor name');
      const k=x.indexOf('<w:t>Mustafa Omar</w:t>'),r0=x.lastIndexOf('<w:r>',k),r1=x.lastIndexOf('<w:r ',k),at=Math.max(r0,r1);
      x=x.slice(0,at)+sigRun+x.slice(at);
    }
  }else{
    x=once(x,'<w:t>Day:</w:t></w:r>','<w:t>Day:</w:t></w:r>'+run(' '+(data.day||''),28),'day');
    const di=x.indexOf('<w:t>Date:</w:t>'),ti=x.indexOf('<w:t xml:space="preserve"> </w:t>',di);
    if(di<0||ti<0)throw new Error('The template changed: could not find the date.');
    x=x.slice(0,ti)+'<w:t xml:space="preserve"> '+esc(data.date||'')+'</w:t>'+x.slice(ti+'<w:t xml:space="preserve"> </w:t>'.length);
    x=once(x,'<w:t xml:space="preserve">                                                         , </w:t>','<w:t xml:space="preserve">'+esc(name)+', </w:t>','student name (pledge)');
    x=once(x,'<w:t xml:space="preserve">Grade     </w:t>','<w:t xml:space="preserve">Grade '+esc(grade)+'</w:t>','grade (pledge)');
    if(sigRun){
      const si=x.indexOf('<w:t>Supervisor Signature:</w:t>'),pe=x.indexOf('</w:p>',si);
      if(si<0)throw new Error('The template changed: could not find the supervisor signature line.');
      x=x.slice(0,pe)+sigRun+x.slice(pe);
    }
  }
  zip.file('word/document.xml',x);
  return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
}
const bh=(d,o)=>new Intl.DateTimeFormat('en-GB',Object.assign({timeZone:'Asia/Bahrain'},o)).format(d);
function dayAndDate(iso){const d=new Date(iso+'T12:00:00+03:00');return {day:bh(d,{weekday:'long'}),date:bh(d,{day:'2-digit',month:'2-digit',year:'numeric'})};}
const todayIso=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bahrain'}).format(new Date());
async function fetchBuf(url){const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw new Error(url+' ('+r.status+')');return r.arrayBuffer();}
async function generate(kind,name,grade,iso){
  if(!window.JSZip)throw new Error('The Word library did not load. Refresh the page.');
  const K=KINDS[kind],tpl=await fetchBuf(K.file);
  let sig=null;try{sig=new Uint8Array(await fetchBuf('signature.png'));}catch{}
  const dd=dayAndDate(iso||todayIso());
  const blob=await build(window.JSZip,tpl,{kind,name,grade,day:dd.day,date:dd.date},sig);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=K.out+'_'+String(name).trim().replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,40)+'.docx';
  document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
  return !!sig;
}
/* The student's file = the Behavior & Discipline incident log. Pages can replace `store` (the Behavior page does). */
const nk=v=>String(v??'').normalize('NFKD').toLocaleLowerCase().replace(/[\p{M}\u0640]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const store={
  async list(){
    const d=await FB.loadDiscipline(),codes=(d.catalog&&d.catalog.namesByCode)||{};
    const real=v=>{v=String(v??'');return /^(?:\u0637\u0627\u0644\u0628|Student) \d+$/.test(v)?(codes[v.replace(/^Student /,'\u0637\u0627\u0644\u0628 ')]||''):v;};
    return d.records.map(r=>({name:real(r.name),date:r.date,action:r.action,grade:r.grade}));
  },
  async add(rec){
    const d=await FB.loadDiscipline();
    await FB.persistDiscipline(d.records,[...d.records,rec],d.source,d.catalog);
  }
};
const mineOf=(list,K,name)=>list.filter(r=>r.action===K.action&&nk(r.name)===nk(name));
/* Writes one incident for this student. Never twice for the same type on the same day. */
async function recordIssued(kind,name,grade,iso){
  const K=KINDS[kind],list=await window.HawarLetters.store.list(),mine=mineOf(list,K,name);
  if(mine.some(r=>r.date===iso))return {already:true,count:mine.length};
  await window.HawarLetters.store.add({id:crypto.randomUUID(),name,grade,date:iso,violation:K.violation,action:K.action,reporter:'Administrator',details:'Recorded automatically when the '+K.label.toLowerCase()+' was generated.'});
  return {already:false,count:mine.length+1};
}
let dlg=null;
function open(kind,student){
  const K=KINDS[kind];if(!K||!student)return;
  if(!dlg){
    dlg=document.createElement('dialog');dlg.id='letters-dialog';
    dlg.style.cssText='width:min(440px,92vw);padding:1.15rem;border:1px solid #cfd8d3;border-radius:16px';
    document.body.append(dlg);
  }
  const f='display:block;margin:.6rem 0;font-weight:600',i='display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:.5rem;border:1px solid #b9cfc5;border-radius:9px;font:inherit;font-weight:400';
  dlg.innerHTML='<form method="dialog" id="lt-form"><h2 style="margin:0 0 .4rem">'+esc(K.label)+'</h2><p style="margin:0 0 .6rem;color:#555">Fills the school template for this student and downloads it as a Word file.</p>'+
   '<label style="'+f+'">Student name<input id="lt-name" required style="'+i+'" value="'+esc(student.name)+'"></label>'+
   '<label style="'+f+'">Class<input id="lt-grade" required maxlength="10" style="'+i+'" value="'+esc(student.grade||'')+'"></label>'+
   (kind==='pledge'?'<label style="'+f+'">Date<input id="lt-date" type="date" required style="'+i+'" value="'+todayIso()+'"></label>':'')+
   '<p id="lt-count" style="margin:.6rem 0 .2rem;font-weight:600;color:#10261f">Checking the student file…</p>'+
   '<label style="display:flex;gap:.5rem;align-items:flex-start;font-weight:400;margin:.2rem 0"><input id="lt-rec" type="checkbox" checked style="width:auto;margin-top:.25rem"><span>Record in the student\u2019s file (Behavior &amp; Discipline log)</span></label>'+
   '<p id="lt-msg" role="status" style="min-height:1.2em;color:#126251;margin:.4rem 0"></p>'+
   '<div style="display:flex;justify-content:flex-end;gap:.5rem"><button type="button" id="lt-cancel">Close</button><button id="lt-go" style="background:#126251;color:#fff;border:1px solid #126251;border-radius:8px;padding:.5rem .9rem">Download Word file</button></div></form>';
  const q=id=>dlg.querySelector('#'+id);
  q('lt-cancel').onclick=()=>dlg.close();
  const showCount=async()=>{
    const c=q('lt-count');
    try{const list=await window.HawarLetters.store.list(),mine=mineOf(list,K,q('lt-name').value.trim()||student.name);
      const last=mine.map(r=>r.date).filter(Boolean).sort().at(-1);
      c.textContent=mine.length?'On file: '+mine.length+' '+K.label.toLowerCase()+(mine.length===1?'':'s')+(last?' (last: '+last.split('-').reverse().join('/')+')':''):'No '+K.label.toLowerCase()+' on file yet.';}
    catch(x){c.textContent='Could not check the student file ('+(x.code||x.message||'no access')+').';}
  };
  showCount();q('lt-name').onchange=showCount;
  q('lt-form').onsubmit=async e=>{
    e.preventDefault();q('lt-go').disabled=true;q('lt-msg').style.color='#126251';q('lt-msg').textContent='Preparing…';
    try{const nm=q('lt-name').value.trim(),gr=(window.HClass?HClass.key(q('lt-grade').value):q('lt-grade').value.trim().toUpperCase()),iso=kind==='pledge'?q('lt-date').value:todayIso();
      const signed=await generate(kind,nm,gr,kind==='pledge'?iso:null);
      let msg='Downloaded.'+(signed?' Supervisor signature included.':'');
      if(q('lt-rec').checked){
        try{const r=await recordIssued(kind,nm,gr,iso);
          msg+=r.already?' Already recorded today \u2014 total '+r.count+'.':' Recorded: this is '+K.label.toLowerCase()+' no. '+r.count+' for this student.';
          q('lt-rec').checked=false;q('lt-rec').disabled=true;showCount();}
        catch(x){q('lt-msg').style.color='#a12b2b';msg+=' But it could not be recorded in the student\u2019s file ('+(x.code||x.message||x)+').';}
      }
      q('lt-msg').textContent=msg;}
    catch(x){q('lt-msg').style.color='#a12b2b';q('lt-msg').textContent='Could not create the file: '+(x.message||x);}
    finally{q('lt-go').disabled=false;}
  };
  dlg.showModal();
}
if(typeof window!=="undefined")window.HawarLetters={open,build,SUP,store};
if(typeof module!=='undefined')module.exports={build};
})();
