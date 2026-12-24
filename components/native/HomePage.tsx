import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section,Points,Faq,Closing,inline} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import Inspector from './Inspector';
export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <HeroTool id="tool" title={content.h1} intro={content.heroText}><Inspector t={t}/></HeroTool>
 {content.sections.map(s=>{
   const info=<><p>{inline(s.body)}</p>{s.items&&<Points items={s.items.map(({title,body})=>({title,text:body}))}/>}{s.steps&&<Points ordered items={s.steps.map(({title,body})=>({title,text:body}))}/>}</>;
   if(s.table || s.id==='coverage') return <Section key={s.id} id={s.id} title={s.title} band>{info}{s.table&&<div className="ss-scroll"><table><caption>{s.table.caption} <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time></caption><thead><tr>{s.table.columns.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map(({cells,sourceUrl},index)=><tr key={index}>{cells.map((cell,j)=><td key={j}>{j===0&&sourceUrl?<a href={sourceUrl}>{cell}</a>:cell}</td>)}</tr>)}</tbody></table></div>}</Section>;
   return <div key={s.id} className="ss-lines"><details id={s.id} className="ss-faq-item"><summary>{s.title}</summary><div className="ss-flow">{info}</div></details></div>;
 })}
 {content.faq?.length?<Section title={t.faq}><Faq items={content.faq}/></Section>:null}
 <Closing title={t.again} action={<a className="ss-primary" href="#tool">{t.start}</a>}/>
 </main><SiteFooter config={config}/></>
}
