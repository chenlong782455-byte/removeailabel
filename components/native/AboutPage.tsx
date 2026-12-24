import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Points} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import {Text} from './Text';
export default function AboutPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inside">
 <div className="pageTitle"><h1>{content.h1}</h1><Text value={content.heroText??""}/></div>
 <div className="method">{content.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} band={i===1}><Text value={s.body}/>{s.items&&<Points items={s.items.map(({title,body})=>({title,text:body}))}/>}</Section>)}</div>
 <p className="return"><a href="/#tool">{t.start}</a></p></main><SiteFooter config={config}/></>
}
