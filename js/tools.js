"use strict";
const pack = zip => zip.generateAsync({type:"uint8array",compression:"DEFLATE",compressionOptions:{level:9}});
const jpeg = async (image,quality,ratio) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1,Math.round(image.width*ratio));
  canvas.height = Math.max(1,Math.round(image.height*ratio));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  const blob = await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
  canvas.width=0;
  return new Uint8Array(await blob.arrayBuffer());
};
const bitmap = data=>createImageBitmap(new Blob([data]),{imageOrientation:"none"});
async function wordPass(source,settings,status) {
  const zip = await JSZip.loadAsync(source);
  if (!zip.file("word/document.xml")) throw Error("Choose a valid .docx document.");
  const media=zip.file(/^word\/media\/.*\.(jpeg|jpg|png)$/i);
  status(0,media.length);
  if (settings) for (const [idx,file] of media.entries()) {
    status(idx+1,media.length);
    const bytes = await file.async("uint8array");
    if(bytes.length<8192) continue;
    try {
      const img = await bitmap(bytes);
      let out;
      if (/png$/i.test(file.name)) {
        // Keep transparency and existing Word relationships.
        if(settings[1]===1) {img.close();continue;}
        const canvas=document.createElement("canvas");
        canvas.width=Math.ceil(img.width*settings[1]);
        canvas.height=Math.ceil(img.height*settings[1]);
        canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
        img.close();
        out=new Uint8Array(await (await new Promise(done=>canvas.toBlob(done))).arrayBuffer());
        canvas.width=0;
      } else out=await jpeg(img,...settings);
      if(out.length<bytes.length) zip.file(file.name,out);
    } catch { /* retain an unsupported image unchanged */ }
  }
  return pack(zip);
}
async function pdfPass(source,settings,status) {
  const doc=await PDFDocument.load(source,{updateMetadata:false});
  const {PDFName,PDFRawStream,decodePDFRawStream}=PDFLib;
  const key=PDFName.of;
  const streams=doc.context.enumerateIndirectObjects().filter(([,obj])=>obj instanceof PDFRawStream);
  const images=streams.filter(([,obj])=>obj.contents.length>=8192 && String(obj.dict.lookup(key("Subtype")))==="/Image");
  status(0,images.length);
  // Compress unfiltered content and font streams while preserving their dictionary entries.
  for(const [ref,obj] of streams) {
    if(obj.dict.has(key("Filter")) || obj.dict.has(key("DecodeParms")) || obj.contents.length<256 ||
       String(obj.dict.lookup(key("Subtype")))==="/Image") continue;
    const packed=doc.context.flateStream(obj.contents);
    if(packed.contents.length+32>=obj.contents.length) continue;
    for(const [k,v] of obj.dict.entries()) if(String(k)!=="/Length") packed.dict.set(k,v);
    doc.context.assign(ref,packed);
  }
  let count=0;
  if(settings) for(const [ref,obj] of images) {
    status(++count,images.length);
    if(!(obj instanceof PDFRawStream) || obj.contents.length<8192) continue;
    const get=n=>obj.dict.lookup(key(n));
    if(String(get("Subtype"))!=="/Image") continue;
    const space=get("ColorSpace");
    const profile=space instanceof PDFLib.PDFArray && String(space.get(0))==="/ICCBased" ? space.lookup(1) : null;
    const iccRGB=String(profile?.dict?.lookup(key("N")))==="3";
    if((!iccRGB && !["/DeviceRGB","/DeviceGray"].includes(String(space))) ||
      ["SMask","Mask","Decode","ImageMask"].some(n=>get(n)) || String(get("BitsPerComponent"))!=="8") continue;
    const width=Number(String(get("Width"))),height=Number(String(get("Height")));
    if(width*height>32000000) continue;
    try {
      const filter=String(get("Filter")).replace(/^\[\s*(\/\w+)\s*\]$/,"$1");
      if(get("DecodeParms") && filter!=="/FlateDecode") continue;
      let img;
      if(filter==="/DCTDecode") img=await bitmap(obj.contents);
      else if(/^\[\s*\/ASCII85Decode\s+\/DCTDecode\s*\]$/.test(filter)) {
        const ascii=doc.context.stream(obj.contents,{Filter:"ASCII85Decode"});
        img=await bitmap(decodePDFRawStream(ascii).decode());
      } else if(filter==="/FlateDecode" || !get("Filter")) {
        let raw=decodePDFRawStream(obj).decode();
        const channels=iccRGB || String(space)==="/DeviceRGB"?3:1;
        const params=get("DecodeParms");
        const predictor=Number(String(params?.lookup?.(key("Predictor"))||1));
        if(predictor>=10 && predictor<=15 && raw.length===(width*channels+1)*height){
          const stride=width*channels,decoded=new Uint8Array(stride*height);
          for(let y=0,p=0;y<height;y++){
            const kind=raw[p++];
            if(kind>4) throw Error("Unsupported predictor");
            for(let x=0;x<stride;x++){
              const j=y*stride+x,a=x>=channels?decoded[j-channels]:0,b=y?decoded[j-stride]:0,c=y&&x>=channels?decoded[j-stride-channels]:0;
              const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c);
              const pred=kind===0?0:kind===1?a:kind===2?b:kind===3?Math.floor((a+b)/2):pa<=pb&&pa<=pc?a:pb<=pc?b:c;
              decoded[j]=raw[p++]+pred;
            }
          }
          raw=decoded;
        } else if(params && predictor!==1) continue;
        if(raw.length!==width*height*channels) continue;
        const pixels=new ImageData(width,height);
        for(let i=0,j=0;i<raw.length;i+=channels,j+=4) {
          pixels.data[j]=raw[i]; pixels.data[j+1]=raw[i+(channels===3?1:0)];
          pixels.data[j+2]=raw[i+channels-1]; pixels.data[j+3]=255;
        }
        img=await createImageBitmap(pixels);
      } else continue;
      const w=Math.max(1,Math.round(img.width*settings[1])),h=Math.max(1,Math.round(img.height*settings[1]));
      const out=await jpeg(img,...settings);
      if(out.length>=obj.contents.length) continue;
      const replacement=doc.context.stream(out);
      for(const [k,v] of obj.dict.entries()) replacement.dict.set(k,v);
      for(const [k,v] of Object.entries({Width:w,Height:h,ColorSpace:"DeviceRGB",Filter:"DCTDecode",Length:out.length}))
        replacement.dict.set(key(k),doc.context.obj(v));
      replacement.dict.delete(key("DecodeParms"));
      if(iccRGB) replacement.dict.set(key("ColorSpace"),obj.dict.get(key("ColorSpace")));
      doc.context.assign(ref,replacement);
    } catch { /* unsupported codecs keep original stream */ }
  }
  return doc.save({useObjectStreams:true,updateFieldAppearances:false});
}
(() => {
  const input=$("#compress-file-input"),note=$("#compress-note"),choices=$("#choices"),advice=$("#advice");
  const limit=$("#limit"),unit=$("#unit");
  const levels=[
    ["Original quality","Repack without resizing images.",null],
    ["Balanced","Moderate image reduction. Text stays selectable.",[.8,.8]],
    ["Compact","Lower image detail. Check small print and diagrams.",[.56,.46]]
  ];
  let generation=0,results=[],file,finished=false;
  function recommend(){
    const max=limit.valueAsNumber*(unit.value==="MB"?1048576:1024);
    const capped=max>0;
    const preferred=results.find(r=>r.index===1 && r.size<results[0].size*.95) || results[0];
    const pick=capped?results.find(r=>r.size<=max):preferred;
    for(const r of results){
      r.row.classList.toggle("best",r===pick);
      r.tag.textContent=r===pick?(capped?" · Fits limit":" · Recommended"):"";
    }
    if(!results.length) return;
    if(!pick) advice.textContent=finished?"No version fits. The smallest measured size is "+formatBytes(results.at(-1).size)+".":"Checking smaller versions…";
    else if(pick.size===file.size) advice.textContent=finished && results.length===1?"Already optimised for these settings. Keep the original.":"Keep the original for full quality.";
    else advice.textContent=pick.title+" saves "+formatBytes(file.size-pick.size)+(capped?" and fits your limit.":".");
  }
  limit.oninput=unit.onchange=recommend;
  function offer(bytes,index){
    if(results.length && bytes.length>=results.at(-1).size) return;
    const row=document.createElement("article");
    const original=bytes.length===file.size;
    const title=original?"Original file":levels[index][0];
    row.innerHTML='<div><strong></strong><span></span><small></small></div><b></b><button type="button" class="btn btn-primary btn-sm">Download</button>';
    $("strong",row).textContent=title;
    $("small",row).textContent=original?"No lossless savings found.":levels[index][1];
    $("b",row).textContent=formatBytes(bytes.length)+(original?"":" · "+(bytes.length>file.size*.999?formatBytes(file.size-bytes.length)+" saved":((1-bytes.length/file.size)*100).toFixed(1)+"% smaller"));
    const button=$("button",row);
    button.hidden=original;
    button.onclick=()=>downloadBytes(bytes,file.name.replace(/(\.[^.]+)$/,"-"+["lossless","balanced","compact"][index]+"$1"));
    choices.append(row);
    results.push({row,index,title,size:bytes.length,tag:$("span",row)});
    recommend();
  }
  $("#btn-compress-reset").onclick=()=>input.click();
  wireDropzone($("#compress-dropzone"),input,async files=>{
    if(!/\.(pdf|docx)$/i.test(files[0].name)) return showToast("Choose PDF or DOCX.");
    const job=++generation;
    file=files[0];results=[];finished=false;choices.replaceChildren();
    advice.textContent="";limit.value="";
    $("#compress-dropzone").hidden=true;
    $("#compress-workspace").hidden=$("#btn-compress-reset").hidden=false;
    $("#compress-filename").textContent=file.name;
    $("#compress-orig-badge").textContent=formatBytes(file.size);
    note.textContent="Reading file…";
    try {
      const source=new Uint8Array(await file.arrayBuffer());
      const pdf=/\.pdf$/i.test(file.name);
      let eligible=false;
      for(const [i,[title,,settings]] of levels.entries()){
        if(job!==generation)return;
        if(i && !eligible)break;
        note.textContent="Preparing "+title.toLowerCase()+" version…";
        const status=(n,total)=>{
          if(job!==generation) throw Error("Cancelled");
          eligible=total>0;
          if(i && total) note.textContent=title+" · image "+n+" of "+total+". Finished files are ready to download.";
        };
        const out=await (pdf?pdfPass:wordPass)(source,settings,status);
        if(job!==generation)return;
        offer(out.length<file.size?out:source,i);
      }
      finished=true;
      note.textContent=eligible?"Comparison complete. Only versions that save more space are shown.":"No large images found. Checked for lossless savings.";
      recommend();
    }catch(err){if(job===generation) note.textContent="Could not finish comparison. "+err.message;}
  });
})();

