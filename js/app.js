(function(){
'use strict';
const $=id=>document.getElementById(id);
const core=window.QrSafetyCore;
const prefsKey='qrSafetyPrefs.v1', historyKey='qrSafetyHistory.v1';
let prefs={lang:'zh-Hant',mode:'general',font:'normal',theme:'light',motion:false,history:false,focus:false,adClosed:false,entitlement:'free'};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(prefsKey)||'{}'));}catch(e){}
let current=null,revealed=false,batchResults=[],stream=null,scanTimer=null,detector=null,installPrompt=null,lastQr=null;
const t=k=>(window.QrSafetyI18n[prefs.lang]||window.QrSafetyI18n['zh-Hant'])[k]||window.QrSafetyI18n['zh-Hant'][k]||k;
function savePrefs(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs));}catch(e){}}
function applyPrefs(){
  document.documentElement.lang=prefs.lang;
  document.documentElement.dataset.font=prefs.font;
  document.documentElement.dataset.theme=prefs.theme;
  document.documentElement.dataset.motion=prefs.motion?'reduce':'auto';
  document.body.dataset.mode=prefs.mode;
  $('langSelect').value=prefs.lang;$('fontSelect').value=prefs.font;$('themeSelect').value=prefs.theme;$('motionToggle').checked=!!prefs.motion;$('historyToggle').checked=!!prefs.history;$('focusToggle').checked=!!prefs.focus;$('entitlementSelect').value=prefs.entitlement||'free';updateAdVisibility();
  $('modeGeneral').classList.toggle('active',prefs.mode==='general');$('modeAdvanced').classList.toggle('active',prefs.mode==='advanced');
  document.title=t('appName');
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n);});
  $('pasteInput').placeholder=t('pastePlaceholder');$('batchInput').placeholder=t('batchPlaceholder');
  $('rulesVersion').textContent=core.RULES_VERSION;
  updateNet();renderPayloadFields();renderHistory();
  if(current)renderResult(current,false);
}
function updateNet(){$('netStatus').textContent=navigator.onLine?t('online'):t('offline');}
window.addEventListener('online',updateNet);window.addEventListener('offline',updateNet);
$('langSelect').addEventListener('change',e=>{prefs.lang=e.target.value;savePrefs();applyPrefs();});
$('fontSelect').addEventListener('change',e=>{prefs.font=e.target.value;savePrefs();applyPrefs();});
$('themeSelect').addEventListener('change',e=>{prefs.theme=e.target.value;savePrefs();applyPrefs();});
$('motionToggle').addEventListener('change',e=>{prefs.motion=e.target.checked;savePrefs();applyPrefs();});
function updateAdVisibility(){
  const hide=prefs.adClosed||prefs.entitlement==='paid-demo'||prefs.focus||prefs.motion||prefs.font==='xlarge'||prefs.font==='large'||prefs.theme==='contrast';
  $('adSlot').classList.toggle('hidden',!!hide);
}
$('focusToggle').addEventListener('change',e=>{prefs.focus=e.target.checked;savePrefs();applyPrefs();});
$('entitlementSelect').addEventListener('change',e=>{prefs.entitlement=e.target.value;savePrefs();applyPrefs();});
$('adCloseBtn').addEventListener('click',()=>{prefs.adClosed=true;savePrefs();updateAdVisibility();});
$('modeGeneral').addEventListener('click',()=>{prefs.mode='general';savePrefs();applyPrefs();});
$('modeAdvanced').addEventListener('click',()=>{prefs.mode='advanced';savePrefs();applyPrefs();});

