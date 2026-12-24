import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section,Points,Faq,Closing} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import Inspector from './Inspector';
export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <HeroTool id="tool" title={content.h1} intro={content.heroText}><Inspector t={t}/></HeroTool>
 {content.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} band={i%2===0}>{s.body}{s.items&&<Points items={s.items}/>}{s.steps&&<Points ordered items={s.steps}/>}</Section>)}
 {content.faq?.length?<Section title={t.faq}><Faq items={content.faq}/></Section>:null}
 <Closing title={t.again} action={<a className="ss-primary" href="#tool">{t.start}</a>}/>
 </main><SiteFooter config={config}/></>
}
