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
  if(e.key!=='Escape')return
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
const form=$('#consulta'), recap=$('#resumen')
form.hidden=false
form.addEventListener('submit',e=>{
  e.preventDefault()
  const topic=$('#interes').value, town=$('#municipio').value.trim()
  const note=$('#nota').value.trim()
  const message=['Hola, Green Path.','Me gustaría consultar con vosotros este proyecto.','',topic,$('#tipo').value+' en '+town,note,'','¿Podéis indicarme el siguiente paso y el coste del estudio?'].join('\n')
  $('#texto').textContent=message
  $('#email').href='mailto:info@gp3.es?subject='+encodeURIComponent('Green Path · '+topic+' · '+town)+'&body='+encodeURIComponent(message)
  form.hidden=true;recap.hidden=false;recap.querySelector('h3').focus()
})
$('.edit').addEventListener('click',()=>{
  form.hidden=false;recap.hidden=true;$('#interes').focus()
})
