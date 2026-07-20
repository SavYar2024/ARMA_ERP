/* АРМА ERP — статична демо-версія для GitHub Pages.
   Відтворює дизайн і функціональність серверної системи: вхід, ролі, реєстр договорів,
   картка, щомісячне заповнення (зберігається в браузері), аналітична панель, звіт.
   У бойовій версії все це працює на сервері АРМА з базою даних. */
(function () {
'use strict';
var D = window.ARMA_DATA;
var MONTHS = ['Січень','Лютий','Березень','Квітень','Травень','Червень',
              'Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
var ROLE_NAMES = {admin:'Адміністратор', dma:'Департамент менеджменту активів',
  dms:'Департамент міжнародного співробітництва', ukem:'Управління з контролю за ефективністю менеджменту',
  dpz:'Департамент правового забезпечення', urmz:'Управління з оцінки ризиків', viewer:'Перегляд'};
var MONTHLY_FIELDS = [
  ['income_report','15. Дохід від управління (за звітом)','monthly'],
  ['expenses_report','16. Витрати від управління (за звітом)','monthly'],
  ['expenses_approved','17. Сума погоджених з АРМА витрат','monthly'],
  ['remuneration_report','18. Винагорода управителя (за звітом)','monthly'],
  ['transferred_total_report','19. Перераховано до бюджету — всього (за звітом)','monthly'],
  ['transferred_guarantee','20. у т.ч. гарантований платіж','monthly'],
  ['transferred_mgmt','21. у т.ч. надходження від управління','monthly'],
  ['guarantee_deviation','22. Відхилення фактичної сплати гарант. платежу','monthly'],
  ['treasury_transferred','23. Перераховано (за даними казначейства)','monthly'],
  ['debt_date_info','24. Дата виникнення заборгованості / інші показники','monthly','text'],
  ['debt_total','25. Заборгованість — всього','monthly'],
  ['debt_guarantee','26. у т.ч. гарантований платіж','monthly'],
  ['debt_inflation','27. у т.ч. інфляційні втрати','monthly'],
  ['debt_penalty','28. у т.ч. пеня','monthly'],
  ['debt_interest','29. у т.ч. % річних','monthly'],
  ['debt_fine','30. у т.ч. % штрафу','monthly'],
  ['monitoring_debt_sum','31. Заборгованість за моніторингом (сума)','monitoring'],
  ['monitoring_debt_period','32. Заборгованість за моніторингом (період)','monitoring','text']
];
var EDIT = { // права секцій за ролями (як на сервері)
  admin:{core:1,monthly:1,monitoring:1,prescriptions:1,court:1},
  dma:{core:1,monthly:1,prescriptions:1}, dms:{core:1,monthly:1,prescriptions:1},
  ukem:{monitoring:1}, dpz:{court:1}, urmz:{}, viewer:{}
};
var PWD = 'Demo-2026-arma';

/* ---- стан ---- */
var S = { user: null, edits: {} };
try { S.edits = JSON.parse(localStorage.getItem('arma_demo_edits') || '{}'); } catch (e) { S.edits = {}; }
try { var su = sessionStorage.getItem('arma_demo_user'); if (su) S.user = JSON.parse(su); } catch (e) {}
function persist() {
  try { localStorage.setItem('arma_demo_edits', JSON.stringify(S.edits)); } catch (e) {}
}
function canEdit(section) { return !!(S.user && EDIT[S.user.role] && EDIT[S.user.role][section]); }

function rec(cid, y, m) {
  var base = null;
  D.monthly.forEach(function (r) { if (r.contract_id === cid && r.year === y && r.month === m) base = r; });
  var over = S.edits[cid + ':' + y + ':' + m];
  if (!base && !over) return null;
  var out = {};
  MONTHLY_FIELDS.forEach(function (f) {
    out[f[0]] = over && over[f[0]] !== undefined ? over[f[0]] : (base ? base[f[0]] : null);
  });
  return out;
}
function money(v) {
  if (v === null || v === undefined || v === '') return '—';
  var n = Number(v); if (isNaN(n)) return String(v);
  return n.toLocaleString('uk-UA', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}
function mln(v) { return (Number(v || 0) / 1e6).toLocaleString('uk-UA', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

/* ---- каркас ---- */
var app = document.getElementById('app');
function layout(active, content) {
  var u = S.user;
  var nav = '<a href="#/dashboard" class="' + (active==='dash'?'act':'') + '">Аналітична панель</a>' +
    '<a href="#/contracts" class="' + (active==='contracts'?'act':'') + '">Договори управління</a>' +
    (u.role !== 'viewer' ? '<a href="#/report" class="' + (active==='report'?'act':'') + '">Головна Таблиця (xlsx)</a>' : '');
  if (u.role === 'admin') nav += '<div class="nav-sec">Адміністрування</div>' +
    '<a href="#/admin" class="' + (active==='admin'?'act':'') + '">Користувачі та ролі</a>';
  app.innerHTML =
  '<div class="shell"><aside class="sidebar">' +
    '<div class="brand"><img src="img/logo.png" alt="АРМА"><div>' +
      '<div class="brand-t">АРМА</div><div class="brand-s">Облік надходжень<br>від управління активами</div></div></div>' +
    '<nav>' + nav + '</nav>' +
    '<div class="sidebar-user"><div class="u-name">' + esc(u.full_name) + '</div>' +
      '<div class="u-role">' + u.role + '</div>' +
      '<div class="hint" style="color:#8e97a9">' + esc(ROLE_NAMES[u.role]) + '</div>' +
      '<div class="u-actions" style="margin-top:8px"><button class="linkbtn" id="logout">Вийти</button></div></div>' +
  '</aside><main class="main">' + content + '</main></div>';
  var lo = document.getElementById('logout');
  if (lo) lo.onclick = function () { S.user = null; sessionStorage.removeItem('arma_demo_user'); location.hash = '#/login'; };
}

/* ---- сторінки ---- */
function pageLogin(err) {
  var opts = D.users.map(function (u) {
    return '<option value="' + u.username + '">' + u.username + ' — ' + esc(ROLE_NAMES[u.role]) + '</option>';
  }).join('');
  app.innerHTML = '<main class="auth-wrap">' + (err ? '<div class="flash flash-error">' + err + '</div>' : '') +
    '<div class="auth-card"><div class="brand"><img src="img/logo.png" style="width:52px"></div>' +
    '<h1>Вхід до системи</h1><div class="auth-sub">Демонстраційна версія · оберіть користувача, щоб побачити різні права підрозділів</div>' +
    '<label>Користувач</label><select id="lg-user">' + opts + '</select>' +
    '<label>Пароль</label><input type="password" id="lg-pass" value="' + PWD + '">' +
    '<div class="hint" style="margin-top:6px">Пароль демо: ' + PWD + '. У бойовій версії — особисті паролі, зміна через лист на офіційну пошту.</div>' +
    '<div class="form-actions"><button class="btn btn-gold" id="lg-btn" style="width:100%">Увійти</button></div></div></main>';
  document.getElementById('lg-btn').onclick = function () {
    if (document.getElementById('lg-pass').value !== PWD) { pageLogin('Невірний пароль.'); return; }
    var un = document.getElementById('lg-user').value;
    S.user = D.users.filter(function (u) { return u.username === un; })[0];
    try { sessionStorage.setItem('arma_demo_user', JSON.stringify(S.user)); } catch (e) {}
    location.hash = '#/dashboard';
  };
}

function calcDashboard() {
  var y = 2026, months = [], treasury = [], reported = [], income = [], expenses = [];
  for (var m = 1; m <= 12; m++) {
    months.push(MONTHS[m-1].slice(0,3));
    var t=0,rp=0,inc=0,ex=0;
    D.contracts.forEach(function (c) {
      var r = rec(c.id, y, m); if (!r) return;
      t += Number(r.treasury_transferred||0); rp += Number(r.transferred_total_report||0);
      inc += Number(r.income_report||0); ex += Number(r.expenses_report||0);
    });
    treasury.push(t/1e6); reported.push(rp/1e6); income.push(inc/1e6); expenses.push(ex/1e6);
  }
  var debtParts = {'Гарантований платіж':0,'Інфляційні втрати':0,'Пеня':0,'% річних':0,'% штрафу':0};
  var debtTotal=0, debtors=0, top=[], topDebt=[];
  D.contracts.forEach(function (c) {
    var last=null;
    for (var m=12;m>=1;m--){ var r=rec(c.id,y,m); if(r && (r.debt_total!=null||r.treasury_transferred!=null)){ last=r; break; } }
    var sumT=0; for (var m2=1;m2<=12;m2++){ var r2=rec(c.id,y,m2); if(r2) sumT+=Number(r2.treasury_transferred||0); }
    top.push({name:c.manager_name.slice(0,26), full:c, s:sumT/1e6, grn:sumT});
    if (last && Number(last.debt_total||0)>0) {
      debtors++; debtTotal+=Number(last.debt_total)/1e6;
      debtParts['Гарантований платіж']+=Number(last.debt_guarantee||0)/1e6;
      debtParts['Інфляційні втрати']+=Number(last.debt_inflation||0)/1e6;
      debtParts['Пеня']+=Number(last.debt_penalty||0)/1e6;
      debtParts['% річних']+=Number(last.debt_interest||0)/1e6;
      debtParts['% штрафу']+=Number(last.debt_fine||0)/1e6;
      topDebt.push({c:c, s:Number(last.debt_total)});
    }
  });
  top.sort(function(a,b){return b.s-a.s;}); topDebt.sort(function(a,b){return b.s-a.s;});
  var lawsuits=0, claim=0, presc=0;
  D.contracts.forEach(function (c) {
    if (c.lawsuit_ref) { lawsuits++; claim+=Number(c.claim_total||0); }
    if (c.prescription_ref) presc++;
  });
  return {months:months,treasury:treasury,reported:reported,income:income,expenses:expenses,
          debtParts:debtParts,debtTotal:debtTotal,debtors:debtors,top:top,topDebt:topDebt,
          lawsuits:lawsuits,claim:claim,presc:presc};
}

function pageDashboard() {
  var d = calcDashboard();
  var tSum = d.treasury.reduce(function(a,b){return a+b;},0);
  var iSum = d.income.reduce(function(a,b){return a+b;},0);
  var eSum = d.expenses.reduce(function(a,b){return a+b;},0);
  var html = '<div class="toolbar"><div><h1 style="margin:0">Аналітична панель</h1>' +
    '<div class="hint">Показники формуються автоматично з даних обліку · 2026 рік</div></div></div>' +
    '<div class="kpi-row">' +
    '<div class="kpi"><div class="k-label">Перераховано до держбюджету</div><div class="k-value">' + mln(tSum*1e6) + ' млн грн</div><div class="k-sub">за даними казначейства, 2026 рік</div></div>' +
    '<div class="kpi"><div class="k-label">Дохід від управління</div><div class="k-value">' + mln(iSum*1e6) + ' млн грн</div><div class="k-sub">витрати: ' + mln(eSum*1e6) + ' млн грн</div></div>' +
    '<div class="kpi"><div class="k-label">Діючі договори</div><div class="k-value">' + D.contracts.length + '</div><div class="k-sub">управителів: ' + uniq(D.contracts.map(function(c){return c.manager_name;})).length + '</div></div>' +
    '<div class="kpi neg"><div class="k-label">Заборгованість перед бюджетом</div><div class="k-value">' + d.debtTotal.toLocaleString('uk-UA',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' млн грн</div><div class="k-sub">договорів із боргом: ' + d.debtors + '</div></div>' +
    '<div class="kpi"><div class="k-label">Претензійно-позовна робота</div><div class="k-value">' + d.lawsuits + ' позовів</div><div class="k-sub">до стягнення: ' + mln(d.claim) + ' млн грн · приписів: ' + d.presc + '</div></div></div>' +
    '<div class="grid-2">' +
    '<div class="panel"><h2>Динаміка надходжень до бюджету, млн грн</h2><canvas id="chFlow" class="chart"></canvas>' +
      '<div class="chart-legend"><span><span class="sw" style="background:#d9a413"></span>Казначейство (гр. 23)</span><span><span class="sw" style="background:#182338"></span>За звітами управителів (гр. 19)</span></div></div>' +
    '<div class="panel"><h2>Дохід та витрати за звітами, млн грн</h2><canvas id="chIE" class="chart"></canvas>' +
      '<div class="chart-legend"><span><span class="sw" style="background:#1c7c4c"></span>Дохід (гр. 15)</span><span><span class="sw" style="background:#a8352c"></span>Витрати (гр. 16)</span></div></div>' +
    '<div class="panel"><h2>Структура заборгованості, млн грн</h2><canvas id="chDebt" class="chart"></canvas><div class="chart-legend" id="debtLegend"></div></div>' +
    '<div class="panel"><h2>ТОП управителів за перерахуваннями, млн грн</h2><canvas id="chTop" class="chart"></canvas></div></div>' +
    '<div class="grid-2"><div class="panel"><h2>ТОП договорів за перерахуваннями до бюджету</h2>' + topTable(d.top) + '</div>' +
    '<div class="panel"><h2>Боржники (на останню звітну дату)</h2>' + debtTable(d.topDebt) + '</div></div>';
  layout('dash', html);
  drawCharts(d);
}
function uniq(a){var s={};a.forEach(function(x){s[x]=1;});return Object.keys(s);}
function topTable(rows){
  var h='<table class="data"><tr><th>Управитель</th><th>Договір</th><th class="num">Грн</th></tr>';
  rows.slice(0,10).forEach(function(r){
    h+='<tr><td>'+esc(r.full.manager_name)+'</td><td><a href="#/contract/'+r.full.id+'">'+esc(r.full.contract_title)+'</a></td><td class="num">'+money(r.grn)+'</td></tr>';});
  return h+'</table>';
}
function debtTable(rows){
  if(!rows.length) return '<div class="hint">Заборгованість відсутня.</div>';
  var h='<table class="data"><tr><th>Управитель</th><th>Договір</th><th class="num">Борг, грн</th></tr>';
  rows.slice(0,10).forEach(function(r){
    h+='<tr><td>'+esc(r.c.manager_name)+'</td><td><a href="#/contract/'+r.c.id+'">'+esc(r.c.contract_title)+'</a></td><td class="num"><span class="tag tag-bad">'+money(r.s)+'</span></td></tr>';});
  return h+'</table>';
}

/* ---- графіки (canvas, без бібліотек) ---- */
var GOLD='#d9a413',NAVY='#182338',OK='#1c7c4c',BAD='#a8352c',GRID='#e7e2d4',TXT='#6d7482';
var PIE=['#d9a413','#182338','#a8352c','#1c7c4c','#7a6ea8','#c46d2b'];
function prep(id){var c=document.getElementById(id);if(!c)return null;
  var dpr=window.devicePixelRatio||1,w=c.clientWidth||640,h=c.clientHeight||260;
  c.width=w*dpr;c.height=h*dpr;var g=c.getContext('2d');g.scale(dpr,dpr);
  g.font='11px system-ui, sans-serif';return{g:g,w:w,h:h};}
function fmt(v){return v>=100?v.toFixed(0):v.toFixed(1);}
function axes(g,w,h,pad,max){g.strokeStyle=GRID;g.fillStyle=TXT;g.lineWidth=1;
  for(var i=0;i<=4;i++){var y=pad.t+(h-pad.t-pad.b)*i/4;
    g.beginPath();g.moveTo(pad.l,y);g.lineTo(w-pad.r,y);g.stroke();
    g.textAlign='right';g.fillText(fmt(max*(4-i)/4),pad.l-6,y+4);}}
function groupedBars(id,labels,s1,s2,c1,c2){var p=prep(id);if(!p)return;
  var g=p.g,w=p.w,h=p.h,pad={l:46,r:8,t:10,b:22};
  var max=Math.max.apply(null,s1.concat(s2,[0.001]))*1.12;axes(g,w,h,pad,max);
  var n=labels.length,bw=(w-pad.l-pad.r)/n;
  for(var i=0;i<n;i++){var x0=pad.l+i*bw;
    var h1=(h-pad.t-pad.b)*(s1[i]/max),h2=(h-pad.t-pad.b)*(s2[i]/max);
    g.fillStyle=c1;g.fillRect(x0+bw*0.16,h-pad.b-h1,bw*0.3,h1);
    g.fillStyle=c2;g.fillRect(x0+bw*0.52,h-pad.b-h2,bw*0.3,h2);
    g.fillStyle=TXT;g.textAlign='center';g.fillText(labels[i],x0+bw/2,h-7);}}
function hbars(id,items){var p=prep(id);if(!p)return;var g=p.g,w=p.w,h=p.h;
  if(!items.length){g.fillStyle=TXT;g.fillText('Немає даних',20,30);return;}
  items=items.slice(0,7);
  var max=Math.max.apply(null,items.map(function(i){return i.s;}))*1.05;
  var rowH=Math.min(34,(h-10)/items.length);
  items.forEach(function(it,i){var y=8+i*rowH,bw=(w-190)*(it.s/max);
    g.fillStyle=i===0?GOLD:NAVY;g.fillRect(180,y,Math.max(bw,2),rowH-12);
    g.fillStyle='#22252c';g.textAlign='left';g.fillText(it.name,4,y+rowH/2-1);
    g.fillStyle=TXT;g.fillText(fmt(it.s),184+Math.max(bw,2),y+rowH/2-1);});}
function donut(id,parts,legendId){var p=prep(id);if(!p)return;var g=p.g,w=p.w,h=p.h;
  var keys=Object.keys(parts).filter(function(k){return parts[k]>0;});
  var total=keys.reduce(function(a,k){return a+parts[k];},0);
  var legend=document.getElementById(legendId);
  if(!total){g.fillStyle=TXT;g.fillText('Заборгованість відсутня',20,30);return;}
  var cx=w*0.32,cy=h/2,R=Math.min(w,h)*0.36,r=R*0.58,a=-Math.PI/2;
  keys.forEach(function(k,i){var frac=parts[k]/total,a2=a+frac*2*Math.PI;
    g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,a,a2);g.closePath();
    g.fillStyle=PIE[i%PIE.length];g.fill();a=a2;
    if(legend){var s=document.createElement('span');
      s.innerHTML='<span class="sw" style="background:'+PIE[i%PIE.length]+'"></span>'+k+': '+fmt(parts[k])+' ('+(frac*100).toFixed(1)+'%)';
      legend.appendChild(s);}});
  g.globalCompositeOperation='destination-out';
  g.beginPath();g.arc(cx,cy,r,0,2*Math.PI);g.fill();
  g.globalCompositeOperation='source-over';
  g.fillStyle='#22252c';g.textAlign='center';g.font='600 16px Georgia, serif';
  g.fillText(fmt(total)+' млн',cx,cy+2);
  g.font='11px system-ui, sans-serif';g.fillStyle=TXT;g.fillText('всього',cx,cy+18);}
function drawCharts(d){
  groupedBars('chFlow',d.months,d.treasury,d.reported,GOLD,NAVY);
  groupedBars('chIE',d.months,d.income,d.expenses,OK,BAD);
  donut('chDebt',d.debtParts,'debtLegend');
  hbars('chTop',d.top.map(function(t){return{name:t.name,s:t.s};}));
}

function pageContracts(q) {
  q = (q||'').toLowerCase();
  var rows = D.contracts.filter(function (c) {
    return !q || (c.contract_title+' '+c.manager_name+' '+c.asset_description).toLowerCase().indexOf(q)>=0;
  });
  var h = '<div class="toolbar"><h1 style="margin:0">Договори управління</h1><div class="grow"></div>' +
    '<div><label>Пошук</label><input type="text" id="q" value="'+esc(q)+'" placeholder="назва, управитель, актив" style="width:280px"></div>' +
    (canEdit('core') ? '<a class="btn btn-gold" href="#/new">+ Новий договір</a>' : '') + '</div>' +
    '<table class="data"><tr><th>№</th><th>Договір</th><th>Управитель</th><th>Актив</th><th class="num">Казначейство 2026, грн</th><th class="num">Борг, грн</th></tr>';
  rows.forEach(function (c) {
    var t=0,debt=null;
    for(var m=1;m<=12;m++){var r=rec(c.id,2026,m);if(r){t+=Number(r.treasury_transferred||0);
      if(r.debt_total!=null)debt=Number(r.debt_total);}}
    h+='<tr><td>'+c.seq_no+'</td><td><a href="#/contract/'+c.id+'">'+esc(c.contract_title)+'</a></td>' +
      '<td>'+esc(c.manager_name)+'</td><td>'+esc(c.asset_description).slice(0,90)+'</td>' +
      '<td class="num">'+money(t)+'</td>' +
      '<td class="num">'+(debt?'<span class="tag tag-bad">'+money(debt)+'</span>':'<span class="tag tag-ok">немає</span>')+'</td></tr>';
  });
  layout('contracts', h + '</table>');
  var inp=document.getElementById('q');
  inp.onkeydown=function(e){if(e.key==='Enter')pageContracts(inp.value);};
}

function pageCard(id) {
  var c = D.contracts.filter(function (x) { return x.id === id; })[0];
  if (!c) { location.hash = '#/contracts'; return; }
  var t=0,inc=0;
  for(var m=1;m<=12;m++){var r=rec(c.id,2026,m);if(r){t+=Number(r.treasury_transferred||0);inc+=Number(r.income_report||0);}}
  var lastDebt=null;for(var m2=12;m2>=1;m2--){var r2=rec(c.id,2026,m2);if(r2&&r2.debt_total!=null){lastDebt=r2.debt_total;break;}}
  function dl(rows){return '<dl class="def-list">'+rows.map(function(p){
    return '<dt>'+p[0]+'</dt><dd>'+(p[1]==null||p[1]===''?'—':esc(p[1]))+'</dd>';}).join('')+'</dl>';}
  var months='';
  for(var mm=1;mm<=12;mm++){var rr=rec(c.id,2026,mm);
    months+='<a class="month-cell'+(rr?' filled':'')+'" href="#/monthly/'+c.id+'/'+mm+'">' +
      '<div class="m-name">'+MONTHS[mm-1]+' 2026</div>' +
      '<div class="m-sum">'+(rr&&rr.treasury_transferred!=null?money(rr.treasury_transferred):(rr?'внесено':'—'))+'</div></a>';}
  var h='<div class="crumbs"><a href="#/contracts">Договори</a> / картка</div>' +
    '<h1>'+esc(c.contract_title)+'</h1>' +
    '<div class="kpi-row">' +
    '<div class="kpi"><div class="k-label">Перераховано 2026 (казначейство)</div><div class="k-value">'+money(t)+'</div><div class="k-sub">грн</div></div>' +
    '<div class="kpi"><div class="k-label">Дохід за звітами 2026</div><div class="k-value">'+money(inc)+'</div><div class="k-sub">грн</div></div>' +
    '<div class="kpi'+(lastDebt?' neg':'')+'"><div class="k-label">Заборгованість (остання звітна)</div><div class="k-value">'+money(lastDebt)+'</div><div class="k-sub">грн</div></div></div>' +
    '<div class="section-title"><h2>Постійні дані договору (графи 1–14)</h2><div class="rule"></div>' +
    (canEdit('core')?'<a class="btn btn-sm btn-ghost" href="#/edit/'+c.id+'">Редагувати</a>':'')+'</div>' +
    '<div class="panel">'+dl([
      ['2. Договір управління',c.contract_title],['3. Управитель',c.manager_name+(c.manager_code?' (код '+c.manager_code+')':'')],
      ['4. Актив',c.asset_description],['5. Ухвала (підстава)',c.ruling],
      ['6. Термін дії',c.validity],['7. Дата укладання',c.conclusion_date],
      ['8. Дата фактичної передачі',c.transfer_date],['9. Програма управління',c.program_status],
      ['10. Винагорода управителя (на місяць)',c.remuneration_terms],
      ['12. Гарантійний платіж (на місяць)',money(c.guarantee_monthly)+' грн'],
      ['11. Запланований обсяг надходжень',c.planned_monthly_budget]])+'</div>' +
    '<div class="section-title"><h2>Щомісячні показники 2026 (графи 15–32)</h2><div class="rule"></div></div>' +
    '<div class="month-grid">'+months+'</div>' +
    '<div class="section-title"><h2>Приписи та судова робота (графи 231–241)</h2><div class="rule"></div></div>' +
    '<div class="panel">'+dl([
      ['231. Припис / вимога',c.prescription_ref],['232. Сума заборгованості за приписом',c.prescription_debt_total!=null?money(c.prescription_debt_total)+' грн':null],
      ['236. Позов до суду',c.lawsuit_ref],['237. До стягнення всього',c.claim_total!=null?money(c.claim_total)+' грн':null],
      ['240. Стан розгляду справи',c.case_status],['241. Стан виконання рішення',c.enforcement_status]])+'</div>' +
    '<div class="section-title"><h2>Відповідальні виконавці (графи 242–245)</h2><div class="rule"></div></div>' +
    '<div class="panel">'+dl([['від ДМА',c.resp_dma],['від УКЕМ',c.resp_ukem],['від ДПЗ',c.resp_dpz],['від ДМС',c.resp_dms]])+'</div>';
  layout('contracts', h);
}

function pageMonthly(cid, m) {
  var c = D.contracts.filter(function (x) { return x.id === cid; })[0];
  if (!c) { location.hash = '#/contracts'; return; }
  var r = rec(cid, 2026, m) || {};
  var rows = MONTHLY_FIELDS.map(function (f) {
    var section = f[2], isText = f[3] === 'text';
    var editable = canEdit(section);
    var val = r[f[0]] == null ? '' : r[f[0]];
    return '<div><label>' + f[1] + (editable ? '' : ' <span class="hint">(інший підрозділ)</span>') + '</label>' +
      '<input type="text" data-f="' + f[0] + '" value="' + esc(val) + '"' + (editable ? '' : ' disabled') + '></div>';
  }).join('');
  var h = '<div class="crumbs"><a href="#/contracts">Договори</a> / <a href="#/contract/' + cid + '">картка</a> / ' + MONTHS[m-1] + ' 2026</div>' +
    '<h1>' + MONTHS[m-1] + ' 2026 — щомісячні показники</h1>' +
    '<div class="hint" style="margin-bottom:10px">' + esc(c.contract_title) + ' · ' + esc(c.manager_name) + '</div>' +
    (S.user.role === 'viewer' || S.user.role === 'urmz' ? '<div class="warn-note">Ваша роль — перегляд/перевірка: редагування недоступне.</div>' : '') +
    '<div class="panel"><div class="form-grid">' + rows + '</div>' +
    '<div class="form-actions"><button class="btn btn-gold" id="save">Зберегти</button>' +
    '<a class="btn btn-ghost" href="#/contract/' + cid + '">Назад</a></div>' +
    '<div class="hint" style="margin-top:10px">Числа можна вводити як 1 234,56. Доступні для редагування лише графи вашого підрозділу — так само права діють на сервері.</div></div>';
  layout('contracts', h);
  document.getElementById('save').onclick = function () {
    var key = cid + ':2026:' + m, obj = S.edits[key] || {};
    document.querySelectorAll('input[data-f]').forEach(function (inp) {
      if (inp.disabled) return;
      var f = inp.getAttribute('data-f'), v = inp.value.trim();
      var isText = f === 'debt_date_info' || f === 'monitoring_debt_period';
      if (v === '') { obj[f] = null; return; }
      if (isText) { obj[f] = v; return; }
      var n = Number(v.replace(/\s|\u00a0/g, '').replace(',', '.'));
      obj[f] = isNaN(n) ? v : n;
    });
    S.edits[key] = obj; persist();
    location.hash = '#/contract/' + cid;
  };
}

function pageEditCore(id) {
  var c = D.contracts.filter(function (x) { return x.id === id; })[0];
  if (!c || !canEdit('core')) { location.hash = '#/contract/' + id; return; }
  var F = [['contract_title','2. Договір управління'],['manager_name','3. Управитель'],
    ['asset_description','4. Актив','ta'],['ruling','5. Ухвала','ta'],['validity','6. Термін дії'],
    ['conclusion_date','7. Дата укладання'],['transfer_date','8. Дата передачі'],
    ['program_status','9. Програма управління'],['remuneration_terms','10. Винагорода'],
    ['planned_monthly_budget','11. Запланований обсяг'],['guarantee_monthly','12. Гарантійний платіж, грн']];
  var rows = F.map(function (f) {
    var v = c[f[0]] == null ? '' : c[f[0]];
    return '<div' + (f[2]==='ta'?' class="full"':'') + '><label>' + f[1] + '</label>' +
      (f[2]==='ta' ? '<textarea data-f="'+f[0]+'">'+esc(v)+'</textarea>'
                   : '<input type="text" data-f="'+f[0]+'" value="'+esc(v)+'">') + '</div>';
  }).join('');
  layout('contracts', '<div class="crumbs"><a href="#/contract/'+id+'">картка</a> / редагування</div>' +
    '<h1>Редагування договору</h1><div class="panel"><div class="form-grid">'+rows+'</div>' +
    '<div class="form-actions"><button class="btn btn-gold" id="save">Зберегти</button>' +
    '<a class="btn btn-ghost" href="#/contract/'+id+'">Скасувати</a></div></div>');
  document.getElementById('save').onclick = function () {
    document.querySelectorAll('[data-f]').forEach(function (inp) {
      var f = inp.getAttribute('data-f'), v = inp.value.trim();
      c[f] = f==='guarantee_monthly' && v!=='' ? Number(v.replace(/\s/g,'').replace(',','.')) : v;
    });
    location.hash = '#/contract/' + id;
  };
}

function pageNew() {
  if (!canEdit('core')) { location.hash = '#/contracts'; return; }
  var id = Math.max.apply(null, D.contracts.map(function(c){return c.id;})) + 1;
  D.contracts.push({id:id, seq_no:D.contracts.length+1, contract_title:'Новий договір від ' + new Date().toLocaleDateString('uk-UA'),
    manager_name:'', asset_description:'', ruling:'', validity:'', conclusion_date:'', transfer_date:'',
    program_status:'', remuneration_terms:'', planned_monthly_budget:'', guarantee_monthly:null});
  location.hash = '#/edit/' + id;
}

function pageReport() {
  layout('report', '<h1>Головна Таблиця (звіт xlsx)</h1>' +
    '<div class="panel"><p>У серверній версії звіт формується з бази даних за обраний рік і звітний місяць — ' +
    '245 граф, шапка, формули (гр. 13, 19, 22) та підсумковий рядок «РАЗОМ», повністю 1-в-1 з додатком до Інструкції.</p>' +
    '<p>У статичній демо-версії доступний зразок файла, сформованого системою з цих самих демонстраційних даних:</p>' +
    '<div class="form-actions"><a class="btn btn-gold" href="files/Головна_Таблиця_демо_2026.xlsx" download>Завантажити зразок xlsx</a></div>' +
    '<div class="warn-note">Формування довільного періоду, реальні дані та журнал вивантажень працюють лише на сервері АРМА.</div></div>');
}

function pageAdmin() {
  if (S.user.role !== 'admin') { location.hash = '#/dashboard'; return; }
  var rows = D.users.map(function (u) {
    return '<tr><td>' + u.username + '</td><td>' + esc(u.full_name) + '</td><td>' + esc(u.email) + '</td>' +
      '<td><span class="tag tag-mut">' + u.role + '</span> ' + esc(ROLE_NAMES[u.role]) + '</td></tr>';
  }).join('');
  layout('admin', '<h1>Користувачі та ролі</h1>' +
    '<div class="warn-note">У серверній версії тут створюються облікові записи: логін, ПІБ, офіційна поштова адреса та роль. ' +
    'Тимчасовий пароль показується один раз; відновлення — одноразовим посиланням на офіційну пошту. Ведеться журнал дій.</div>' +
    '<table class="data"><tr><th>Логін</th><th>ПІБ</th><th>Офіційна пошта</th><th>Роль</th></tr>' + rows + '</table>');
}

/* ---- маршрути ---- */
function route() {
  var h = location.hash || '#/login';
  if (!S.user && h !== '#/login') { location.hash = '#/login'; return; }
  var p = h.slice(2).split('/');
  if (p[0] === 'login') return pageLogin();
  if (p[0] === 'dashboard') return pageDashboard();
  if (p[0] === 'contracts') return pageContracts('');
  if (p[0] === 'contract') return pageCard(Number(p[1]));
  if (p[0] === 'monthly') return pageMonthly(Number(p[1]), Number(p[2]));
  if (p[0] === 'edit') return pageEditCore(Number(p[1]));
  if (p[0] === 'new') return pageNew();
  if (p[0] === 'report') return pageReport();
  if (p[0] === 'admin') return pageAdmin();
  pageDashboard();
}
window.addEventListener('hashchange', route);
route();
})();
