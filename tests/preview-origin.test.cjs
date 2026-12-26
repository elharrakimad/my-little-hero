const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');

test('local file preview gives a useful message without a billable API request', async()=>{
  const node={setAttribute(){}};
  const alerts=[];
  const window={location:{protocol:'file:'}};
  const document={
    addEventListener:(_,handler)=>handler(),
    getElementById:()=>node,
    documentElement:{lang:'fr'},
  };
  vm.runInNewContext(fs.readFileSync('preview.js','utf8'),{
    window,document,alert:message=>alerts.push(message),
    fetch:()=>assert.fail('file previews must not call the API'),
    FormData:class {constructor(){assert.fail('must stop before constructing a request');}},
  });
  const result=await window.generateStoryPreview({name:'Test',age:7,gender:'girl',themes:['Science'],photoFile:{}});
  assert.equal(result,false);
  assert.match(alerts[0],/https:\/\/my-little-hero.online/);
  document.documentElement.lang='ar';
  await window.generateStoryPreview({});
  assert.match(alerts[1],/افتح الموقع/);
});

test('preview request includes parent contact and the custom description', async()=>{
  const node={setAttribute(){},removeAttribute(){}};
  const fields=new Map();
  const window={location:{protocol:'https:'}};
  const document={addEventListener:(_,fn)=>fn(),getElementById:()=>node,
    querySelector:()=>null,documentElement:{lang:'fr'}};
  let requested=false;
  vm.runInNewContext(fs.readFileSync('preview.js','utf8'),{
    window,document,alert(){},console:{error(){}},
    FormData:class {append(k,v){fields.set(k,v);}},
    fetch:async()=>{requested=true;return {ok:false,json:async()=>({detail:'Test: no generation'})};},
  });
  await window.generateStoryPreview({name:'Test',age:7,gender:'girl',themes:['✨ Mon propre thème'],
    photoFile:{},parentPhone:'+212612345678',parentEmail:'',customTheme:'Un jardin magique',bookStyle:'colored'});
  assert.equal(requested,true);
  assert.equal(fields.get('parent_phone'),'+212612345678');
  assert.equal(fields.get('parent_email'),'');
  assert.equal(fields.get('custom_theme'),'Un jardin magique');
  assert.equal(fields.get('book_style'),'colored');
  requested=false;
  await window.generateStoryPreview({name:'Test',age:7,gender:'girl',themes:['Science'],photoFile:{},parentPhone:''});
  assert.equal(requested,false);
});

test('waiting message is visible throughout the request in French and Arabic then clears', async()=>{
  for(const lang of ['fr','ar']){
    const node={setAttribute(){},removeAttribute(){}};
    const wait={hidden:true,textContent:''};
    const button={disabled:false,textContent:'Commencer mon histoire →'};
    let finish;
    const document={addEventListener:(_,fn)=>fn(),documentElement:{lang},
      getElementById:id=>id==='generationWait'?wait:node,querySelector:()=>button};
    const window={location:{protocol:'https:'}};
    vm.runInNewContext(fs.readFileSync('preview.js','utf8'),{window,document,alert(){},console:{error(){}},
      FormData:class {append(){}},fetch:()=>new Promise(resolve=>{finish=resolve;})});
    const pending=window.generateStoryPreview({name:'Test',age:'16 ans',gender:'boy',themes:['Science'],photoFile:{},parentPhone:'0612345678'});
    assert.equal(wait.hidden,false);
    assert.equal(button.disabled,true);
    assert.match(wait.textContent,lang==='fr'?/Merci de patienter/:/شكرًا على صبركم/);
    finish({ok:false,json:async()=>({detail:'Simulated failure without generation'})});
    await pending;
    assert.equal(wait.hidden,true);
    assert.equal(button.disabled,false);
    assert.equal(button.textContent,'Commencer mon histoire →');
  }
});

test('server quote must match the selected offer before WhatsApp is enabled', async()=>{
 for(const quotedPrice of [249,179]){
  const button={disabled:false,setAttribute(){},removeAttribute(){}};
  const node={hidden:false,innerHTML:'',textContent:'',appendChild(){},setAttribute(){}};
  const window={location:{protocol:'https:'},MLH_PACKS:{4:{price:249}}};
  const document={addEventListener:(_,fn)=>fn(),documentElement:{lang:'fr'},
   getElementById:id=>id==='orderButton'?button:node,querySelector:()=>null,
   createElement:()=>({appendChild(){}})};
  vm.runInNewContext(fs.readFileSync('preview.js','utf8'),{window,document,alert(){},console:{error(){}},
   FormData:class {append(){}},fetch:async()=>({ok:true,json:async()=>({pack_id:4,total_price:quotedPrice,order_ref:'MLH-TEST',covers:[{title:'Science',cover_data_url:'data:image/png;base64,dGVzdA=='}]})})});
  const ok=await window.generateStoryPreview({pack:4,name:'Test',age:7,gender:'boy',themes:['Science','Nature'],photoFile:{},parentPhone:'0612345678'});
  assert.equal(ok,quotedPrice===249);
  assert.equal(button.disabled,quotedPrice!==249);
  assert.equal(window.MLH_ORDER_REF,quotedPrice===249?'MLH-TEST':'');
 }
});

test('digital quote is verified against the selected version before WhatsApp is enabled', async()=>{
 for(const [style, quotedPrice, expected] of [['coloring',79,true],['colored',119,true],['colored',79,false],['coloring',119,false]]){
  const button={disabled:false,setAttribute(){},removeAttribute(){}};
  const node={hidden:false,innerHTML:'',textContent:'',appendChild(){},setAttribute(){}};
  const window={location:{protocol:'https:'},MLH_PACKS:{1:{price:79,style_prices:{coloring:79,colored:119}}}};
  const document={addEventListener:(_,fn)=>fn(),documentElement:{lang:'fr'},
   getElementById:id=>id==='orderButton'?button:node,querySelector:()=>null,
   createElement:()=>({appendChild(){}})};
  vm.runInNewContext(fs.readFileSync('preview.js','utf8'),{window,document,alert(){},console:{error(){}},
   FormData:class {append(){}},fetch:async()=>({ok:true,json:async()=>({pack_id:1,total_price:quotedPrice,order_ref:'MLH-TEST',covers:[{title:'Science',cover_data_url:'data:image/png;base64,dGVzdA=='}]})})});
  const ok=await window.generateStoryPreview({pack:1,bookStyle:style,name:'Test',age:7,gender:'boy',themes:['Science'],photoFile:{},parentPhone:'0612345678'});
  assert.equal(ok,expected);
  assert.equal(button.disabled,!expected);
  assert.equal(window.MLH_ORDER_REF,expected?'MLH-TEST':'');
 }
});