async function toWord(bytes,visual,progress) {
  const pdf=await pdfjsLib.getDocument({data:bytes,isEvalSupported:false,fontExtraProperties:true}).promise;
  const {Document,Paragraph,TextRun,ImageRun,Packer}=docx;
  const sections=[];
  let scans=0;
  const twips=v=>Math.round(v*20);
  try {
    for(let i=1;i<=pdf.numPages;i++){
      progress("Converting page "+i+" of "+pdf.numPages);
      const page=await pdf.getPage(i);
      const view=page.getViewport({scale:1});
      const {width,height}=view;
      const children=[];
      const items=visual?[]:(await page.getTextContent()).items.filter(item=>item.str?.trim());
      const canvas=document.createElement("canvas");
      const scale=Math.min(2.5,3200/Math.max(width,height));
      const viewport=page.getViewport({scale});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      await page.render({canvasContext:ctx,viewport}).promise;
      const margin={top:0,bottom:0,left:0,right:0,header:0,footer:0};
      if(!items.length) {
        scans++;
        const data=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
        const anchor={relative:"page",offset:0};
        children.push(new Paragraph({spacing:{before:0,after:0,line:20,lineRule:"exact"},children:[new ImageRun({
          data:await data.arrayBuffer(),transformation:{width:width*4/3,height:height*4/3},
          floating:{horizontalPosition:anchor,verticalPosition:anchor,allowOverlap:true,wrap:{type:0}}
        })]}));
      } else {
        const rows=[];
        for(const item of items) {
          const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
          const size=item.height||10;
          let row=rows.find(r=>Math.abs(r.y-y)<Math.min(3,size*.28));
          if(!row){row={y,runs:[]};rows.push(row);}
          row.runs.push({item,x,size,end:x+item.width});
        }
        rows.sort((a,b)=>a.y-b.y);
        let previous=0;
        for(const row of rows){
          const runs=row.runs.sort((a,b)=>a.x-b.x);
          const size=Math.max(...runs.map(r=>r.size));
          const left=Math.max(0,runs[0].x),right=runs.at(-1).end;
          const centered=(left>width*.13 || (row.y<height*.13 && left>width*.09 && left<width*.1)) && Math.abs(width-right-left)<5;
          const words=[];
          let end=-Infinity;
          for(const r of runs){
            const gap=r.x-end;
            const font=page.commonObjs.has(r.item.fontName)?page.commonObjs.get(r.item.fontName):null;
            if(!words.length || gap>r.size*.16 || /\s$/.test(words.at(-1).str) || /^\s/.test(r.item.str)){
              words.push({...r,str:"",gap,font});
            }
            const word=words.at(-1);
            word.str+=r.item.str;word.end=r.end;end=r.end;
          }
          const text=words.map(w=>w.str.trim()).join(" ");
          const heading=text.length<65 && /^[A-Z][A-Z &/.-]+$/.test(text);
          const runsOut=[],tabs=[];
          // List markers are sometimes vector dots outside the text layer.
          const strip=ctx.getImageData(Math.floor((left-14)*scale),Math.floor((row.y-size*.62)*scale),
            Math.ceil(10*scale),Math.ceil(size*.6*scale)).data;
          let dots=0;
          for(let j=0;j<strip.length;j+=4) if(strip[j+3] && strip[j]+strip[j+1]+strip[j+2]<470) dots++;
          const bullet=left>=14 && !centered && dots>4 && dots<scale*scale*12 && !/^[•●▪]/.test(text);
          if(bullet){
            tabs.push({type:"left",position:twips(left)});
            runsOut.push(new TextRun({text:"•\t",font:"Arial",size:Math.round(size*2),color:"23344B"}));
          }
          for(const [k,w] of words.entries()){
            const str=w.str.trim();
            if(!str) continue;
            const bigGap=k>0 && w.gap>size*1.6;
            if(bigGap) tabs.push({type:"left",position:twips(w.x)});
            const prefix=k===0?"":bigGap?"\t":" ";
            const x=Math.max(0,Math.floor(w.x*scale)),y=Math.max(0,Math.floor((row.y-w.size*.8)*scale));
            const pixels=ctx.getImageData(x,y,Math.max(1,Math.ceil((w.end-w.x)*scale)),Math.max(1,Math.round(w.size*scale))).data;
            let min=766,ink=0,color="000000";
            for(let j=0;j<pixels.length;j+=4){
              const sum=pixels[j]+pixels[j+1]+pixels[j+2];
              if(sum<480) ink++;
              if(sum<min && pixels[j+3]){min=sum;color=[...pixels.slice(j,j+3)].map(c=>c.toString(16).padStart(2,"0")).join("");}
            }
            const bold=heading || w.font?.bold || /bold/i.test(w.font?.name) || ink*4/pixels.length>.34;
            runsOut.push(new TextRun({text:prefix+str,font:"Arial",size:Math.round(w.size*2),
              characterSpacing:right>width*.88 && !centered && !heading && !tabs.some(t=>t.position>width*10)?-3:0,bold:!!bold,italics:!!w.font?.italic || /italic|oblique/i.test(w.font?.name),color}));
          }
          const advance=Math.max(1,row.y-previous);
          const line=Math.min(advance,size*1.19);
          children.push(new Paragraph({children:runsOut,tabStops:tabs,
            alignment:centered?"center":"left",indent:{left:centered?0:twips(left-(bullet?12:0))},
            spacing:{before:twips(advance-line),after:0,line:twips(line),lineRule:"exact"},
            ...(heading && !centered && size<16?{border:{bottom:{style:"single",size:4,color:"8899AC",space:1}},indent:{left:twips(left),right:twips(left)}}:{})}));
          previous=row.y;
        }
      }
      sections.push({properties:{page:{size:{width:twips(Math.min(width,height)),height:twips(Math.max(width,height)),orientation:width>height?"landscape":"portrait"},margin}},children});
      canvas.width=0;page.cleanup();
    }
    return {out:await Packer.toBlob(new Document({sections})),note:scans?scans+" page(s) stored as images.":""};
  } finally {await pdf.destroy();}
}

