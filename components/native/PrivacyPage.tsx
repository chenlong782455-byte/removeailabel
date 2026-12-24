import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Points} from '../Layout';
import {uiStringsFor} from '../../lib/ui-strings';
import {Text} from './Text';
export default function PrivacyPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inside">
 <div className="pageTitle"><h1>{content.h1}</h1><Text value={content.heroText??""}/></div>
 <div className="policy"><nav>{content.sections.map(s=><a key={s.id} href={'#'+s.id}>{s.title}</a>)}</nav><div>{content.sections.map(s=><Section key={s.id} id={s.id} title={s.title}><Text value={s.body}/></Section>)}</div></div>
 <p className="return"><a href="/#tool">{t.start}</a></p></main><SiteFooter config={config}/></>
}
