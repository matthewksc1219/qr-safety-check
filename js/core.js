(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.QrSafetyCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RULES_VERSION = '1.0.0';
  const SHORTENERS = new Set(['bit.ly','tinyurl.com','t.co','goo.gl','rb.gy','rebrand.ly','cutt.ly','shorturl.at','is.gd','v.gd','ow.ly','buff.ly','qrco.de','qrfy.com','scan.page','linktr.ee','lnkd.in','s.id','short.io','bl.ink','trib.al','yourls.org','api.whatsapp.com']);
  const MULTI_SUFFIXES = ['com.hk','org.hk','net.hk','edu.hk','gov.hk','idv.hk','co.uk','org.uk','gov.uk','ac.uk','com.au','net.au','org.au','co.nz','com.sg','com.my','com.tw','org.tw','gov.tw','com.cn','net.cn','org.cn','gov.cn','co.jp','co.kr','com.br','com.mx','co.in','com.ph','com.vn','com.th','co.id'];
  const DANGEROUS_SCHEMES = new Set(['javascript','data','file','intent','vbscript','blob','about','chrome','view-source']);
  const DOWNLOAD_EXT = ['apk','exe','msi','dmg','pkg','bat','cmd','scr','jar','zip','rar','7z','iso','img','mobileconfig','plist'];
  const URGENCY = ['urgent','immediately','verify-now','account-suspended','account-locked','parcel','delivery-failed','prize','winner','free-gift','claim-now','pay-now','限時','立即','帳戶停用','包裹','獎品','免費領取','马上','立即付款','账户停用'];
  const BRANDS = [
    ['hsbc',['hsbc.com','hsbc.com.hk']],['hangseng',['hangseng.com']],['boc',['boc.cn','bochk.com']],
    ['payme',['payme.hsbc.com.hk']],['octopus',['octopus.com.hk']],['mtr',['mtr.com.hk']],
    ['govhk',['gov.hk']],['paypal',['paypal.com']],['microsoft',['microsoft.com']],
    ['apple',['apple.com']],['google',['google.com']],['whatsapp',['whatsapp.com']],
    ['facebook',['facebook.com']],['instagram',['instagram.com']],['fedex',['fedex.com']],
    ['dhl',['dhl.com']],['sfexpress',['sf-express.com']]
  ];

  function registrableDomain(hostname) {
    const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
    if (!host || isIP(host)) return host;
    const labels = host.split('.').filter(Boolean);
    if (labels.length <= 2) return host;
    const last2 = labels.slice(-2).join('.');
    if (last2 === 'gov.hk') return 'gov.hk';
    if (MULTI_SUFFIXES.includes(last2)) return labels.slice(-3).join('.');
    return last2;
  }
  function isIP(host) {
    const h = String(host || '').replace(/^\[|\]$/g, '');
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return h.split('.').every(x => Number(x) <= 255);
    return h.includes(':') && /^[0-9a-f:]+$/i.test(h);
  }
  function rawHost(raw) {
    const m = String(raw).match(/^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)/i);
    if (!m) return '';
    let authority = m[1];
    if (authority.includes('@')) authority = authority.slice(authority.lastIndexOf('@') + 1);
    return authority.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  }
  function finding(code, severity) { return { code, severity }; }
  function parseWifi(text) {
    const fields = {};
    const body = text.slice(5);
    let cur = '', key = null;
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (ch === '\\' && i + 1 < body.length) { cur += body[++i]; continue; }
      if (ch === ':' && key === null) { key = cur; cur = ''; continue; }
      if (ch === ';') { if (key) fields[key] = cur; key = null; cur = ''; continue; }
      cur += ch;
    }
    if (key) fields[key] = cur;
    return fields;
  }
  function classify(text) {
    const t = text.trim();
    const lower = t.toLowerCase();
    if (/^wifi:/i.test(t)) return 'wifi';
    if (/^begin:vcard/i.test(t)) return 'contact';
    if (/^begin:vevent/i.test(t)) return 'calendar';
    if (/^(tel|callto):/i.test(t)) return 'phone';
    if (/^(sms|smsto):/i.test(t)) return 'sms';
    if (/^mailto:/i.test(t)) return 'email';
    if (/^geo:/i.test(t)) return 'location';
    if (/^otpauth:/i.test(t)) return 'login';
    if (/^000201/.test(t) || /^(pay|fps|alipay|wechatpay):/i.test(t)) return 'payment';
    const scheme = (lower.match(/^([a-z][a-z0-9+.-]*):/) || [])[1];
    if (scheme && DANGEROUS_SCHEMES.has(scheme)) return 'dangerous';
    if (/^https?:\/\//i.test(t) || /^www\./i.test(t) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(t)) return 'url';
    if (scheme) return 'other-scheme';
    return 'text';
  }
  function analyzeUrl(raw, findings) {
    let normalized = raw.trim();
    if (/^www\./i.test(normalized) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(normalized)) normalized = 'https://' + normalized;
    let url;
    try { url = new URL(normalized); } catch (e) {
      findings.push(finding('invalidUrl','high'));
      return { normalized, url: null, registrableDomain: '', subdomain: '' };
    }
    const host = url.hostname.toLowerCase();
    const reg = registrableDomain(host);
    const subdomain = host === reg ? '' : host.slice(0, -(reg.length + 1));
    const decoded = safeDecode(raw).toLowerCase();
    if (url.protocol === 'http:') findings.push(finding('http','medium'));
    if (url.username || url.password) findings.push(finding('credentials','high'));
    if (isIP(host)) findings.push(finding('ipHost','high'));
    if (host.split('.').some(x => x.startsWith('xn--'))) findings.push(finding('punycode','high'));
    const rh = rawHost(raw);
    if (rh && /[^\x00-\x7F]/.test(rh)) findings.push(finding('unicodeHost','medium'));
    if (SHORTENERS.has(reg) || SHORTENERS.has(host)) findings.push(finding('shortener','medium'));
    if (url.port && !['80','443'].includes(url.port)) findings.push(finding('oddPort','medium'));
    const labels = host.split('.').filter(Boolean);
    if (labels.length >= 6) findings.push(finding('deepSubdomain','medium'));
    if (raw.length > 180) findings.push(finding('longUrl','low'));
    const encoded = (raw.match(/%[0-9a-f]{2}/gi) || []).length;
    if (encoded >= 8 || encoded / Math.max(raw.length,1) > 0.12) findings.push(finding('encoded','low'));
    const pathExt = (url.pathname.split('.').pop() || '').toLowerCase();
    if (DOWNLOAD_EXT.includes(pathExt)) findings.push(finding('download','high'));
    for (const [key, value] of url.searchParams.entries()) {
      if (/^(url|redirect|redirect_url|return|returnurl|next|target|dest|destination|continue|goto)$/i.test(key) && /^(https?:)?\/\//i.test(value.trim())) {
        findings.push(finding('nestedRedirect','medium')); break;
      }
    }
    if (URGENCY.some(w => decoded.includes(w))) findings.push(finding('urgency','low'));
    const hostSegments = host.split(/[.-]/);
    for (const [brand, official] of BRANDS) {
      const inHost = hostSegments.includes(brand) || host.replace(/-/g,'').includes(brand);
      const inSubOrPath = (subdomain + url.pathname).toLowerCase().replace(/-/g,'').includes(brand);
      if ((inHost || inSubOrPath) && !official.includes(reg) && !official.includes(host)) {
        findings.push(finding('brandImpersonation','high')); break;
      }
    }
    if (/(login|signin|verify|secure|account|payment|pay|bank|政府|銀行|登入|付款)/i.test(subdomain + url.pathname) && labels.length >= 4) {
      findings.push(finding('sensitiveSubdomain','medium'));
    }
    if ((host.match(/-/g) || []).length >= 3) findings.push(finding('manyHyphens','low'));
    if (/(paypa1|rnicrosoft|g00gle|faceb00k|whatsapps|app1e)/i.test(host)) findings.push(finding('lookalike','high'));
    return { normalized, url, registrableDomain: reg, subdomain };
  }
  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function maskContent(type, text, fields) {
    if (type === 'wifi' && fields && fields.P) return text.replace(/P:((?:\\.|[^;])*);/i, 'P:••••••••;');
    try {
      const u = new URL(text);
      if (u.password) { u.password = '••••'; return u.toString(); }
    } catch (e) {}
    return text;
  }
  function analyze(input) {
    const raw = String(input == null ? '' : input).trim();
    const findings = [];
    if (!raw) return { raw, type:'empty', level:'caution', findings:[finding('empty','medium')], displayContent:'', fields:{}, registrableDomain:'', subdomain:'', normalized:'', canOpen:false, requiresConfirm:true };
    const type = classify(raw);
    let fields = {}, reg = '', subdomain = '', normalized = raw, urlParts = null;
    if (type === 'url') {
      const r = analyzeUrl(raw, findings);
      reg = r.registrableDomain; subdomain = r.subdomain; normalized = r.normalized;
      if (r.url) urlParts = { scheme:r.url.protocol.replace(':',''), host:r.url.hostname, port:r.url.port || (r.url.protocol === 'https:' ? '443' : '80'), path:r.url.pathname, query:r.url.search.replace(/^\?/,''), fragment:r.url.hash.replace(/^#/,'') };
    } else if (type === 'dangerous') {
      findings.push(finding('dangerousScheme','high'));
    } else if (type === 'other-scheme') {
      findings.push(finding('otherScheme','medium'));
    } else if (type === 'wifi') {
      fields = parseWifi(raw);
      findings.push(finding('wifiJoin','medium'));
      if (!fields.T || /^nopass$/i.test(fields.T)) findings.push(finding('openWifi','medium'));
    } else if (type === 'phone') findings.push(finding('phoneAction','low'));
    else if (type === 'sms') findings.push(finding('smsAction','medium'));
    else if (type === 'email') findings.push(finding('emailAction','low'));
    else if (type === 'login') findings.push(finding('loginQr','high'));
    else if (type === 'payment') findings.push(finding('paymentQr','high'));
    else if (type === 'contact') findings.push(finding('contactAction','low'));
    else if (type === 'calendar') findings.push(finding('calendarAction','low'));
    else if (type === 'location') findings.push(finding('locationAction','low'));
    if (/(login|sign in|登入|登录|驗證碼|验证码)/i.test(raw) && type === 'url') findings.push(finding('loginPage','low'));
    const unique = [...new Map(findings.map(f => [f.code, f])).values()];
    const hasHigh = unique.some(f => f.severity === 'high');
    const hasMedium = unique.some(f => f.severity === 'medium');
    const level = hasHigh ? 'danger' : (hasMedium || unique.length ? 'caution' : 'clear');
    const canOpen = type === 'url' && !!urlParts;
    return {
      raw, type, level, findings: unique, fields,
      displayContent: maskContent(type, raw, fields),
      registrableDomain: reg, subdomain, normalized, urlParts,
      canOpen, requiresConfirm: level !== 'clear',
      rulesVersion: RULES_VERSION
    };
  }
  function escapeWifi(v) { return String(v || '').replace(/([\\;,":])/g, '\\$1'); }
  function escapeVcard(v) { return String(v || '').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;'); }
  function buildPayload(type, data) {
    data = data || {};
    switch (type) {
      case 'url': {
        let v = String(data.url || '').trim();
        if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
        return v;
      }
      case 'text': return String(data.text || '');
      case 'wifi': return `WIFI:T:${data.security || 'WPA'};S:${escapeWifi(data.ssid)};P:${escapeWifi(data.password)};H:${data.hidden ? 'true' : 'false'};;`;
      case 'phone': return 'tel:' + String(data.phone || '').replace(/[^\d+]/g,'');
      case 'sms': return 'smsto:' + String(data.phone || '').replace(/[^\d+]/g,'') + ':' + String(data.message || '');
      case 'email': return 'mailto:' + String(data.email || '').trim() + '?subject=' + encodeURIComponent(data.subject || '') + '&body=' + encodeURIComponent(data.body || '');
      case 'contact': return ['BEGIN:VCARD','VERSION:3.0','FN:'+escapeVcard(data.name),'TEL:'+escapeVcard(data.phone),'EMAIL:'+escapeVcard(data.email),'ORG:'+escapeVcard(data.org),'END:VCARD'].join('\n');
      default: return String(data.text || '');
    }
  }
  function analyzeBatch(text) {
    return String(text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 200).map(analyze);
  }
  return { RULES_VERSION, analyze, analyzeBatch, buildPayload, registrableDomain, classify, parseWifi, SHORTENERS:[...SHORTENERS] };
});