function showResult(raw,source){
  current=core.analyze(raw);revealed=false;
  renderResult(current,true);
  if(prefs.history)saveHistory(current);
  return current;
}
function renderResult(r,scroll){
  $('resultCard').classList.remove('hidden');
  $('resultType').textContent=t('type_'+r.type.replace('-','_'))||r.type;
  const banner=$('levelBanner');
  banner.className='level-banner level-'+r.level;
  $('levelIcon').textContent=r.level==='clear'?'✓':(r.level==='danger'?'✕':'!');
  $('levelTitle').textContent=t(r.level==='clear'?'levelClear':r.level==='danger'?'levelDanger':'levelCaution');
  $('levelNote').textContent=t(r.level==='clear'?'levelClearNote':r.level==='danger'?'levelDangerNote':'levelCautionNote');
  $('domainBlock').classList.toggle('hidden',!r.registrableDomain);
  $('realDomain').textContent=r.registrableDomain||'';
  $('subdomainLine').textContent=r.subdomain?('subdomain: '+r.subdomain):'';
  const list=$('findingList');list.innerHTML='';
  if(!r.findings.length){const li=document.createElement('li');li.className='low';li.textContent=t('levelClearNote');list.appendChild(li);}
  r.findings.forEach(f=>{const li=document.createElement('li');li.className=f.severity;li.textContent=t('finding_'+f.code);list.appendChild(li);});
  $('fullContent').textContent=revealed?r.raw:r.displayContent;
  const sensitive=r.raw!==r.displayContent;
  $('revealBtn').classList.toggle('hidden',!sensitive);
  $('revealBtn').textContent=t(revealed?'hide':'reveal');
  const parts=$('urlParts');parts.innerHTML='';
  if(r.urlParts){
    [['scheme',r.urlParts.scheme],['host',r.urlParts.host],['subdomain',r.subdomain||t('none')],['realDomain',r.registrableDomain],['port',r.urlParts.port],['path',r.urlParts.path],['query',r.urlParts.query||t('none')],['fragment',r.urlParts.fragment||t('none')]].forEach(([k,v])=>{
      const dt=document.createElement('dt');dt.textContent=t(k);const dd=document.createElement('dd');dd.textContent=v;parts.append(dt,dd);
    });
  }
  $('urlBreakdown').classList.toggle('hidden',!r.urlParts);
  const open=$('openBtn');
  open.classList.toggle('hidden',!r.canOpen);
  open.textContent=t(r.level==='clear'?'openLink':'openAnyway');
  $('scameterBtn').classList.toggle('hidden',r.type!=='url');
  $('resultMessage').textContent=t('resultReady');
  if(scroll)$('resultCard').scrollIntoView({behavior:prefs.motion?'auto':'smooth',block:'start'});
}
$('checkBtn').addEventListener('click',()=>showResult($('pasteInput').value,'paste'));
$('clearPasteBtn').addEventListener('click',()=>{$('pasteInput').value='';$('pasteInput').focus();});
$('exampleBtn').addEventListener('click',()=>{$('pasteInput').value='https://hsbc.com.hk.secure-login.example.xyz/verify?redirect=https%3A%2F%2Fevil.example%2Flogin';showResult($('pasteInput').value,'example');});
$('revealBtn').addEventListener('click',()=>{revealed=!revealed;if(current)renderResult(current,false);});
$('doNotOpenBtn').addEventListener('click',()=>{window.scrollTo({top:0,behavior:prefs.motion?'auto':'smooth'});});
async function copyText(text,msgEl){
  try{await navigator.clipboard.writeText(text);msgEl.textContent=t('copied');return true;}
  catch(e){msgEl.textContent=t('copyFailed');return false;}
}
$('copyBtn').addEventListener('click',()=>{if(current)copyText(current.raw,$('resultMessage'));});
$('scameterBtn').addEventListener('click',async()=>{
  if(!current)return;
  await copyText(current.normalized||current.raw,$('resultMessage'));
  window.open('https://cyberdefender.hk/scameter/','_blank','noopener,noreferrer');
});
$('openBtn').addEventListener('click',()=>{
  if(!current||!current.canOpen)return;
  if(current.level==='clear'){window.open(current.normalized,'_blank','noopener,noreferrer');return;}
  $('confirmDomain').textContent=current.registrableDomain;
  $('confirmUrl').textContent=current.normalized;
  const d=$('confirmDialog');
  if(typeof d.showModal==='function')d.showModal();else if(window.confirm(t('confirmBody')+'\n'+current.registrableDomain))window.open(current.normalized,'_blank','noopener,noreferrer');
});
$('confirmCancelBtn').addEventListener('click',()=>$('confirmDialog').close());
$('confirmOpenBtn').addEventListener('click',()=>{if(current)window.open(current.normalized,'_blank','noopener,noreferrer');$('confirmDialog').close();});
$('speakBtn').addEventListener('click',()=>{
  if(!current||!('speechSynthesis' in window))return;
  if(speechSynthesis.speaking){speechSynthesis.cancel();$('speakBtn').textContent=t('speak');return;}
  const reasons=current.findings.map(f=>t('finding_'+f.code)).join(' ');
  const text=[t(current.level==='clear'?'levelClear':current.level==='danger'?'levelDanger':'levelCaution'),current.registrableDomain,reasons].join('. ');
  const u=new SpeechSynthesisUtterance(text);
  u.lang=prefs.lang==='en'?'en-US':prefs.lang==='zh-Hans'?'zh-CN':'zh-HK';
  u.onend=()=>{$('speakBtn').textContent=t('speak');};
  $('speakBtn').textContent=t('stopSpeak');speechSynthesis.speak(u);
});

