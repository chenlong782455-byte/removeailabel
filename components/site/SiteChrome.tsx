import {Header,Footer} from '../Layout';
import type {SiteConfig} from '../../lib/site-config';
import {uiStringsFor} from '../../lib/ui-strings';
function Brand({config}:{config:SiteConfig}){return <a className="brand" href="/">{config.brandLogo&&<img src={config.brandLogo} width={36} height={36} alt=""/>}{config.brandName}</a>}
export function SiteHeader({config,currentPath}:{config:SiteConfig;currentPath:string}){
 const t=uiStringsFor(config.language);
 return <><a className="skip" href="#main">{t.skip}</a><Header menuLabel={t.menu} brand={<Brand config={config}/>} links={config.nav.map(link=><a key={link.href} href={link.href} aria-current={currentPath===link.href?'page':undefined}>{link.label}</a>)}/></>
}
export function SiteFooter({config}:{config:SiteConfig}){return <Footer smallprint={<>{config.footerNote} <a href="https://shipsite.ai">{uiStringsFor(config.language).credit}</a></>}><div><Brand config={config}/></div>{(config.footerGroups??[]).map(group=><div key={group.title}><strong>{group.title}</strong>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</Footer>}
