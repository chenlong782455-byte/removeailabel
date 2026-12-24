'use client';
import {useState} from 'react';
import type {uiStringsFor} from '../../lib/ui-strings';
export default function Inbox({t}:{t:ReturnType<typeof uiStringsFor>}){
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('');
 return <form data-shipsite-contact="" onSubmit={async e=>{
  e.preventDefault();if(busy)return;const form=e.currentTarget;
  setBusy(true);setStatus(t.notePending);
  try{const r=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
  if(!r.ok||!(await r.json()).ok)throw Error();form.reset();setStatus(t.noteDone)}catch{setStatus(t.noteError)}finally{setBusy(false)}
 }}>
 <label>{t.replyEmail}<input required readOnly={busy} type="email" name="email" autoComplete="email" maxLength={254}/></label>
 <label>{t.noteField}<textarea required readOnly={busy} name="message" rows={7} maxLength={4000}/></label>
 <button type="submit" className="ss-primary" aria-busy={busy} disabled={busy}>{busy?t.notePending:t.sendNote}</button>
 <p data-shipsite-status="" role="status" aria-live="polite">{status}</p></form>
}