// Camera + image decoding: BarcodeDetector first, local jsQR fallback (important for iPhone Safari).
async function decodeBitmap(bitmap){
  if('BarcodeDetector' in window){
    try{
      if(!detector)detector=new BarcodeDetector({formats:['qr_code']});
      const codes=await detector.detect(bitmap);
      if(codes&&codes.length)return codes[0].rawValue;
    }catch(e){detector=null;}
  }
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const img=ctx.getImageData(0,0,canvas.width,canvas.height);
  const code=window.jsQR(img.data,img.width,img.height,{inversionAttempts:'attemptBoth'});
  return code?code.data:null;
}
async function decodeVideoFrame(){
  const video=$('cameraVideo');
  if(video.readyState<2)return null;
  if('BarcodeDetector' in window){
    try{
      if(!detector)detector=new BarcodeDetector({formats:['qr_code']});
      const codes=await detector.detect(video);
      if(codes&&codes.length)return codes[0].rawValue;
    }catch(e){detector=null;}
  }
  const scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(video,0,0,canvas.width,canvas.height);
  const img=ctx.getImageData(0,0,canvas.width,canvas.height);
  const code=window.jsQR(img.data,img.width,img.height,{inversionAttempts:'attemptBoth'});
  return code?code.data:null;
}
async function startCamera(){
  $('scanMessage').textContent='';
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('scanMessage').textContent=t('cameraUnsupported');return;}
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    const video=$('cameraVideo');video.srcObject=stream;await video.play();
    $('cameraBox').classList.remove('hidden');$('startCameraBtn').classList.add('hidden');$('stopCameraBtn').classList.remove('hidden');
    $('cameraStatus').textContent=t('scanning');
    let busy=false;
    scanTimer=setInterval(async()=>{
      if(busy||!stream)return;busy=true;
      try{const value=await decodeVideoFrame();if(value){stopCamera();showResult(value,'camera');}}catch(e){}
      busy=false;
    },280);
  }catch(e){$('scanMessage').textContent=t('cameraDenied');}
}
function stopCamera(){
  if(scanTimer)clearInterval(scanTimer);scanTimer=null;
  if(stream)stream.getTracks().forEach(track=>track.stop());stream=null;
  const video=$('cameraVideo');video.srcObject=null;
  $('cameraBox').classList.add('hidden');$('startCameraBtn').classList.remove('hidden');$('stopCameraBtn').classList.add('hidden');
}
$('startCameraBtn').addEventListener('click',startCamera);
$('stopCameraBtn').addEventListener('click',stopCamera);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCamera();});
$('imageInput').addEventListener('change',async e=>{
  const file=e.target.files&&e.target.files[0];e.target.value='';
  if(!file)return;
  if(file.size>15*1024*1024){$('scanMessage').textContent=t('imageTooLarge');return;}
  try{
    let bitmap;
    if(window.createImageBitmap)bitmap=await createImageBitmap(file);
    else bitmap=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=URL.createObjectURL(file);});
    const value=await decodeBitmap(bitmap);
    if(bitmap.close)bitmap.close();
    if(value){$('scanMessage').textContent='';showResult(value,'image');}
    else $('scanMessage').textContent=t('decodeFailed');
  }catch(err){$('scanMessage').textContent=t('decodeFailed');}
});

