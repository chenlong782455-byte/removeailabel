import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section,Points,Faq,Closing,inline} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import Inspector from './Inspector';
export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <HeroTool id="tool" title={content.h1} intro={content.heroText}>
   <p className="ss-hint"><a href="#second-export">How to check a second export</a></p>
   <Inspector t={t}/>
 </HeroTool>
 {content.sections.map(s=>{
   const info=<><p>{inline(s.body)}</p>{s.items&&<Points items={s.items.map(({title,body})=>({title,text:body}))}/>}{s.steps&&<Points ordered items={s.steps.map(({title,body})=>({title,text:body}))}/>}</>;
   if(s.table || s.id==='coverage') return <Section key={s.id} id={s.id} title={s.title} band>{info}{s.table&&<div className="ss-scroll"><table><caption>{s.table.caption} <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time></caption><thead><tr>{s.table.columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map(({cells,sourceUrl},index)=><tr key={index}>{cells.map((cell,j)=><td key={j}>{j===0&&sourceUrl?<a href={sourceUrl}>{cell}</a>:cell}</td>)}</tr>)}</tbody></table></div>}{s.id==='compare-tools'&&<SecondExport/>}</Section>;
   return <div key={s.id} className="ss-lines"><details id={s.id} className="ss-faq-item"><summary>{s.title}</summary><div className="ss-flow">{info}</div></details></div>;
 })}
 {content.faq?.length?<Section title={t.faq}><Faq items={content.faq}/></Section>:null}
 <Closing title={t.again} action={<a className="ss-primary" href="#tool">{t.start}</a>}/>
 </main><SiteFooter config={config}/></>
}

function SecondExport(){
 return <section id="second-export" className="ss-flow">
   <h3>How to check a second export</h3>
   <p>Removeailabel checks one file at a time in your browser. To compare two copies by hand:</p>
   <ol className="ss-stack">
     <li>Open the <a href="#tool">AI metadata checker</a>, choose <strong>Try this sample</strong>, then <strong>Check my file</strong>. Expand <strong>Embedded fields</strong> and write down <strong>EXIF: Artist</strong> before replacing the file. For earth.jpg it reads “Apollo 17 crew, NASA”.</li>
     <li><a href="/earth.jpg" download>Download the original earth.jpg</a>. Open it in a local editor and export a JPEG under a new name.</li>
     <li>Choose <strong>Change file</strong>, select the new JPEG and run the check again. Compare EXIF: Artist with your note.</li>
   </ol>
   <p>In our test, a JPEG re-export with Sharp’s default settings returned “No supported text fields found.” Your editor may keep the credit.</p>
   <ul className="ss-stack">
     <li><strong>Retained:</strong> The same field has the same value.</li>
     <li><strong>Changed:</strong> The field is readable but its value differs.</li>
     <li><strong>Not found:</strong> The checker didn’t find Artist in the EXIF data it could read.</li>
     <li><strong>Unchecked:</strong> If the checker couldn’t read the relevant data, the result is unknown. Don’t assume the editor removed the field.</li>
   </ul>
 </section>;
}
