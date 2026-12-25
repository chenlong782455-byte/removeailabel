import {handleShipsiteAuth} from '../lib/shipsite-auth.mjs';
import {handleShipsiteRelay} from '../lib/shipsite-relay.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const fail=(status,error)=>json({ok:false,error},status);
const hex=data=>Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,'0')).join('');
const digest=async value=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
async function contact(data,db,request){
 const limits={email:254,message:4000,name:100,subject:160};
 if(Object.entries(data).some(([k,v])=>!Object.hasOwn(limits,k)||typeof v!=='string'||v.length>limits[k])||!data.message?.trim()||!/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email))return fail(400,'invalid_request');
 const payload=JSON.stringify({email:data.email.trim(),message:data.message.trim(),name:data.name||'',subject:data.subject||''});
 const now=Date.now(),ip=request.headers.get('cf-connecting-ip')||'local';
 const token=await digest(payload);
 await db.prepare('DELETE FROM visit_limits WHERE expires<=?').bind(now).run();
 if(await db.prepare('SELECT 1 FROM visit_limits WHERE bucket=?').bind(token).first())return json({ok:true});
 for(const [period,max] of [[600000,3],[86400000,10]]){
 const bucket=await digest(`${ip}:${period}:${Math.floor(now/period)}`);
 const row=await db.prepare('INSERT INTO visit_limits VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket,now+period).first();
 if(row.count>max)return fail(429,'rate_limited');
 }
 await db.batch([db.prepare('INSERT INTO shipsite_contact_messages SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM visit_limits WHERE bucket=?)').bind(crypto.randomUUID(),'/contact/',payload,new Date().toISOString(),token),db.prepare('INSERT OR IGNORE INTO visit_limits VALUES (?,1,?)').bind(token,now+60000)]);
 return json({ok:true});
}
async function collect(data,db,request){
 const {name,path}=data;
 if(typeof name!=='string'||!/^[a-z][a-z0-9_]{1,39}$/.test(name)||/^(purchase|refund|checkout_started|checkout_completed)$/.test(name)||typeof path!=='string'||!/^\/[a-z0-9\-/]{0,180}$/.test(path))return fail(400,'invalid_request');
 const props=name==='page_view'&&data.props?.entrance===true?{entrance:true}:{};
 for(const [key,value] of Object.entries(data.props||{})){
 if(!/^(site_version_id|probe|retry|operation|capability|tool|tool_id|reason|error|code|stage|where|source|result|moment|offer|plan|variant|experiment|utm_source|utm_medium|utm_campaign|utm_content|referrer_host|device|duration_ms|sample_code)$/.test(key))continue;
 if(typeof value==='boolean'||typeof value==='number'||(typeof value==='string'&&value.length<=120&&!/[?@#]/.test(value)))props[key]=value;
 }
 if(request.headers.get('x-shipsite-probe')==='1'||request.headers.has('x-shipsite-qa-visit'))props.probe=1;
 await db.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,?)').bind('evt_'+hex(crypto.getRandomValues(new Uint8Array(8))),name,path,JSON.stringify(props),new Date().toISOString(),'').run();
 return json({ok:true});
}
export async function api(request,env){
 const {pathname:path,origin}=new URL(request.url);
 const kit=await handleShipsiteAuth(request,env)||await handleShipsiteRelay(request,env);
 if(kit)return kit;
 if(request.method==='GET'){
 if(path==='/api/auth/config')return json({enabled:false,google:false,configured:false});
 if(path==='/api/auth/me')return json({authenticated:false,user:null});
 if(path==='/api/pay/status')return json({keysBound:false,ready:false,mode:'setup',products:[],project:env.SHIPSITE_PROJECT_ID});
 if(path==='/api/pay/plan')return json({tier:'free',plan:'free',active:false,plans:[{id:'free'}]});
 if(['/api/pay/checkout','/api/pay/return','/api/pay/portal'].includes(path))return Response.redirect(origin+'/pricing/',303);
 if(path.startsWith('/api/auth/google/'))return Response.redirect(origin+'/',303);
 }
 if(request.method!=='POST')return fail(404,'not_found');
 if(path==='/api/pay/webhook')return fail(503,'billing_disabled');
 if(request.headers.get('origin')!==origin)return fail(403,'invalid_origin');
 if(path==='/api/auth/logout')return json({ok:true});
 if(path==='/api/handoff')return fail(401,'sign_in_required');
 if(Number(request.headers.get('content-length'))>24576)return fail(413,'payload_too_large');
 const raw=await request.text();
 if(raw.length>24576)return fail(413,'payload_too_large');
 let data;
 try{data=JSON.parse(raw)}catch{return fail(400,'invalid_request')}
 if(!data||typeof data!=='object'||Array.isArray(data))return fail(400,'invalid_request');
 if(path==='/api/_site/contact')return contact(data,env.DB,request);
 if(path==='/api/_site/events')return collect(data,env.DB,request);
 return fail(404,'not_found');
}
