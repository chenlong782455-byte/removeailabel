import {Text} from './Text';
import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Plans,PlanCard,Faq} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
export default function PricingPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <div className="pageTitle"><h1>{content.h1}</h1><Text value={content.heroText??""}/></div>
 {content.sections.map((s,i)=><Section key={s.id} id={s.id} band={!i}>
 <div className="ss-switcher"><h2>{s.title}</h2><Text value={s.body}/></div>
 {s.items&&<Plans periods={{month:t.monthlyLabel,year:t.yearlyLabel}}>{s.items.map((p,j)=>{
 const [price,...info]=p.body.replaceAll('**','').replaceAll('~~','').replaceAll(' · ',' ').split(' ');
 return <PlanCard key={p.title} name={p.title} featured={!j} price={price.replace(/\.$/,'')} billing={j?(j%2?'month':'year'):undefined} terms={info.join(' ').split('[')[0]} action={!j?<a className="ss-primary" href="/#tool">{t.start}</a>:<strong>{t.soonLabel}</strong>}/>})}</Plans>}
 {s.table&&<div className="ss-scroll"><table><thead><tr>{s.table.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map((r,k)=><tr key={k}>{r.cells.map(c=><td key={c}>{c}</td>)}</tr>)}</tbody></table></div>}</Section>)}
 {content.faq&&<Section><div className="ss-switcher"><h2>{t.faq}</h2><Faq items={content.faq}/></div></Section>}
 </main><SiteFooter config={config}/></>
}
