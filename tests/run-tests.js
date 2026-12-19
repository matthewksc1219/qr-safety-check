'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.join(__dirname,'..');
const core=require(path.join(root,'js/core.js'));
let passed=0,failed=0;
function test(name,fn){try{fn();passed++;console.log('✓',name);}catch(e){failed++;console.error('✗',name,'-',e.message);}}
const has=(r,code)=>r.findings.some(f=>f.code===code);

test('official HK domain clear + registrable',()=>{const r=core.analyze('https://www.gov.hk/tc/residents/');assert.strictEqual(r.registrableDomain,'gov.hk');assert.strictEqual(r.level,'clear');});
test('brand in subdomain impersonation',()=>{const r=core.analyze('https://hsbc.com.hk.secure-login.example.xyz/verify');assert.strictEqual(r.registrableDomain,'example.xyz');assert.ok(has(r,'brandImpersonation'));assert.strictEqual(r.level,'danger');});
test('@ credentials confusion',()=>{const r=core.analyze('https://www.gov.hk@evil.example/login');assert.strictEqual(r.registrableDomain,'evil.example');assert.ok(has(r,'credentials'));});
test('IP host',()=>{assert.ok(has(core.analyze('https://203.0.113.7/login'),'ipHost'));});
test('punycode',()=>{assert.ok(has(core.analyze('https://xn--pypal-4ve.com/'),'punycode'));});
test('shortener',()=>{const r=core.analyze('https://bit.ly/abc123');assert.ok(has(r,'shortener'));assert.strictEqual(r.level,'caution');});
test('HTTP',()=>{assert.ok(has(core.analyze('http://example.com/'),'http'));});
test('odd port',()=>{assert.ok(has(core.analyze('https://example.com:8443/'),'oddPort'));});
test('dangerous scheme blocked',()=>{const r=core.analyze('javascript:alert(1)');assert.strictEqual(r.type,'dangerous');assert.strictEqual(r.canOpen,false);assert.ok(has(r,'dangerousScheme'));});
test('data scheme blocked',()=>{assert.strictEqual(core.analyze('data:text/html,hi').canOpen,false);});
test('nested redirect param',()=>{assert.ok(has(core.analyze('https://example.com/go?url=https%3A%2F%2Fevil.example%2Flogin'),'nestedRedirect'));});
test('download file',()=>{assert.ok(has(core.analyze('https://example.com/app.apk'),'download'));});
test('deep subdomain',()=>{assert.ok(has(core.analyze('https://a.b.c.d.e.example.com/'),'deepSubdomain'));});
test('long encoded URL',()=>{const r=core.analyze('https://example.com/'+'%41'.repeat(80));assert.ok(has(r,'longUrl')||has(r,'encoded'));});
test('urgency wording',()=>{assert.ok(has(core.analyze('https://example.com/parcel-verify-now'),'urgency'));});
test('lookalike brand',()=>{assert.ok(has(core.analyze('https://paypa1.com/login'),'lookalike'));});
test('Wi-Fi classified + password masked',()=>{const r=core.analyze('WIFI:T:WPA;S:Home;P:secret123;;');assert.strictEqual(r.type,'wifi');assert.ok(!r.displayContent.includes('secret123'));assert.strictEqual(r.fields.S,'Home');});
test('open Wi-Fi warning',()=>{assert.ok(has(core.analyze('WIFI:T:nopass;S:Cafe;;'),'openWifi'));});
test('phone not auto action',()=>{const r=core.analyze('tel:+85212345678');assert.strictEqual(r.type,'phone');assert.strictEqual(r.canOpen,false);});
test('SMS classified',()=>{assert.strictEqual(core.analyze('smsto:+85212345678:hello').type,'sms');});
test('email classified',()=>{assert.strictEqual(core.analyze('mailto:a@example.com').type,'email');});
test('login QR danger',()=>{const r=core.analyze('otpauth://totp/Test?secret=ABC');assert.strictEqual(r.type,'login');assert.strictEqual(r.level,'danger');});
test('payment QR danger',()=>{assert.strictEqual(core.analyze('000201010212').type,'payment');});
test('contact classified',()=>{assert.strictEqual(core.analyze('BEGIN:VCARD\nFN:Chan\nEND:VCARD').type,'contact');});
test('bare domain treated URL',()=>{const r=core.analyze('example.com.hk/path');assert.strictEqual(r.type,'url');assert.strictEqual(r.registrableDomain,'example.com.hk');});
test('batch max + levels',()=>{const rows=core.analyzeBatch('https://www.gov.hk/\nhttps://bit.ly/x\njavascript:alert(1)');assert.strictEqual(rows.length,3);assert.deepStrictEqual(rows.map(r=>r.level),['clear','caution','danger']);});
test('payload builders',()=>{
  assert.strictEqual(core.buildPayload('url',{url:'example.com'}),'https://example.com');
  assert.ok(core.buildPayload('wifi',{ssid:'A;B',password:'p:1',security:'WPA'}).includes('S:A\\;B'));
  assert.ok(core.buildPayload('sms',{phone:'+852 1234',message:'hi'}).startsWith('smsto:+8521234:'));
  assert.ok(core.buildPayload('contact',{name:'Chan, Tai'}).includes('FN:Chan\\, Tai'));
});
test('i18n key parity',()=>{
  const sandbox={self:{}};vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'js/i18n.js'),'utf8'),sandbox);
  const dict=sandbox.self.QrSafetyI18n,langs=Object.keys(dict);
  assert.deepStrictEqual(langs.sort(),['en','zh-Hans','zh-Hant']);
  const base=Object.keys(dict['zh-Hant']).sort();
  langs.forEach(lang=>assert.deepStrictEqual(Object.keys(dict[lang]).sort(),base,lang));
  console.log('  i18n keys:',base.length,'x 3');
});
test('generate-decode roundtrip (URL + Chinese + Wi-Fi)',()=>{
  const sandbox={console};sandbox.self=sandbox;sandbox.window=sandbox;vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'js/vendor/qrcode.js'),'utf8'),sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'js/vendor/qrcode_UTF8.js'),'utf8'),sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'js/vendor/jsQR.js'),'utf8'),sandbox);
  for(const payload of ['https://www.gov.hk/tc/','繁體中文 掃前停一停 HoldTheScan','WIFI:T:WPA;S:Home;P:secret123;;']){
    const qr=sandbox.qrcode(0,'M');qr.addData(payload);qr.make();
    const n=qr.getModuleCount(),cell=8,margin=4,size=(n+margin*2)*cell;
    const data=new Uint8ClampedArray(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const mx=Math.floor(x/cell)-margin,my=Math.floor(y/cell)-margin;
      const dark=mx>=0&&my>=0&&mx<n&&my<n&&qr.isDark(my,mx);
      const i=(y*size+x)*4,v=dark?0:255;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
    }
    const decoded=sandbox.jsQR(data,size,size);
    assert.ok(decoded,'decode failed: '+payload);assert.strictEqual(decoded.data,payload);
  }
});
test('no external runtime URLs in app code',()=>{
  const files=['index.html','js/app.js','js/core.js','sw.js'];
  const allowed=['https://cyberdefender.hk/scameter/','http://www.w3.org/2000/svg'];
  for(const f of files){
    let text=fs.readFileSync(path.join(root,f),'utf8');
    if(f==='index.html'){
      // Update-check banner: same-origin version.json only. Verify the block
      // itself, then strip it and check the rest of the page as before.
      const ucBlock=(text.match(/<!-- update-check:start -->[\s\S]*?<!-- update-check:end -->/)||[''])[0];
      assert.ok(ucBlock,'update-check block present');
      assert.ok(ucBlock.includes('urls.push("version.json")'),'update-check only queues same-origin version.json');
      assert.strictEqual((ucBlock.match(/urls\.push\(/g)||[]).length,1,'update-check queues exactly one URL');
      assert.ok(!/https?:\/\//.test(ucBlock),'update-check block has no external http(s) URL');
      assert.ok(!/XMLHttpRequest|sendBeacon/.test(ucBlock),'update-check block has no XHR/beacon');
      assert.strictEqual((ucBlock.match(/fetch\(/g)||[]).length,1,'update-check single fetch');
      assert.ok(ucBlock.includes('fetch(urls[i]'),'update-check fetches queued same-origin version.json');
      text=text.replace(/<!-- update-check:start -->[\s\S]*?<!-- update-check:end -->/,'');
      assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(text),'no fetch/XHR/beacon outside update-check block in index.html');
    }
    const urls=text.match(/https?:\/\/[^\s'"<)]+/g)||[];
    urls.forEach(u=>assert.ok(allowed.some(a=>u.startsWith(a))||u.includes('example'),f+' external '+u));
  }
});
test('ad-free edition: no ad slot / ad network / paid ad-free switch in app code',()=>{
  const files=['index.html','js/app.js','js/i18n.js','css/app.css'];
  const banned=/adsense|adSlot|ad-slot|adCloseBtn|entitlementSelect|paid-demo|示範位|示范位|去廣告|去广告/i;
  for(const f of files){
    const text=fs.readFileSync(path.join(root,f),'utf8');
    assert.ok(!banned.test(text),f+' still contains ad/paywall code');
  }
});
console.log('\n'+passed+' passed, '+failed+' failed');
process.exit(failed?1:0);
