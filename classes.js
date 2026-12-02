/* One spelling per class: "6S", "6 s", "6S " and "٦S" are the same class everywhere. */
(function(){
'use strict';
const OFFICIAL='6B 6M 6S 6Y 7B 7M 7S 7Y 8B 8M 8S 8Y'.split(' ');
const LOOK={'Ѕ':'S','А':'A','В':'B','С':'C','Е':'E','Н':'H','І':'I','К':'K','М':'M','О':'O','Р':'P','Т':'T','Х':'X','Α':'A','Β':'B','Ε':'E','Ζ':'Z','Η':'H','Ι':'I','Κ':'K','Μ':'M','Ν':'N','Ο':'O','Ρ':'P','Τ':'T','Υ':'Y','Χ':'X'};
const AR='٠١٢٣٤٥٦٧٨٩',FA='۰۱۲۳۴۵۶۷۸۹';
const key=g=>String(g??'').normalize('NFKC')
  .replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[۰-۹]/g,d=>FA.indexOf(d))
  .toUpperCase().replace(/[Α-ΩЀ-ӿ]/g,c=>LOOK[c]||c)
  .replace(/[^\p{L}\p{N}]+/gu,'');
const level=g=>{const k=key(g);return (k.match(/^\d+/)||[k[0]||''])[0];};
const natural=(a,b)=>a.localeCompare(b,'en',{numeric:true});
/* every class that exists: the school's 12 sections + anything found in the data or the roster */
function options(values,roster){
  const s=new Set(OFFICIAL);
  (values||[]).forEach(v=>{const k=key(v);if(k)s.add(k);});
  (roster||[]).forEach(r=>{const k=key(r&&(r.group??r.grade));if(k)s.add(k);});
  return [...s].sort(natural);
}
/* Same student, however the name is spelled/cased. */
const nameKey=v=>String(v??'').normalize('NFKD').toLocaleLowerCase().replace(/[\p{M}\u0640]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/* The teaching model the school last recorded for this student (null if never recorded). Mainstream is the school default. */
const DEFAULT_MODEL='Mainstream';
function latestModel(list,nameOf,modelOf,dateOf,name){
  const k=nameKey(name);if(!k)return null;
  let best=null,bd='';
  for(const r of list||[]){
    const m=modelOf(r);if(!m||nameKey(nameOf(r))!==k)continue;
    const d=String(dateOf(r)||'');if(!best||d>=bd){best=m;bd=d;}
  }
  return best;
}
/* Select the option that matches (adds it if the list does not have it). Classes match by normalised spelling. */
function pick(sel,val,isClass){
  if(!sel||!val)return;
  const want=isClass?key(val):val;
  let o=[...sel.options].find(o=>o.value===want);
  if(!o){o=new Option(want,want);sel.add(o);}
  sel.value=o.value;
}
window.HClass={key,level,options,OFFICIAL,nameKey,latestModel,pick,DEFAULT_MODEL};
})();
