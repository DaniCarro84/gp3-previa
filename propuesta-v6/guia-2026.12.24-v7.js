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
  const contactField=$('#respuesta')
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
  document.querySelectorAll('a[data-scope], a[data-interest]').forEach(a=>a.addEventListener('click',()=>{
    const dialog=a.closest('dialog')
    if(dialog)dialog.close()
    if(a.dataset.interest)$('#interes').value=a.dataset.interest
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
  const requiredText = [...form.querySelectorAll('input[required], textarea[required]')]
  const photoNote = $('#recordatorio-foto')
  const validContact = value => {
    const digits = value.replace(/\D/g,'').length
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ||
      (/^\+?[0-9 ().-]+$/.test(value) && digits >= 8 && digits <= 15)
  }
  form.addEventListener('input', event => event.target.setCustomValidity?.(''))
  form.addEventListener('submit', event => {
    event.preventDefault()
    requiredText.forEach(field => field.setCustomValidity(field.value.trim() ? '' : 'Completa este campo.'))
    const reply = contactField.value.trim()
    if (reply && !validContact(reply)) contactField.setCustomValidity('Escribe un teléfono o correo válido.')
    if (!form.reportValidity()) return

    const topic = $('#interes').value
    const town = $('#municipio').value.trim()
    const request = $('#nota').value.trim()
    const name = $('#nombre').value.trim()
    const photo = $('#foto').files[0]
    const message = [
      'Hola, Green Path.', '',
      'Servicio: ' + topic,
      'Municipio: ' + town, '',
      request, '',
      name, reply,
    ].join('\n')
    photoNote.hidden = !photo
    photoNote.textContent = photo ? 'Al abrir el correo puedes adjuntar la foto que has elegido: ' + photo.name : ''
    $('#copiado').textContent = ''
    $('#texto').textContent = message
    $('#email').href = 'mailto:info@gp3.es?subject=' + encodeURIComponent('Consulta Green Path · ' + topic + ' · ' + town) + '&body=' + encodeURIComponent(message)
    form.hidden = true
    recap.hidden = false
    recap.querySelector('h3').focus()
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