async function toPDF(bytes,progress) {
  const doc=await PDFDocument.create();
  const frame=document.createElement("iframe");
  frame.style.cssText="position:fixed;left:-12000px;top:0;width:1100px;height:1300px;border:none";
  frame.setAttribute("sandbox","allow-same-origin");
  frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data: blob:; frame-src about:"><body></body>';
  try {
    await new Promise(resolve=>{frame.onload=resolve;document.body.append(frame);});
    const root=frame.contentDocument;
    await wordPreview.renderAsync(bytes,root.body,root.head,{inWrapper:false,useBase64URL:true,renderAltChunks:false,breakPages:true});
    const pages=Array.from(root.querySelectorAll("section.docx"));
    if(!pages.length) throw Error("No Word pages found.");
    for(const img of root.images) {
      const data=img.src.split(",")[1] || "";
      const type=data.startsWith("/9j/")?"jpeg":data.startsWith("iVBOR")?"png":data.startsWith("R0lG")?"gif":null;
      if(type) img.src="data:image/"+type+";base64,"+data;
    }
    await Promise.all(Array.from(root.images,img=>img.decode().catch(()=>{})));
    await root.fonts.ready;
    for(const [i,section] of pages.entries()){
      progress("Rendering section "+(i+1)+" of "+pages.length);
      const width=section.offsetWidth;
      const height=parseFloat(frame.contentWindow.getComputedStyle(section).minHeight)||Math.round(width*1.414);
      const available=height-80;
      let start=0;
      const lines=[];
      const walker=root.createTreeWalker(section,NodeFilter.SHOW_TEXT);
      const origin=section.getBoundingClientRect().top;
      while(walker.nextNode()){
        const range=root.createRange();
        range.selectNodeContents(walker.currentNode);
        for(const rect of range.getClientRects()) lines.push([rect.top-origin,rect.bottom-origin]);
      }
      while(start<section.scrollHeight-1) {
        let end=Math.min(section.scrollHeight,start+(start?available:height));
        if(end<section.scrollHeight-1){
          const crossing=lines.find(([a,b])=>a<end && b>end && a>start+20);
          if(crossing) end=Math.floor(crossing[0]);
        }
        const canvas=await html2canvas(section,{scale:2,backgroundColor:"#ffffff",y:start,width,height:end-start,logging:false});
        const image=await doc.embedPng(canvas.toDataURL("image/png"));
        const page=doc.addPage([width*.75,height*.75]);
        page.drawImage(image,{x:0,y:(height-(end-start)-(start?40:0))*.75,width:width*.75,height:(end-start)*.75});
        canvas.width=0;
        start=end;
      }
    }
    return {out:await doc.save(),note:"Review page breaks and fonts before sharing."};
  } finally {frame.remove();}
}
(() => {
  const direction=$("#direction"),input=$("#convert-input"),run=$("#convert-run");
  const progress=message=>$("#conversion").textContent=message;
  direction.onchange=()=>{
    input.value="";progress("");
    input.accept=direction.value==="pdf"?".docx":".pdf";
    $("#convert-help").textContent={
      docx:"Rebuilds editable lines with position, colour and font estimates. Tables and fonts may shift. Graphics on text pages are omitted. Scans stay as pictures.",
      visual:"Preserves page size, colours, images and spacing. Each page is a picture in Word. Choose Editable text to change the wording.",
      pdf:"Creates an image-based PDF from DOCX. Text won’t be searchable. Fonts, spacing and page breaks may change."
    }[direction.value];
  };
  direction.onchange();
  run.onclick=async()=>{
    const file=input.files[0];
    if(!file?.name.toLowerCase().endsWith(input.accept)) return progress("Choose a "+input.accept+" file first.");
    run.disabled=input.disabled=direction.disabled=true;
    progress("Reading document…");
    try {
      const bytes=new Uint8Array(await file.arrayBuffer());
      const pdf=direction.value==="pdf";
      const {out,note}=pdf?await toPDF(bytes,progress):await toWord(bytes,direction.value==="visual",progress);
      downloadBytes(out,file.name.replace(/\.[^.]+$/,pdf?".pdf":".docx"));
      progress("Download started. "+note);
    }catch(error){console.error(error);progress("Conversion failed. "+error.message);}
    finally {run.disabled=input.disabled=direction.disabled=false;}
  };
})();
