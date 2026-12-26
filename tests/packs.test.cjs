const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const catalogue=JSON.parse(fs.readFileSync('packs.json','utf8'));
const active=catalogue.filter(p=>p.active);
const makeNode=()=>({value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,files:[],dataset:{},style:{},classList:{toggle(){},remove(){}},events:{},addEventListener(e,f){this.events[e]=f},querySelector(){return null},setAttribute(){},scrollIntoView(){},focus(){},setCustomValidity(){},checkValidity(){return true}});
test('catalogue agrees with generated browser data and both public pack grids',()=>{
 const context={window:{}};vm.runInNewContext(fs.readFileSync('packs.js','utf8'),context);
 assert.deepEqual(JSON.parse(JSON.stringify(Object.values(context.window.MLH_PACKS))),active);
 for(const file of ['index.html','web/index.html']){
  const html=fs.readFileSync(file,'utf8');
  for(const p of active){
   assert.match(html,new RegExp(`data-wizard-pack="${p.id}"><b>${p.name}</b>`));
   assert.match(html, /PDF à colorier <b>79 DH<\/b>/);
   assert.match(html, /PDF en couleur <b>119 DH<\/b>/);
  }
  assert.doesNotMatch(html,/data-(?:wizard-)?pack="[2-5]"/);
  assert.match(html,/Envoi numérique du PDF/);
 }
});
for(const style of ['coloring','colored'])for(const offer of active)test(`${offer.name} ${style}: selection, preview payload, summary and WhatsApp`,async()=>{
 const ids=new Map();const get=id=>{if(!ids.has(id))ids.set(id,makeNode());return ids.get(id)};
 const packButtons=catalogue.map(p=>Object.assign(makeNode(),{dataset:{pack:p.id}}));
 const choices=catalogue.map(p=>Object.assign(makeNode(),{dataset:{wizardPack:p.id}}));
 const themes=['Science','Nature'].map(t=>Object.assign(makeNode(),{dataset:{theme:t}}));
 const next=[1,2,3].map(i=>Object.assign(makeNode(),{closest:()=>({dataset:{step:i}})}));
 let payload,url;
 const document={documentElement:{lang:'fr'},getElementById:get,querySelectorAll:s=>({'.wizard-card':[makeNode(),makeNode(),makeNode(),makeNode()],'.steps-labels span':[], '[data-pack]':packButtons,'[data-wizard-pack]':choices,'.choice':choices,'.next':next,'.back':[],'.theme-choice-grid button':themes}[s]||[]),addEventListener(e,fn){if(e==='DOMContentLoaded')fn()}};
 const window={MLH_PACKS:Object.fromEntries(active.map(p=>[p.id,p])),matchMedia:()=>({matches:true}),generateStoryPreview:async p=>{payload=p;return true},open:u=>{url=u}};
 vm.runInNewContext(fs.readFileSync('script.js','utf8').split('\n')[0],{window,document,alert:m=>assert.fail(m)});
 packButtons[offer.id-1].events.click();
 assert.equal(get('summaryPack').textContent,offer.name);
 assert.equal(get('bookStyle').disabled,false);
 get('bookStyle').value=style;
 get('bookStyle').events.change();
 assert.equal(get('bookStyle').value,style);
 const selectedPrice=offer.style_prices[style];
 assert.equal(get('summaryPrice').textContent,`${selectedPrice} DH`);
 // Switching versions must recalculate in both directions, including a return.
 get('bookStyle').value=style==='colored'?'coloring':'colored';
 get('bookStyle').events.change();
 assert.equal(get('summaryPrice').textContent,`${offer.style_prices[get('bookStyle').value]} DH`);
 get('bookStyle').value=style;
 get('bookStyle').events.change();
 assert.equal(get('summaryContents').textContent,offer.contents);
 await next[0].events.click();
 for(const [id,value] of Object.entries({childName:'Adam',childAge:'7 ans',language:'Français',childGender:'boy',parentPhone:'0612345678'}))get(id).value=value;
 get('childPhoto').files=[{}];
 await next[1].events.click();
 for(let i=0;i<offer.theme_count;i++)themes[i].events.click();
 await next[2].events.click();
 assert.equal(payload.pack,offer.id);
 assert.equal(payload.themes.length,offer.theme_count);
 assert.equal(payload.bookStyle,style);
 get('orderButton').events.click();
 const message=decodeURIComponent(url);
 assert.ok(message.includes(offer.contents));
 assert.ok(message.includes(`${selectedPrice} DH`));
 assert.match(message,/envoi numérique du PDF/);
 assert.ok(message.includes(style==='colored'?'Histoire déjà en couleur':'Histoire à colorier'));
});

test('only Digital is on sale, both PDF styles are available and historical printed packs are preserved',()=>{
 assert.deepEqual(active.map(p=>p.id),[1]);
 assert.deepEqual(catalogue[0].available_styles,['coloring','colored']);
 assert.deepEqual(catalogue[0].style_prices,{coloring:79,colored:119});
 assert.deepEqual(catalogue[0].styles,['coloring']);
 assert.match(catalogue[0].contents,/colorier/);
 for(const id of [2,3]){
  const pack=catalogue.find(p=>p.id===id);
  assert.equal(pack.pdf_included,false);
  assert.doesNotMatch(pack.contents,/PDF/);
 }
 for(const id of [1,4,5])assert.equal(catalogue.find(p=>p.id===id).pdf_included,true);
});
