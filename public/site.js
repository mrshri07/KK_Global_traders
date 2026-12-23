(function(){
var grid=document.getElementById('pgrid');
if(grid){
var cards=[].slice.call(grid.querySelectorAll('.pcard'));
cards.forEach(function(c,i){c.dataset.i=i;c.dataset.q=c.textContent.toLowerCase().replace(/\s+/g,' ');c.dataset.n=c.querySelector('h3').textContent.toLowerCase()});
var q=document.getElementById('fq'),so=document.getElementById('fsort'),none=document.getElementById('noprod');
var run=function(){
var term=q.value.trim().toLowerCase(),n=0,l=cards.slice();
l.sort(function(a,b){if(so.value==='az')return a.dataset.n<b.dataset.n?-1:1;if(so.value==='za')return a.dataset.n<b.dataset.n?1:-1;return a.dataset.i-b.dataset.i});
l.forEach(function(c){grid.appendChild(c);var ok=!term||c.dataset.q.indexOf(term)>-1;c.hidden=!ok;if(ok)n++});
none.hidden=n>0};
q.addEventListener('input',run);so.addEventListener('change',run);
document.getElementById('freset').addEventListener('click',function(){q.value='';so.value='';run()});
}
var cs=document.getElementById('fcat');
if(cs){cs.addEventListener('change',function(){if(cs.value)location.href=cs.value})}
var f=document.getElementById('f');
if(f){
var m=document.querySelector('textarea[name=msg]');
try{var pr=new URLSearchParams(location.search).get('product');if(pr&&m&&!m.value){m.value='Product: '+pr+'\nQuantity: \nDestination country: '}}catch(e){}
document.querySelectorAll('[data-quote]').forEach(function(a){a.addEventListener('click',function(){if(m){m.value=(m.value?m.value+'\n':'')+'Product: '+a.getAttribute('data-quote')+'\nQuantity: \nDestination country: '}})});
f.addEventListener('submit',function(e){
e.preventDefault();
var d=new FormData(f),o={},msg=document.getElementById('msg'),btn=f.querySelector('button[type=submit],button:not([type])');
d.forEach(function(v,k){o[k]=v});
if(btn)btn.disabled=true;msg.textContent='Sending...';
fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)})
.then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||'failed');return j})})
.then(function(){f.reset();msg.textContent='Thank you! We have received your enquiry and will reply shortly.';if(btn)btn.disabled=false})
.catch(function(er){if(btn)btn.disabled=false;msg.textContent=(er.message&&er.message!=='failed'&&er.message.indexOf('fetch')<0?er.message+' ':'')+'Could not send. Please email or WhatsApp us instead.'});
});
var pm=document.getElementById('pdmain');

}
})();

(function(){var m=document.getElementById('pdmain');if(!m)return;document.querySelectorAll('.pdt button').forEach(function(b){b.addEventListener('click',function(){m.src=b.dataset.src})})})();
