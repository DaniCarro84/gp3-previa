'use strict';
(() => {
 const key='gp3-documentos-ensayo';
 const lab=['localhost','127.0.0.1','[::1]'].includes(location.hostname) && !!document.querySelector('meta[name="gp3-laboratorio"]');
 const endpoint='/__gp3_prueba/'; const maxSize=5*1024*1024, maxCount=3;
 function publicTicket(){try{return JSON.parse(sessionStorage.getItem(key)||'null');}catch{return null;}}
 async function api(route,payload){
   const res=await fetch(endpoint+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',credentials:'same-origin'});
   if(!res.ok)throw new Error('El enlace no está disponible. Vuelve al resumen de tu solicitud.');
   return res.json();
 }
 document.addEventListener('gp3:prueba',async e=>{
   const parent=document.querySelector('form .result');if(!parent)return;
   const service=e.detail.servicio;
   try{
     let token;
     if(lab){token=(await api('crear',{service})).token;}
     else{token=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');sessionStorage.setItem(key,JSON.stringify({token,service,until:Date.now()+30*60*1000}));}
     const more=document.createElement('p');more.textContent=lab?'Puedes aportar documentación con este enlace de un solo uso.':'Prueba el segundo paso con un archivo de ejemplo. El enlace funciona en esta pestaña durante 30 minutos.';
     const a=document.createElement('a');a.className='btn dark';a.href='../aportar-documentos/#'+token;a.textContent='Preparar fotos o documentos';parent.append(more,a);
   }catch{const notice=document.createElement('p');notice.textContent='No se pudo preparar el enlace en esta sesión.';parent.append(notice);}
 });
 const pane=document.getElementById('adjuntos');if(!pane)return;
 window.addEventListener('hashchange',()=>location.reload());
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
 const unavailable=document.getElementById('sin-acceso'), status=document.getElementById('aviso-doc');
 const input=document.getElementById('ficheros'),list=document.getElementById('lista'),finish=document.getElementById('terminar');
 const token=location.hash.slice(1);let files=[],active=false,busy=false;
 async function ticket(){
   if(!/^[0-9a-f]{48}$/.test(token))return null;
   if(lab)return api('consultar',{token});
   const t=publicTicket();return t?.token===token && t.until>Date.now()?t:null;
 }
 function render(){
   list.replaceChildren();
   files.forEach((f,i)=>{const li=document.createElement('li'),del=document.createElement('button');li.append(document.createTextNode(f.name+' · '+Math.max(1,Math.ceil(f.size/1024))+' KB '));del.type='button';del.textContent='Quitar';del.ariaLabel='Quitar '+f.name;del.addEventListener('click',()=>{files.splice(i,1);render();});li.append(del);list.append(li);});finish.disabled=files.length===0||!active||busy;
 }
 async function enable(){
   let t;try{t=await ticket();}catch{return;}
   if(!t)return;active=true;unavailable.hidden=true;pane.hidden=false;
   document.getElementById('para-servicio').textContent='Documentación · '+t.service;
   pane.querySelector('[data-lista]').textContent=t.service==='Estudio solar'?'Una factura eléctrica y, si dispones de ella, una foto de la cubierta.':'Fotos del espacio y un croquis o plano con las medidas que conozcas.';
   document.getElementById('modo').textContent=lab?'Entorno privado de ensayo. Utiliza archivos de prueba.':'Demostración en este navegador. Los archivos se revisan en esta pestaña y no se envían a Green Path.';
 }
 async function accepted(f){
   const ext=f.name.split('.').pop().toLowerCase(),a=new Uint8Array(await f.slice(0,8).arrayBuffer());
   return f.size>0&&f.size<=maxSize&&((ext==='pdf'&&[37,80,68,70,45].every((v,i)=>a[i]===v))||(['jpg','jpeg'].includes(ext)&&a[0]===255&&a[1]===216&&a[2]===255)||(ext==='png'&&[137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v)));
 }
 async function add(newFiles){
   if(!active||busy)return;
   if(files.length+newFiles.length>maxCount){status.textContent='Puedes añadir un máximo de tres archivos.';return;}
   if(!(await Promise.all(newFiles.map(accepted))).every(Boolean)){status.textContent='Comprueba el formato y el tamaño. Usa un PDF, JPG o PNG válido de hasta 5 MB.';return;}
   files.push(...newFiles);status.textContent='';render();
 }
 input.addEventListener('change',async()=>{const selected=[...input.files];input.value='';await add(selected);});
 document.getElementById('ejemplo').addEventListener('click',()=>{const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kGQAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));add([new File([bytes],'ejemplo.png',{type:'image/png'})]);});
 const encode=f=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(f);});
 finish.addEventListener('click',async()=>{
   if(!active||busy||!files.length)return;busy=true;finish.disabled=true;
   try{
     if(!(await ticket()))throw new Error('El enlace ha caducado o ya se ha usado.');
     const count=files.length;
     if(lab){const docs=await Promise.all(files.map(async f=>({name:f.name,data:await encode(f)})));await api('recibir',{token,docs});}
     else sessionStorage.removeItem(key);
     active=false;files=[];list.replaceChildren();pane.hidden=true;history.replaceState(null,'',location.pathname);
     status.textContent=lab?'Recepción de prueba completada. Archivos recibidos: '+count+'. El enlace se ha cerrado.':'Prueba completada con '+count+' archivo(s). No se han enviado documentos. El enlace se ha cerrado.';
     status.tabIndex=-1;status.focus();
   }catch(e){status.textContent=e.message;}finally{busy=false;render();}
 });
 enable();
})();