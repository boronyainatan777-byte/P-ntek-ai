const form=document.getElementById('chatForm');
const input=document.getElementById('prompt');
const messages=document.getElementById('messages');
function add(text,kind){const el=document.createElement('div');el.className='bubble '+kind;el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight}
function submit(text){const value=(text||'').trim();if(!value)return;add(value,'user');input.value='';setTimeout(()=>add('Ezt a kérést megkaptam. A valódi AI-motor csatlakoztatása a következő fejlesztési lépés; ez a prototípus még nem küld üzenetet és nem fér hozzá a telefonod alkalmazásaihoz.','assistant'),250)}
form.addEventListener('submit',e=>{e.preventDefault();submit(input.value)});
document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>submit(b.dataset.prompt)));
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}