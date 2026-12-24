import {Text} from './Text';
import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Points} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import Inbox from './Inbox';
export default function ContactPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <div className="pageTitle"><h1>{content.h1}</h1><Text value={content.heroText??""}/></div>
 <div className="contactGrid ss-container ss-stack"><Inbox t={t}/><div>{content.sections.map(s=><Section key={s.id} id={s.id} title={s.title}>{s.body}{s.items&&<Points items={s.items.map(({title,body})=>({title,text:body}))}/>}</Section>)}</div></div>
 </main><SiteFooter config={config}/></>
}
