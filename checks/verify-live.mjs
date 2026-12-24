import { chromium, webkit } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const downloads=[];
const base=process.env.SHIPSITE_URL, engine=process.env.SHIPSITE_BROWSER;
const browser=await ({chromium,webkit})[engine].launch();
const controls=[],overflow=[],consoleErrors=[],failedRequests=[],realInput=[];
function check(name,ok,detail){ controls.push({name,ok,detail}); if(!ok)throw Error(name+': '+detail) }
async function run(phone){
 const width=phone?390:1440;
 const page=await browser.newPage({viewport:{width,height:phone?844:900},isMobile:phone,hasTouch:phone});
 page.setDefaultTimeout(15000);
 if(phone)await page.addInitScript(()=>{delete Navigator.prototype.gpu});
 page.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))consoleErrors.push(m.text())});
 page.on('pageerror',e=>consoleErrors.push(e.message));
 const own=r=>new URL(r.url()).origin===new URL(base).origin;
 page.on('requestfailed',r=>{if(own(r))failedRequests.push(r.url()+': '+r.failure()?.errorText)});
 page.on('response',r=>{if(own(r)&&r.status()>=400)failedRequests.push(r.url()+': '+r.status())});
 async function fit(){const w=await page.evaluate(()=>document.documentElement.scrollWidth);if(w>width)overflow.push({page:page.url(),width,w})}
 async function open(route){await page.goto(new URL(route,base).href,{waitUntil:'networkidle'});await fit()}
 await open('/');
 const primary=page.locator('[data-tool-primary]'),result=page.locator('.report');
 async function inspect(file,format,dims){
 await page.setInputFiles('input[type=file]',file);
 await primary.click();await result.waitFor({timeout:480000});
 const txt=await result.innerText();check('inspect '+format+' '+width,txt.includes(format)&&txt.includes(dims)&&txt.includes('Content Credentials')&&txt.includes('Not found'),txt.slice(0,95));
 await fit();
 if(!phone){const edges=await page.locator('input[type=file],[data-tool-primary],.report,.report summary').evaluateAll(els=>els.map(el=>Math.round(el.getBoundingClientRect().bottom+scrollY)));check('desktop loop',edges.every(n=>n<=900),edges.join(' / '))}
 }
 async function verifyPNG(){
 const btn=page.getByRole('button',{name:'Download PNG summary'});
 const [dl]=await Promise.all([page.waitForEvent('download'),btn.click()]);
 const buf=fs.readFileSync(await dl.path());
 const ok=buf.length>5000&&buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&buf.readUInt32BE(16)===1200&&buf.readUInt32BE(20)===720;
 downloads.push({name:'metadata-summary.png',ok,type:'PNG',bytes:buf.length});check('PNG summary',ok,String(buf.length));
 }
 const clear=page.getByRole('button',{name:'Clear file'});
 if(engine==='chromium'&&!phone){
 const m=JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES,'utf8'));const key=m.assignments.find(a=>a.tool==='inspect').fixture;
 const record={tool:'inspect',fixtures:[key],ok:false,finished:false,seconds:0,detail:'video inspection'};realInput.push(record);
 const start=Date.now();try{await inspect(path.join(process.cwd(),m.dir,m.fixtures[key].file),'MP4','1920 × 1080');Object.assign(record,{ok:true,finished:true,detail:'MP4 1920 × 1080'})}finally{record.seconds=(Date.now()-start)/1000}
 await verifyPNG();await clear.click();
 }
 await inspect('public/earth.jpg','JPEG','900 × 900');
 const fields=result.locator('summary').first();await fields.click();check('EXIF', (await result.innerText()).includes('Apollo 17 crew, NASA'),'NASA artist');await fields.press('Enter');
 const help=result.locator('summary').last();await help.click();
 for(const [id,text] of [['tick','published video'],['tube','video description'],['meta','post or reel']]){await result.locator('select').selectOption(id);check('platform '+id,(await result.innerText()).includes(text),text)}
 await fit();await help.click();await verifyPNG();await clear.click();check('clear',!await result.isVisible(),'report removed');
 await page.getByRole('button',{name:'Try this sample'}).click();await page.getByText('earth.jpg',{exact:true}).first().waitFor();await primary.click();await result.waitFor();check('sample',(await result.innerText()).includes('900 × 900'),'Earth');await page.getByRole('button',{name:'Exit sample'}).click();
 for(const r of ['about','privacy','terms','refund','cookies','pricing','contact']){
 await open('/'+r+'/');
 if(r==='pricing'){
 for(const [period,cost] of [[/yearly/i,'$7.50'],[/monthly/i,'$19.90']]){await page.getByText(period,{exact:true}).filter({visible:true}).first().click();check('period '+period,(await page.locator('main').innerText()).includes(cost),cost);await fit()}}
 if(r==='contact'&&!phone){await page.fill('input[name=email]','qa@example.com');await page.fill('textarea[name=message]','QA: metadata inspector contact storage test. No reply needed.');await page.locator('form[data-shipsite-contact] button').click();await page.getByText('Message received. Thank you.').waitFor();check('contact',await page.inputValue('textarea')==='','received and reset')}
 }
 await page.close();
}
try{await run(false);if(engine==='chromium')await run(true)}catch(e){controls.push({name:'journey',ok:false,detail:e.message.slice(0,500)})}finally{await browser.close()}
console.log('VERIFY_LIVE '+JSON.stringify({controls,downloads,realInput,overflow,consoleErrors,failedRequests}));if(overflow.length||failedRequests.length||consoleErrors.length||controls.some(c=>!c.ok))process.exitCode=1;
