import ExifReader from 'exifreader';

export type Reading = {source:string; key:string; value:string};
export type Report = {format:string; size:string; rows:Reading[]; gaps:string[]; credentials:boolean; video:boolean};
const latin=new TextDecoder('iso-8859-1'), utf=new TextDecoder();
const c2paUUID='d8fec3d61b0e483c92975828877ec481';
export async function inspect(file:File, progress:(percent:number)=>void):Promise<Report> {
  const rows:Reading[]=[], gaps=new Set<string>();
  let format='', size='', credentials=false;
  function add(source:string,key:string,value:unknown){
    if(typeof value!=='string'&&typeof value!=='number')return;
    const text=String(value).replace(/\0+$/,'').trim();
    if(!text)return;
    if(rows.length>=400){gaps.add(source);return;}
    if(text.length>4000)gaps.add(source);
    rows.push({source,key:key.slice(0,240),value:text.length>4000?text.slice(0,4000)+'…':text});
  }
  const fail=()=>{throw Error('invalid')};
  const bytes=async(start:number,length:number)=>new Uint8Array(await file.slice(start,start+length).arrayBuffer());
  const head=await bytes(0,32);
  const at=(a:Uint8Array,i:number,n:number)=>latin.decode(a.subarray(i,i+n));
  const view=(a:Uint8Array)=>new DataView(a.buffer,a.byteOffset,a.byteLength);
  const dims=(w:number,h:number)=>{if(w>0&&h>0&&!size)size=`${w} × ${h}`};
  const marker=(a:Uint8Array)=>{const s=latin.decode(a.subarray(0,8192));if(s.includes('jumb')&&s.includes('c2pa'))credentials=true;else gaps.add('JUMBF')};
  function xmp(a:Uint8Array){
    const raw=utf.decode(a), pos=raw.search(/<(?:x:xmpmeta|rdf:RDF|xmpmeta)\b/);
    if(pos<0){gaps.add('XMP');return;}
    const doc=new DOMParser().parseFromString(raw.slice(pos).replace(/\0+$/,'').trim(),'application/xml');
    if(doc.querySelector('parsererror')){gaps.add('XMP');return;}
    for(const n of Array.from(doc.getElementsByTagName('*'))){
      for(const attr of Array.from(n.attributes))if(!/^(xmlns|rdf:about|xml:lang)/.test(attr.name))add('XMP',attr.name,attr.value);
      if(!n.children.length)add('XMP',n.nodeName==='rdf:li'?n.parentElement?.parentElement?.nodeName||n.nodeName:n.nodeName,n.textContent);
    }
  }
  progress(10);
  if(at(head,4,4)==='ftyp'||['moov','wide','mdat'].includes(at(head,4,4))){
    format=at(head,4,4)==='ftyp'&&at(head,8,4)!=='qt  '?'MP4':'MOV';
    let boxes=0,media=false,movie=false;const keys:string[]=[];
    async function walk(start:number,end:number,depth:number,parent=''){
      if(depth>10){gaps.add('QuickTime');return;}
      let cache=new Uint8Array(0) as Uint8Array,base=-1;
      for(let i=start;i<end;){
        if(++boxes>20000||i+8>end)fail();
        if(base<0||i+32>base+cache.length){cache=await bytes(i,Math.min(32768,end-i));base=i;}
        const a=cache.subarray(i-base), v=view(a);let len=v.getUint32(0)||end-i, off=8;const type=at(a,4,4);
        if(len===1){len=Number(v.getBigUint64(8));off=16;}
        if(len<off||i+len>end)fail();
        const from=i+off,to=i+len,n=len-off;
        if(!depth)progress(15+Math.round(i/file.size*75));
        if(type==='mdat'&&n)media=true;
        if(type==='moov')movie=true;
        if(type==='ftyp'){
          const brand=at(a,off,4);if(/^(heic|heix|avif|mif1|avis|m4a |M4A )/.test(brand))fail();add(format,'ftyp',brand);
        } else if(type==='uuid'){
          const id=Array.from((await bytes(from,16)),b=>b.toString(16).padStart(2,'0')).join('');
          if(id===c2paUUID)credentials=true;
          else if(id==='be7acfcb97a942e89c71999491e3afac'&&n<4000000)xmp(await bytes(from+16,n-16));else gaps.add('UUID');
        }else if(type==='mvhd'){
          const b=await bytes(from,36),dv=view(b),p=b[0]?20:12,scale=dv.getUint32(p),time=b[0]?Number(dv.getBigUint64(p+4)):dv.getUint32(p+4);
          if(scale)add(format,type,`${+(time/scale).toFixed(3)} s`);
        }else if(type==='tkhd'&&n>=84){const dv=view(await bytes(to-8,8));dims(dv.getUint32(0)/65536,dv.getUint32(4)/65536);}
        else if(['moov','trak','udta','mdia','ilst','meta'].includes(type)){
          const skip=type==='meta'&&at(a,off+4,4)!=='hdlr'?4:0;
          try{await walk(from+skip,to,depth+1,type);}catch{if(['udta','meta','ilst'].includes(type))gaps.add(type);else fail();}
        }else if(type==='keys'&&n<1000000){
          const b=await bytes(from,n);for(let j=8;j+8<=n;){const l=view(b).getUint32(j);if(l<8||l+j>n){gaps.add(type);break;}keys.push(at(b,j+8,l-8));j+=l;}
        }else if(parent==='ilst'||parent==='udta'||type==='XMP_'||type==='xml '){
          if(n>4000000)gaps.add(type);
          else if(type==='XMP_'||type==='xml ')xmp(await bytes(from,n));
          else if(type!=='covr'){
            const b=await bytes(from,n),data=at(b,4,4)==='data';
            const key=keys[v.getUint32(4)-1]||type;
            if(data&&b[11]===1)add(format,key,utf.decode(b.subarray(16)));
            else if(type.startsWith('©')&&!data)add(format,key,utf.decode(b.subarray(4)));
            else gaps.add('QuickTime');
          }
        }
        i=to;
      }
    }
    await walk(0,file.size,0);if(!movie||!media||!size)fail();
  } else {
    if(head[0]===255&&head[1]===216&&head[2]===255)format='JPEG';
    else if(head[0]===137&&at(head,1,7)==='PNG\r\n\x1a\n')format='PNG';
    else if(at(head,0,4)==='RIFF'&&at(head,8,4)==='WEBP')format='WebP';
    else fail();
    if(file.size>128*1024*1024)throw Error('size');
    const a=await bytes(0,file.size),v=view(a);progress(40);
    let pixels=false,complete=false;
    if(format==='JPEG'){
      for(let i=2;i<a.length;){
        if(a[i++]!==255)fail();while(a[i]===255)i++;const m=a[i++];
        if(m===218){pixels=true;complete=a.lastIndexOf(217)>i&&a[a.lastIndexOf(217)-1]===255;break;}
        const l=v.getUint16(i);if(l<2||i+l>a.length)fail();
        if(m===235)marker(a.subarray(i+2,i+l));
        if(m===225&&at(a,i+2,28).includes('xap/1.0'))xmp(a.subarray(i+2,i+l));
        if(m===225&&at(a,i+2,34).includes('xmp/extension'))gaps.add('XMP');
        if(m>=192&&m<=207&&![196,200,204].includes(m))dims(v.getUint16(i+5),v.getUint16(i+3));
        i+=l;
      }
    }else{
      const web=format==='WebP';
      for(let i=web?12:8;i+8<=a.length;){
        const l=v.getUint32(i+(web?4:0),web),type=at(a,i+(web?0:4),4),b=a.subarray(i+8,i+8+l);
        i+=8+l+(web?l%2:4);if(i>a.length)fail();
        if(type==='IHDR')dims(view(b).getUint32(0),view(b).getUint32(4));
        if(type==='VP8X')dims(1+(view(b).getUint32(4,true)&0xffffff),1+(view(b).getUint32(6,true)>>>8));
        if(type==='VP8 ')dims(view(b).getUint16(6,true)&16383,view(b).getUint16(8,true)&16383);
        if(type==='VP8L'){const z=view(b).getUint32(1,true);dims(1+(z&16383),1+((z>>>14)&16383));}
        if(['IDAT','VP8 ','VP8L','ANMF'].includes(type)&&l)pixels=true;
        if(type==='IEND'||web&&i===a.length)complete=true;
        if(['caBX','C2PA','JUMB'].includes(type))marker(b);
        if(type==='XMP ')xmp(b);
        if(['tEXt','iTXt','zTXt'].includes(type)){
          const split=b.indexOf(0),key=at(b,0,split);let p=split+1;
          if(split<1||type==='zTXt'||type==='iTXt'&&b[p]===1){gaps.add(type);continue;}
          if(type==='iTXt'){p=b.indexOf(0,p+2)+1;p=b.indexOf(0,p)+1;}
          if(key==='XML:com.adobe.xmp')xmp(b.subarray(p));else add(type,key,(type==='tEXt'?latin:utf).decode(b.subarray(p)));
        }
      }
    }
    if(!size||!pixels||!complete)fail();
    progress(75);
    try{
      const tags=ExifReader.load(a.buffer as ArrayBuffer,{expanded:true,includeUnknown:true});
      for(const [source,group] of [['EXIF',tags.exif],['IPTC',tags.iptc]] as const){
        if(!group)continue;
        for(const [name,entry] of Object.entries(group)){
          if(!entry)continue;
          const tag=entry as {description?:string;value?:unknown};
          add(source,name,typeof tag.value==='string'?tag.value:tag.description);
        }
      }
    }catch{gaps.add('EXIF / IPTC');}
  }
  progress(100);
  return {format,size,credentials,video:format==='MOV'||format==='MP4',rows,gaps:Array.from(gaps)};
}