// QR creation
const fieldDefs={
  url:[['url','fieldUrl','url']],text:[['text','fieldText','textarea']],
  wifi:[['ssid','fieldSsid','text'],['password','fieldPassword','password'],['security','fieldSecurity','security'],['hidden','fieldHidden','checkbox']],
  phone:[['phone','fieldPhone','tel']],sms:[['phone','fieldPhone','tel'],['message','fieldMessage','textarea']],
  email:[['email','fieldEmail','email'],['subject','fieldSubject','text'],['body','fieldBody','textarea']],
  contact:[['name','fieldName','text'],['phone','fieldPhone','tel'],['email','fieldEmail','email'],['org','fieldOrg','text']]
};
function renderPayloadFields(){
  const type=$('payloadType').value,box=$('payloadFields');box.innerHTML='';
  (fieldDefs[type]||[]).forEach(([name,label,kind])=>{
    const wrap=document.createElement('label');
    const span=document.createElement('span');span.textContent=t(label);wrap.appendChild(span);
    let input;
    if(kind==='textarea'){input=document.createElement('textarea');input.rows=4;}
    else if(kind==='security'){input=document.createElement('select');['WPA','WEP','nopass'].forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;input.appendChild(o);});}
    else{input=document.createElement('input');input.type=kind;input.autocomplete='off';}
    input.id='field_'+name;input.dataset.field=name;wrap.appendChild(input);box.appendChild(wrap);
  });
}
$('payloadType').addEventListener('change',renderPayloadFields);
function collectPayload(){
  const data={};
  document.querySelectorAll('#payloadFields [data-field]').forEach(el=>{data[el.dataset.field]=el.type==='checkbox'?el.checked:el.value;});
  return core.buildPayload($('payloadType').value,data);
}
function makeQr(payload){
  const qr=window.qrcode(0,$('qrLevel').value);qr.addData(payload);qr.make();return qr;
}
function qrSvg(qr,marginModules){
  const n=qr.getModuleCount(),size=n+marginModules*2;let path='';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))path+='M'+(c+marginModules)+' '+(r+marginModules)+'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" role="img" aria-label="QR code"><rect width="'+size+'" height="'+size+'" fill="#fff"/><path d="'+path+'" fill="#000"/></svg>';
}
$('generateBtn').addEventListener('click',()=>{
  const payload=collectPayload();
  if(!payload.trim()){$('createMessage').textContent=t('generateFirst');return;}
  try{
    const qr=makeQr(payload),margin=Number($('qrMargin').value),svg=qrSvg(qr,margin);
    lastQr={payload,qr,svg,margin};
    $('qrPreview').innerHTML=svg;$('qrPayload').textContent=payload;$('qrOutput').classList.remove('hidden');
    const check=core.analyze(payload);
    $('qrWarning').textContent=check.level==='clear'?'':t(check.level==='danger'?'levelDanger':'levelCaution')+': '+check.findings.map(f=>t('finding_'+f.code)).join(' ');
    $('createMessage').textContent='';
  }catch(e){$('createMessage').textContent=t('generateFailed');}
});
function downloadBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
$('downloadSvgBtn').addEventListener('click',()=>{if(!lastQr){$('createMessage').textContent=t('generateFirst');return;}downloadBlob(new Blob([lastQr.svg],{type:'image/svg+xml'}),'qr-safety-check.svg');});
$('downloadPngBtn').addEventListener('click',()=>{
  if(!lastQr){$('createMessage').textContent=t('generateFirst');return;}
  const size=Number($('qrSize').value),n=lastQr.qr.getModuleCount(),total=n+lastQr.margin*2,cell=size/total;
  const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.fillStyle='#000';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(lastQr.qr.isDark(r,c))ctx.fillRect(Math.floor((c+lastQr.margin)*cell),Math.floor((r+lastQr.margin)*cell),Math.ceil(cell),Math.ceil(cell));
  canvas.toBlob(blob=>downloadBlob(blob,'qr-safety-check.png'),'image/png');
});
$('printBtn').addEventListener('click',()=>{
  if(!lastQr){$('createMessage').textContent=t('generateFirst');return;}
  $('printQr').innerHTML=lastQr.svg;$('printPayload').textContent=lastQr.payload;window.print();
});

