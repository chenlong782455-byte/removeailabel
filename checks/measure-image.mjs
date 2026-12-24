import sharp from 'sharp';
import {chromium} from 'playwright';
const browser=await chromium.launch();
try{
 const page=await browser.newPage();await page.goto(process.env.SHIPSITE_URL,{waitUntil:'networkidle'});
 for(const [format,width,height] of [['png',1459,884],['webp',710,535],['jpeg',1223,1720]]){
 const buffer=await sharp('public/earth.jpg').resize(width,height).toFormat(format).toBuffer();
 const meta=await sharp(buffer).metadata();
 await page.setInputFiles('input[type=file]',{buffer,name:`image.${format}`,mimeType:'image/'+format});await page.click('[data-tool-primary]');
 const value=await page.locator('.reading').innerText({timeout:15000});const ok=value.toLowerCase().includes(meta.format)&&value.includes(`${meta.width} × ${meta.height}`);
 console.log('MEASURE '+JSON.stringify({name:format+' image size',ok,value,unit:'px',detail:`libvips: ${width} × ${height}`}));if(!ok)process.exitCode=1;
 await page.getByRole('button',{name:'Clear file'}).click();
 }
}finally{await browser.close()}
