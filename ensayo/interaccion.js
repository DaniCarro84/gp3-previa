'use strict';
const menu = document.querySelector('#menu');
const toggle = document.querySelector('.toggle');
const compact = window.matchMedia('(max-width:800px)');
function showMenu(open) {
  toggle.hidden = !compact.matches;
  menu.hidden = compact.matches && !open;
  toggle.setAttribute('aria-expanded',String(compact.matches && open));
}
showMenu(false);
compact.addEventListener('change',()=>showMenu(false));
toggle.addEventListener('click',()=>showMenu(menu.hidden));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && compact.matches && !menu.hidden){showMenu(false);toggle.focus();}
});
const form = document.querySelector('form[data-service]');
if(form) prepareForm(form);
function prepareForm(form){
  const fields=form.elements, params=new URLSearchParams(location.search);
  const service=fields.servicio, model=fields.modelo, reply=fields.respuesta;
  const result=form.querySelector('.result');
  const allowedOrigins=['Portada','Construcción','Reforma','Energía','Inspiración','Baños','Estudio solar','Contacto','Catálogo de baños','Caso de cocina'];
  const origin=allowedOrigins.includes(params.get('origen'))?params.get('origen'):form.dataset.origin;
  function choose(select,value){if([...select.options].some(o=>o.value===value))select.value=value;}
  choose(service,params.get('servicio'));choose(model,params.get('modelo'));
  function updateFields(){
    const bath=service.value==='Baño', solar=service.value==='Estudio solar';
    form.querySelector('[data-modelo]').hidden=!bath;model.disabled=!bath;
    const stage=!bath && !solar && service.value!=='Consulta general';
    form.querySelector('[data-etapa]').hidden=!stage;fields.etapa.disabled=!stage;
    form.querySelector('[data-preparar]').textContent=bath?'Medidas aproximadas del baño, qué quieres conservar y el estilo que te interesa.':solar?'Localidad, tipo de cubierta y una idea de tu consumo eléctrico.':'Localidad, uso del inmueble y los cambios que tienes en mente. Si tienes planos, anota sus medidas principales.';
    fields.localidad.required=solar || bath;form.querySelector('[data-optional]').hidden=fields.localidad.required;
    const email=fields.canal.value==='correo';
    reply.type=email?'email':'tel';reply.autocomplete=email?'email':'tel';
    form.querySelector('[data-reply]').firstChild.nodeValue=email?'Correo electrónico':'Teléfono';
    reply.setCustomValidity('');
  }
  function validatePhone(){
    const n=reply.value.trim();
    const phoneOk=/^\+?[\d\s().-]+$/.test(n) && n.replace(/\D/g,'').length>=7 && n.replace(/\D/g,'').length<=15;
    reply.setCustomValidity(fields.canal.value==='telefono' && n && !phoneOk?'Escribe un teléfono válido con su prefijo si procede.':'');
  }
  const previous={telefono:'',correo:''};let last=fields.canal.value;
  form.addEventListener('change',e=>{
    if(e.target.name==='canal'){previous[last]=reply.value;last=fields.canal.value;reply.value=previous[last];}
    updateFields();validatePhone();
  });
  form.addEventListener('input',()=>{result.hidden=true;validatePhone();});
  form.querySelector('.fields').disabled=false;updateFields();
  form.addEventListener('submit',e=>{
    e.preventDefault();validatePhone();if(!form.reportValidity())return;
    const name=fields.nombre.value.trim(),place=fields.localidad.value.trim();
    if(!name || (fields.localidad.required && !place)){const field=!name?fields.nombre:fields.localidad;field.setCustomValidity('Escribe un valor.');field.reportValidity();field.addEventListener('input',()=>field.setCustomValidity(''),{once:true});return;}
    const bath=service.value==='Baño', solar=service.value==='Estudio solar';
    const subject=['GP3',solar?'Estudio solar':bath?'Visita de baño':'Consulta general',bath?model.value:'',solar||bath?place:''].filter(Boolean).join(' · ');
    const rows=[['Asunto',subject],['Servicio',service.value],['Origen',origin],['Preferencia',fields.canal.value==='correo'?'Correo electrónico':'Teléfono'],['Contacto',reply.value.trim()]];
    if(bath && model.value)rows.push(['Modelo',model.value]);
    if(!fields.etapa.disabled && fields.etapa.value)rows.push(['Etapa',fields.etapa.value]);
    rows.push(['Nombre',name]);if(place)rows.push(['Localidad',place]);if(fields.mensaje.value.trim())rows.push(['Consulta',fields.mensaje.value.trim()]);
    const head=document.createElement('strong');head.textContent='Prueba completada. Esta solicitud no se ha enviado.';
    result.replaceChildren(head);
    for(const [label,value] of rows){const p=document.createElement('p');p.textContent=label+' · '+value;result.append(p);}
    const next=document.createElement('p');
    next.textContent=bath?'Siguiente paso previsto: concretar medidas, alcance y disponibilidad para la visita.':solar?'Siguiente paso previsto: revisar consumo y cubierta para preparar el estudio.':'Siguiente paso previsto: revisar la actuación y acordar qué información hace falta para valorarla.';
    result.append(next);result.hidden=false;result.focus();
    document.dispatchEvent(new CustomEvent('gp3:prueba',{detail:{accion:'solicitud_simulada',servicio:service.value,origen:origin}}));
  });
}