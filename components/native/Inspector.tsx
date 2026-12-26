'use client';
import {useEffect,useRef,useState} from 'react';
import {ToolFrame,PrimaryAction,Dropzone} from '../Layout';
import Summary from './Summary';
import type {Report} from '../../lib/inspect';
import type {UiStrings} from '../../lib/ui-strings';

function FileReport({t,r}:{t:UiStrings;r:Report}){
 const [network,setNetwork]=useState('meta');
 return <div className="report" role="region" aria-label={t.report}>
 <div className="reading"><div><strong>{r.format}</strong><span>{r.size}</span></div><div><span>{t.credentials}</span><strong>{r.credentials?t.yes:r.gaps.some(x=>/JUMBF|C2PA/.test(x))?t.uncertain:t.no}</strong></div></div>
 {r.gaps.length>0&&<p>{t.gaps} {r.gaps.join(', ')}</p>}
 <p>{t.caution}</p>
 <Summary r={r} t={t} status={r.credentials?t.yes:r.gaps.some(x=>/JUMBF|C2PA/.test(x))?t.uncertain:t.no}/>
 {r.rows.length?<details><summary>{t.fields} ({r.rows.length})</summary><dl>{r.rows.map(({source,key,value},i)=><div key={i}><dt>{source}: {key}</dt><dd>{value}</dd></div>)}</dl></details>:<p>{t.none}</p>}
 <details><summary>{t.verify}</summary><label>{t.platform}<select value={network} onChange={e=>setNetwork(e.target.value)}><option value="meta">{t.meta}</option><option value="tick">{t.tiktok}</option><option value="tube">{t.youtube}</option></select></label><p>{network==='meta'?t.metaHelp:network==='tick'?t.tickHelp:t.tubeHelp}</p><p>{t.outside}</p></details>
 </div>
}
export default function Inspector({t}:{t:UiStrings}){
 const [file,setFile]=useState<File>(),[report,setReport]=useState<Report>(),[error,setError]=useState<''|'empty'|'invalid'|'size'|'multiple'|'load'>('');
 const [busy,setBusy]=useState(false),[over,setOver]=useState(false),[percent,setPercent]=useState(0);
 const generation=useRef(0);
 const input=useRef<HTMLInputElement>(null);
 const [sample,setSample]=useState(false),[loading,setLoading]=useState(false),[failed,setFailed]=useState(false);
 // A native selection can finish before React attaches its change listener.
 useEffect(()=>{const early=input.current?.files?.[0];if(early)setFile(early)},[]);
 async function example(){
  const token=++generation.current;setFailed(false);setLoading(true);
  try{
   const res=await fetch('/earth.jpg');if(!res.ok)throw Error();
   const f=new File([await res.blob()],'earth.jpg',{type:'image/jpeg'});
   if(generation.current!==token)return;
   setSample(true);setFile(f);setError('');document.getElementById('tool')?.scrollIntoView();
  }catch{setFailed(true)}finally{setLoading(false)}
 }
 function pick(f?:File){if(busy)return;generation.current++;setSample(false);setError('');setFile(f);setReport(undefined);if(!f&&input.current)input.current.value=''}
 async function run(){
  if(busy)return;
  if(!file){setError('empty');input.current?.focus();return}
  setError('');setBusy(true);setPercent(0);
  try{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const parser=await import('../../lib/inspect').catch(()=>null);
   if(!parser){setError('load');return}
   setReport(await parser.inspect(file,setPercent));
  }catch(e){setError(e instanceof Error&&e.message==='size'?'size':'invalid')}finally{setBusy(false)}
 }
 return <form onSubmit={e=>{e.preventDefault();void run()}} data-shipsite-sample={sample?"true":undefined} data-capability="inspect" data-operation="inspect" data-state={busy?"working":error?"error":report?"success":"idle"} data-error={error} data-tool-id="inspect"><ToolFrame label={t.tool} state={busy?'working':error?'error':report?'success':'idle'} error={error}>
 <div className={file?'chosen':'picker'} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);if(!busy){if(e.dataTransfer.files.length===1)pick(e.dataTransfer.files[0]);else setError('multiple')}}}>
 <Dropzone over={over} choose={file?t.replace:t.choose} file={<input ref={input} type="file" name="file" data-tool-input="file" disabled={busy} aria-label={file?t.replace:t.choose} accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,image/jpeg,image/png,image/webp,video/mp4,video/quicktime" onChange={e=>{if(e.target.files?.[0])pick(e.target.files[0])}}/>}>
 {!file&&<svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true"><path d="M5 22V5h17m12 0h17v17M5 34v17h17m12 0h17V34M28 40V16m-10 10 10-10 10 10"/></svg>}
 <strong>{file?.name||t.drop}</strong>{!file&&<span>{t.formats}</span>}
 </Dropzone></div>
 {error&&<p role="alert">{t[error]}</p>}
 {file&&<PrimaryAction aria-disabled={busy} aria-busy={busy} type="submit" data-jtbd-action="inspect" data-tool-primary="true" data-tool-run="inspect">{busy?t.wait:file?t.start:t.need}</PrimaryAction>}
 {busy&&<progress max={100} value={percent} aria-label={t.wait}/>}
 {!file&&<p className="local">{t.local}</p>}
 <div aria-live="polite" data-tool-output="inspect" data-state={busy?"working":error?"error":report?"success":"idle"}>{report&&<FileReport r={report} t={t}/>}</div>
 {file&&!busy&&(report&&!sample?
 <details className="options"><summary>{t.moreOptions}</summary>
 <div className="utilities"><button type="button" onClick={()=>pick()}>{t.clear}</button><a href="/contact/">{t.feedback}</a></div>
 </details>:
 <div className="utilities"><button type="button" onClick={()=>pick()}>{sample?t.undo:t.clear}</button></div>)}
 </ToolFrame>
 <figure data-shipsite-sample="true" className="sample"><img width="100" height="100" src="/earth-thumb.webp" alt={t.earth}/><figcaption className="ss-stack">{sample?<strong>{t.exampleTitle}</strong>:<details><summary>{t.exampleTitle}</summary><p>{t.exampleOutput}</p></details>}<p data-shipsite-example-credit="true"><a href="https://commons.wikimedia.org/wiki/File:The_Blue_Marble_(remastered).jpg">{t.earthTitle}</a> {t.earthCredit}</p>{!file&&<button type="button" data-shipsite-example="true" disabled={loading} aria-busy={loading} onClick={example}>{loading?t.wait:t.exampleAction}</button>}{!file&&failed&&<p role="alert">{t.earthLoadError}</p>}</figcaption></figure></form>
}
