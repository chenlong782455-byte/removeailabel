import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Points} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import {Text} from './Text';
export default function RefundPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inside">
 <div className="pageTitle"><h1>{content.h1}</h1><Text value={content.heroText??""}/></div>
 <div className="refund">{content.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} band={!!i}><Text value={s.body}/>{!i&&<a href="/contact/">{t.supportLink}</a>}</Section>)}</div>
 <p className="return"><a href="/#tool">{t.start}</a></p></main><SiteFooter config={config}/></>
}
