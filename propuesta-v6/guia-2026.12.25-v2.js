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

;(() => {
  const fire = accion => window.dispatchEvent(new CustomEvent('gp:accion',{detail:{accion}}))
  document.addEventListener('click',e => {
    const a=e.target.closest('a[href^="tel:"],a[href^="mailto:"]')
    if(a) fire(a.href.startsWith('tel:')?'telefono':'correo')
    if(e.target.closest('.copy')) fire('intencion_copiar')
    if(e.target.closest('#orientador-consulta')) fire('orientacion')
  })
  const f=$('#consulta'), foto=$('#foto'), res=$('#resumen'), texto=$('#texto'), record=$('#recordatorio-foto')
  if(!f || !foto || !res || !texto || !record) return
  const b=document.createElement('button')
  b.type='button'
  b.className='btn dark'
  b.textContent='Compartir texto y foto'
  b.hidden=true
  record.after(b)
  const data=()=>({files:[foto.files[0]],text:texto.textContent})
  f.addEventListener('submit',()=>{
    b.hidden=true
    if(!f.hidden || res.hidden) return
    fire('consulta_valida')
    const file=foto.files[0]
    if(!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>8*1024*1024) return
    try {
      if(navigator.share && navigator.canShare?.(data())) {
        b.hidden=false
        record.textContent='Para incluir la foto, elige tu aplicación de correo en Compartir y escribe info@gp3.es como destinatario. Con «Abrir mi correo» tendrás que adjuntarla a mano.'
      }
    } catch {}
  })
  b.addEventListener('click', async()=>{
    if(!foto.files[0]) return
    try {
      fire('abrir_compartir')
      await navigator.share(data())
    } catch(e) {
      if(e.name!=='AbortError') record.textContent='No se pudo compartir. Abre tu correo y adjunta la foto manualmente.'
    }
  })

  const draft=document.createElement('button')
  draft.type='button'
  draft.className='btn dark'
  draft.textContent='Guardar borrador con foto'
  draft.hidden=true
  b.after(draft)
  f.addEventListener('submit',()=>{
    const x=foto.files?.[0]
    draft.hidden=!f.hidden || !b.hidden || !x || !x.size || !['image/jpeg','image/png','image/webp'].includes(x.type) || x.size>8388608
    if(!draft.hidden) record.textContent='El borrador .eml guarda tu consulta y la foto en este dispositivo. Ábrelo en un programa de correo compatible para enviarlo. Si pulsas «Abrir mi correo», adjunta la foto a mano.'
  })
  draft.addEventListener('click',async()=>{
    const x=foto.files?.[0]
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[x?.type]
    if(!ext || !x.size || x.size>8388608 || draft.disabled) return
    draft.disabled=true
    try {
      const encode=bytes=>{
        const lines=[]
        for(let i=0;i<bytes.length;i+=57) lines.push(btoa(String.fromCharCode(...bytes.subarray(i,i+57))))
        return lines.join('\r\n')
      }
      const boundary='gp_mixed_20261225'
      const body=texto.textContent.replace(/\r?\n/g,'\r\n')
      const fileBytes=new Uint8Array(await x.arrayBuffer())
      const eml=[
        'To: info@gp3.es','Subject: Consulta Green Path','X-Unsent: 1','MIME-Version: 1.0',
        'Content-Type: multipart/mixed; boundary="'+boundary+'"','',
        '--'+boundary,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
        encode(new TextEncoder().encode(body)),'--'+boundary,
        'Content-Type: '+x.type+'; name="foto.'+ext+'"',
        'Content-Disposition: attachment; filename="foto.'+ext+'"',
        'Content-Transfer-Encoding: base64','',encode(fileBytes),'--'+boundary+'--',''
      ].join('\r\n')
      const url=URL.createObjectURL(new Blob([eml],{type:'message/rfc822'}))
      const link=document.createElement('a')
      link.href=url
      link.download='consulta-green-path.eml'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
      record.textContent='Abre el archivo .eml con un programa compatible. Contiene tus datos y la foto. Aún tienes que enviarlo.'
    } catch {
      record.textContent='No se pudo preparar el archivo. Abre tu correo y adjunta la foto manualmente.'
    } finally {draft.disabled=false}
  })
})()

;(() => {
  const box = document.querySelector('#orientador')
  if (!box) return
  const tipo = box.querySelector('#orientador-tipo')
  const tema = box.querySelector('#orientador-tema')
  const texto = box.querySelector('#orientador-resultado')
  const enlace = box.querySelector('#orientador-enlace')
  const casos = {
    vivienda: {
      factura: ['Compara los kWh de dos meses parecidos. Si el consumo apenas cambia pero pagas más, revisa el precio del kWh y la potencia contratada.', 'Factura de luz', './factura-de-luz/'],
      calefaccion: ['Anota qué caldera tienes, cuánto combustible usaste el último invierno y si calientas con radiadores o suelo radiante.', 'Cambio de caldera', './cambio-caldera-aerotermia/'],
      solar: ['Mira en la curva de consumo cuánta electricidad utilizas en horas de sol. Ese dato ayuda a dimensionar la instalación.', 'Placas solares', './placas-solares/'],
      obra: ['Antes de cerrar los techos, sitúa en un plano los equipos, los conductos y los puntos de agua. Es el momento de revisar si caben.', 'Instalaciones para obra nueva', './construccion/']
    },
    negocio: {
      factura: ['Compara el consumo en horario de apertura y de cierre. Anota qué equipos deben seguir encendidos por la noche.', 'Gestión energética', './gestion-energetica/'],
      calefaccion: ['Cruza los horarios de encendido con la ocupación de cada zona. Anota dónde cuesta alcanzar la temperatura deseada.', 'Mantenimiento de instalaciones', './mantenimiento/'],
      solar: ['Compara la producción solar prevista con tus horarios de trabajo y días de cierre. Antes de valorar una batería, comprueba cuándo sobraría energía.', 'Baterías y autoconsumo', './baterias/'],
      obra: ['Prepara el plano del local y una lista de equipos con sus potencias y horarios. Así se puede estudiar qué instalaciones necesita la actividad.', 'Proyectos de instalaciones', './proyectos-instalaciones/']
    }
  }
  let anterior = ''
  function actualizar() {
    const [mensaje, servicio, url] = casos[tipo.value][tema.value]
    texto.textContent = mensaje
    enlace.href = url
    enlace.textContent = servicio + ' →'
    box.dataset.servicio = servicio
  }
  box.querySelector('#orientador-consulta').addEventListener('click', () => {
    const form = document.querySelector('#consulta')
    const resumen = document.querySelector('#resumen')
    const servicio = document.querySelector('#interes')
    const nota = document.querySelector('#nota')
    form.hidden = false
    resumen.hidden = true
    servicio.value = box.dataset.servicio
    if (!nota.value.trim() || nota.value === anterior) {
      anterior = 'Quiero revisar ' + tema.selectedOptions[0].text.toLowerCase() + ' en ' + tipo.selectedOptions[0].text.toLowerCase() + '.'
      nota.value = anterior
      nota.setCustomValidity('')
    }
    document.querySelector('#municipio').focus()
  })
  tipo.addEventListener('change', actualizar)
  tema.addEventListener('change', actualizar)
  actualizar()
  box.hidden = false
})()
