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
window.HClass={key,level,options,OFFICIAL};
})();