// Batch + history
$('batchRunBtn').addEventListener('click',()=>{
  batchResults=core.analyzeBatch($('batchInput').value);
  const box=$('batchResults');box.innerHTML='';
  if(!batchResults.length){box.textContent=t('batchEmpty');return;}
  batchResults.forEach(r=>{
    const div=document.createElement('div');div.className='batch-item';
    const strong=document.createElement('strong');strong.textContent=r.level+' · '+(r.registrableDomain||t('type_'+r.type.replace('-','_')));
    const p=document.createElement('p');p.textContent=r.displayContent;
    const small=document.createElement('small');small.textContent=r.findings.map(f=>t('finding_'+f.code)).join(' ');
    div.append(strong,p,small);box.appendChild(div);
  });
});
function csvCell(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}
$('exportCsvBtn').addEventListener('click',()=>{
  if(!batchResults.length){$('batchResults').textContent=t('batchEmpty');return;}
  const rows=[[t('batchLevel'),t('batchType'),t('batchDomain'),t('fullContent'),t('batchFindings')]];
  batchResults.forEach(r=>rows.push([r.level,r.type,r.registrableDomain,r.displayContent,r.findings.map(f=>f.code).join('|')]));
  downloadBlob(new Blob(['\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}),'qr-batch-check.csv');
});
$('exportJsonBtn').addEventListener('click',()=>{
  if(!batchResults.length){$('batchResults').textContent=t('batchEmpty');return;}
  const data=batchResults.map(r=>({level:r.level,type:r.type,registrableDomain:r.registrableDomain,content:r.displayContent,findings:r.findings.map(f=>f.code)}));
  downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'qr-batch-check.json');
});
function readHistory(){try{return JSON.parse(localStorage.getItem(historyKey)||'[]');}catch(e){return[];}}
function saveHistory(r){
  const items=readHistory();
  items.unshift({time:new Date().toISOString(),level:r.level,type:r.type,domain:r.registrableDomain,content:r.displayContent});
  try{localStorage.setItem(historyKey,JSON.stringify(items.slice(0,100)));}catch(e){}
  renderHistory();
}
function renderHistory(){
  const list=$('historyList');if(!list)return;list.innerHTML='';
  const items=readHistory();
  if(!items.length){const li=document.createElement('li');li.textContent=t('historyEmpty');list.appendChild(li);return;}
  items.forEach(item=>{const li=document.createElement('li');li.textContent=item.time+' · '+item.level+' · '+(item.domain||item.type)+' · '+item.content;list.appendChild(li);});
}
$('historyToggle').addEventListener('change',e=>{prefs.history=e.target.checked;savePrefs();});
$('historyClearBtn').addEventListener('click',()=>{try{localStorage.removeItem(historyKey);}catch(e){}renderHistory();});

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installBtn').classList.remove('hidden');});
$('installBtn').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('installBtn').classList.add('hidden');});
if('serviceWorker' in navigator && location.protocol!=='file:'){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
applyPrefs();
window.__qrSafety={analyze:core.analyze,showResult,version:core.RULES_VERSION};
})();
