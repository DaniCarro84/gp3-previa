const $=s=>document.querySelector(s)
const menu=$('#menu'), toggle=$('.toggle'), drop=$('.drop')
function expanded(value){
  toggle.setAttribute('aria-expanded',String(value))
  menu.classList.toggle('open',value)
  if(!value)drop.open=false
}
toggle.addEventListener('click',()=>expanded(!menu.classList.contains('open')))
document.addEventListener('click',e=>{
  if(!drop.contains(e.target))drop.open=false
  if(e.target.closest('a')||!e.target.closest('header'))expanded(false)
})
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return
  if(drop.open){drop.open=false;drop.querySelector('summary').focus()}
  else if(menu.classList.contains('open')){expanded(false);toggle.focus()}
})
document.addEventListener('focusin',e=>{
  if(!e.target.closest('header'))expanded(false)
  if(!drop.contains(e.target))drop.open=false
})
if($('#curva')){
  const lines=[$('#curva').getAttribute('d'),'M0 72Q55 123 90 125T175 125T260 128T330 113C377 106 375 15 417 15S457 55 480 72']
  const notes=[$('#lectura').textContent,'Si consumes al anochecer, primero miraríamos qué usos puedes mover a las horas de sol. Después compararíamos los excedentes con el coste de una batería.']
  const buttons=document.querySelectorAll('[data-mode]')
  buttons.forEach(btn=>btn.addEventListener('click',()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
    $('#curva').setAttribute('d',lines[btn.dataset.mode])
    $('#lectura').textContent=notes[btn.dataset.mode]
  }))
}
const form=$('#consulta')
if(form){
  const recap=$('#resumen')
  form.hidden=false
  const scope=$('#alcance')
  const profiles=[...document.querySelectorAll('[data-profile]')]
  const anchors=['#vivienda','#negocio','#profesionales']
  profiles.forEach(btn=>btn.addEventListener('click',()=>{
    if(location.protocol.startsWith('http'))history.replaceState(null,'',anchors[Number(btn.dataset.profile)])
    profiles.forEach(b=>{
      b.setAttribute('aria-pressed',String(b===btn))
      document.getElementById(b.getAttribute('aria-controls')).hidden=b!==btn
    })
  }))
  function openExample(){
    const target=profiles[anchors.indexOf(location.hash)]
    if(!target)return
    target.click()
    $('#ejemplos').scrollIntoView({behavior:'instant'})
  }
  window.addEventListener('hashchange',openExample)
  if(profiles.length&&anchors.includes(location.hash)) window.addEventListener('load',openExample,{once:true})
  document.querySelectorAll('[data-open]').forEach(btn=>btn.addEventListener('click',()=>{
    const dialog=document.getElementById(btn.dataset.open)
    dialog.showModal()
    dialog.scrollTop=0
  }))
  document.querySelectorAll('a[data-scope]').forEach(a=>a.addEventListener('click',()=>{
    const dialog=a.closest('dialog')
    if(dialog)dialog.close()
    if(a.dataset.interest)$('#interes').value=a.dataset.interest
    if(a.dataset.kind)$('#tipo').value=a.dataset.kind
    scope.value=a.dataset.scope
    recap.hidden=true;form.hidden=false
    requestAnimationFrame(()=>$('#interes').focus({preventScroll:true}))
  }))
  $('.copy').addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText($('#texto').textContent)
      $('#copiado').textContent='Texto copiado.'
    }catch{
      const range=document.createRange()
      range.selectNodeContents($('#texto'))
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      $('#copiado').textContent='Texto seleccionado. Utiliza la opción Copiar de tu dispositivo.'
    }
  })
  form.addEventListener('submit',e=>{
    e.preventDefault()
    const topic=$('#interes').value, town=$('#municipio').value.trim()
    const note=$('#nota').value.trim()
    const prompt={
      'Gestión y seguimiento':'Quiero revisar mi consumo y saber cómo haríais el seguimiento. ¿Qué datos necesitáis?',
      'Cálculo y suministro':'Quiero encargaros el cálculo y la compra de los equipos. ¿Qué necesitáis para preparar la oferta?',
      'Comparar instaladores locales':'Quiero comparar presupuestos de montaje en mi zona y elegir al instalador. ¿Cómo lo organizamos?',
      'Por definir':'¿Qué datos necesitáis para orientar el siguiente paso?',
      'Solo el estudio':'¿Podéis indicarme el alcance, el coste y la entrega del estudio?',
      'Estudio y ejecución':'Quiero que valoréis la mejora y la coordinación del montaje. ¿Qué datos necesitáis?',
      'Ejecución de un proyecto definido':'Ya tengo el proyecto definido. ¿Qué documentación necesitáis para valorar la ejecución?',
      'Gestión de trámites':'¿Qué documentos y fechas debéis revisar para valorar la gestión?'
    }[scope.value]
    const about=topic==='Necesito orientación'?'Necesito orientación para mejorar el consumo de energía.':'Me gustaría consultar sobre '+topic.toLowerCase()+'.'
    const message=['Hola, Green Path.','',about,$('#tipo').value+' en '+town+'.',...(scope.value==='Por definir'?[]:['Alcance solicitado · '+scope.selectedOptions[0].textContent]),...(note?[note]:[]),'',prompt].join('\n')
    $('#copiado').textContent=''
    $('#texto').textContent=message
    $('#email').href='mailto:info@gp3.es?subject='+encodeURIComponent('Green Path · '+topic+' · '+town)+'&body='+encodeURIComponent(message)
    form.hidden=true;recap.hidden=false;recap.querySelector('h3').focus()
  })
  $('.edit').addEventListener('click',()=>{
    form.hidden=false;recap.hidden=true;$('#interes').focus()
  })
}

const scene=document.querySelector('.house')
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{
 const inside=button.dataset.view==='in'
 const file=inside?'corte':'casa', version=inside?'v4':'v3'
 const source=w=>file+'-'+w+'-2026.12.23-'+version+'.webp'
 scene.srcset=source(1024)+' 1024w, '+source(1860)+' 1860w'
 scene.src=source(1860)
 scene.alt=inside?'Sección de una vivienda con suelo radiante y ventilación con recuperación de calor':'Casa con placas solares, bomba de calor y cargador de coche eléctrico'
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
 document.querySelector('#inside').hidden=!inside
 document.querySelector('#outside').hidden=inside
}))
