import {useState} from 'react';
import type {Report} from '../../lib/inspect';
import type {UiStrings} from '../../lib/ui-strings';

// The portable summary deliberately omits the file name and raw metadata values.
export default function Summary({r,t,status}:{r:Report;t:UiStrings;status:string}){
 const [saving,setSaving]=useState(false),[failed,setFailed]=useState(false);
 async function save(){
  if(saving)return;
  setSaving(true);setFailed(false);
  try{
   const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=720;
   const drawing=canvas.getContext('2d');if(!drawing)throw Error();const ctx=drawing;
   ctx.fillStyle='#073933';ctx.fillRect(0,0,1200,720);
   ctx.fillStyle='#95ede3';ctx.fillRect(56,162,1088,266);
   function line(text:string,y:number,size:number,dark=false){
    ctx.fillStyle=dark?'#073933':'white';ctx.font=`${size>=40?700:400} ${size}px sans-serif`;
    ctx.fillText(text,90,y,1020);
   }
   line(t.summaryTitle,104,44);line(`${r.format}   ${r.size}`,248,60,true);
   line(`${t.credentials}: ${status}`,318,40,true);line(`${t.fields}: ${r.rows.length}`,380,32,true);
   if(r.gaps.length)line(`${t.gaps} ${r.gaps.join(', ')}`,490,28);
   let words='',y=552;ctx.font='400 30px sans-serif';
   for(const part of t.caution.split(' ')){
    if(ctx.measureText(words+part).width>1000){line(words,y,30);y+=44;words=''}
    words+=part+' ';
   }
   line(words,y,30);
   const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob?.size)throw Error();
   const link=document.createElement('a');link.download='metadata-summary.png';link.href=URL.createObjectURL(blob);
   try{document.body.append(link);link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
  }catch{setFailed(true)}finally{setSaving(false)}
 }
 return <div className="utilities summary-save"><button type="button" data-shipsite-export="png" disabled={saving} aria-busy={saving} onClick={save}>{saving?t.saving:t.download}</button>{failed&&<p role="alert">{t.downloadError}</p>}</div>
}
