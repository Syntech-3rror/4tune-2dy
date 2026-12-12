// 가계부: 사용자의 비공개 구글시트(Apps Script 웹앱)를 이 기기에서만 읽고 쓴다.
// 연결 주소·키·받아 둔 데이터는 이 기기 localStorage에만 있다. 공개 저장소에는 가계부 숫자가 없다.
{
const $=id=>document.getElementById(id);
const LS={url:'budget.url',key:'budget.key',cache:'budget.cache',start:'budget.startDay'};
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(typeof v==='number')return v;if(typeof v!=='string')return NaN;const t=v.replace(/[,\s원만$]/g,'');return t!==''&&!isNaN(+t)?+t:NaN};
const krw=v=>{v=Math.round(v);const a=Math.abs(v),s=v<0?'−':'';if(a>=1e8){const e=Math.floor(a/1e8),m=Math.round(a%1e8/1e4);return s+e+'억'+(m?' '+m.toLocaleString('ko-KR')+'만':'')}if(a>=1e4)return s+Math.round(a/1e4).toLocaleString('ko-KR')+'만';return s+a.toLocaleString('ko-KR')+'원'};
const man=v=>krw(v*1e4);
const won=v=>Math.round(v).toLocaleString('ko-KR')+'원';
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pd=s=>{const m=String(s).match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);return m?new Date(+m[1],+m[2]-1,+m[3]):null};
window.fmtKRW=krw;window.fmtMan=man;
let data=null,offset=0;

const setStatus=(t,err)=>{const s=$('bst');s.textContent=t||'';s.className='note'+(err?' err':'')};
const sheet=name=>{const s=(data?.sheets||[]).find(x=>x.name===name);if(!s)return null;const v=(s.values||[]).filter(r=>r.some(c=>c!==''&&c!=null));return v.length?{head:v[0],rows:v.slice(1)}:null};
const col=(t,re)=>t.head.findIndex(h=>re.test(String(h)));
const startDay=()=>Math.min(28,Math.max(1,+localStorage.getItem(LS.start)||25));

function api(params){
  const url=localStorage.getItem(LS.url),key=localStorage.getItem(LS.key);
  const u=new URL(url);u.searchParams.set('key',key);for(const k in params)u.searchParams.set(k,params[k]);u.searchParams.set('t',Date.now());
  return fetch(u,{redirect:'follow'}).then(r=>r.json()).then(j=>{if(j.error)throw new Error(j.error==='unauthorized'?'키가 맞지 않아요':j.error);return j});
}
async function load(){
  if(!localStorage.getItem(LS.url)||!localStorage.getItem(LS.key)){$('bsetup').hidden=false;$('bview').hidden=true;setStatus('구글시트를 아직 연결하지 않았어요.');return}
  $('bsetup').hidden=true;  setStatus('구글시트에서 불러오는 중…');
  try{const j=await api({});data=j;localStorage.setItem(LS.cache,JSON.stringify(j));setStatus(`${new Date(j.updated).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}에 불러옴`)}
  catch(e){if(!data){const c=localStorage.getItem(LS.cache);if(c)data=JSON.parse(c)}setStatus(`불러오지 못했어요(${e.message}).`+(data?' 마지막으로 받은 내용이에요.':''),true)}
  render();
}

// 한 달 기간: 시작일(월급날) 기준
function period(off){
  const sd=startDay(),t=new Date();let y=t.getFullYear(),m=t.getMonth();if(t.getDate()<sd)m--;m+=off;
  const s=new Date(y,m,sd),e=new Date(y,m+1,sd-1);return {s,e,label:sd===1?`${s.getFullYear()}년 ${s.getMonth()+1}월`:`${s.getMonth()+1}/${s.getDate()} ~ ${e.getMonth()+1}/${e.getDate()}`};
}
function spendRows(){const t=sheet('지출');if(!t)return [];const di=col(t,/날짜/),ci=col(t,/분류/),ai=col(t,/금액/),mi=col(t,/메모/),pi=col(t,/결제/);
  return t.rows.map((r,i)=>({row:i+2,date:pd(r[di]),ds:String(r[di]).slice(0,10),cat:String(r[ci]||'기타'),amt:num(r[ai]),memo:r[mi]??'',pay:r[pi]??''})).filter(x=>x.date&&!isNaN(x.amt))}
function budgets(){const t=sheet('예산');if(!t)return [];const ci=col(t,/분류/),ai=col(t,/예산/);return t.rows.map(r=>({cat:String(r[ci]),amt:num(r[ai])})).filter(x=>x.cat&&!isNaN(x.amt))}
function fixed(){const t=sheet('고정지출');if(!t)return [];const ni=col(t,/이름/),di=col(t,/일\)?$/),ai=col(t,/금액/),ki=col(t,/구분/),ci=col(t,/계좌/);
  return t.rows.map(r=>({name:String(r[ni]||''),day:num(r[di]),amt:num(r[ai]),kind:String(r[ki]||'지출'),acct:r[ci]??''})).filter(x=>x.name&&!isNaN(x.day))}
function fixedIn(s,e){const out=[];for(const f of fixed()){for(let d=new Date(s.getFullYear(),s.getMonth(),1);d<=e;d=new Date(d.getFullYear(),d.getMonth()+1,1)){
  const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),dd=new Date(d.getFullYear(),d.getMonth(),Math.min(f.day,last));if(dd>=s&&dd<=e)out.push({...f,date:dd})}}
  return out.sort((a,b)=>a.date-b.date)}
function netWorth(){const t=sheet('순자산');if(!t)return null;const ni=col(t,/^순자산/);if(ni<0)return null;
  const rows=t.rows.filter(r=>!isNaN(num(r[ni])));if(!rows.length)return null;const L=rows[rows.length-1],P=rows[rows.length-2];
  return {head:t.head,rows,ni,last:L,prev:P,val:num(L[ni]),diff:P?num(L[ni])-num(P[ni]):null}}
function goals(){const t=sheet('목표');if(!t)return [];const n=col(t,/^목표$/),s=col(t,/시작/),c=col(t,/지금/),g=col(t,/^목표\(/),d=col(t,/기한/);
  return t.rows.map(r=>{const st=num(r[s]),cu=num(r[c]),go=num(r[g]);return {name:r[n],st,cu,go,due:r[d],p:Math.max(0,Math.min(1,(cu-st)/((go-st)||1)))}}).filter(x=>x.name&&!isNaN(x.cu))}
function holdings(){const t=sheet('보유');if(!t)return null;const q=window.MARKET?.quotes||{},fx=q['KRW=X']?.price||0;
  const ni=col(t,/종목/),qi=col(t,/수량/),vi=col(t,/평가액/),bi=col(t,/산 돈/),ai=col(t,/계좌/);
  const items=t.rows.filter(r=>r[ni]).map(r=>{const sym=String(r[ni]).trim().toUpperCase(),qs=q[sym]||q[sym+'-USD'],qty=num(r[qi]);
    let v=num(r[vi])*1e4,live=false,chg=null;if(!isNaN(qty)&&qs&&fx){v=qty*qs.price*fx;live=true;chg=qs.chg}
    return {name:String(r[ni]),v,cost:num(r[bi])*1e4,live,chg,acct:r[ai]??''}}).filter(x=>!isNaN(x.v));
  const total=items.reduce((a,x)=>a+x.v,0),withCost=items.filter(x=>!isNaN(x.cost));
  return {items:items.sort((a,b)=>b.v-a.v),total,cost:withCost.reduce((a,x)=>a+x.cost,0),costV:withCost.reduce((a,x)=>a+x.v,0),fx}}
window.holdings=()=>data&&holdings();
window.budgetSummary=()=>{
  if(!data)return null;const P=period(0),sp=spendRows().filter(x=>x.date>=P.s&&x.date<=P.e),bs=budgets();
  const t=new Date(),t0=new Date(t.getFullYear(),t.getMonth(),t.getDate()),t7=new Date(t0);t7.setDate(t7.getDate()+7);
  return {P,spent:sp.reduce((a,x)=>a+x.amt,0),budget:bs.reduce((a,x)=>a+x.amt,0),count:sp.length,days:Math.round((P.e-t0)/864e5)+1,due:fixedIn(t0,t7),nw:netWorth(),goals:goals()};
};

const bar=(p,cls)=>`<div class="bar ${cls||''}"><i style="width:${Math.max(0,Math.min(100,p*100)).toFixed(1)}%"></i></div>`;
window.barHTML=bar;

function render(){
  if(!data){$('bview').hidden=true;$('fab').hidden=true;window.renderHome&&renderHome();return}
  $('bview').hidden=false;$('fab').hidden=false;
  const P=period(offset);$('plabel').textContent=P.label;$('pnext').disabled=offset>=0;
  const all=spendRows(),sp=all.filter(x=>x.date>=P.s&&x.date<=P.e).sort((a,b)=>b.date-a.date||b.row-a.row),bs=budgets();
  const spent=sp.reduce((a,x)=>a+x.amt,0),budget=bs.reduce((a,x)=>a+x.amt,0);
  const today=new Date(),t0=new Date(today.getFullYear(),today.getMonth(),today.getDate());
  const daysAll=Math.round((P.e-P.s)/864e5)+1,daysLeft=offset===0?Math.round((P.e-t0)/864e5)+1:0;
  const spentDays=new Set(sp.map(x=>x.ds)),elapsed=offset===0?Math.round((t0-P.s)/864e5)+1:daysAll;
  const F=[['key','쓴 돈',krw(spent),budget?`예산 ${krw(budget)}의 ${Math.round(spent/budget*100)}%`:'예산 탭을 채우면 비교해요'],
    ['','남은 예산',budget?krw(budget-spent):'–',offset===0&&budget?`${daysLeft}일 남음 · 하루 ${krw(Math.max(0,(budget-spent)/Math.max(1,daysLeft)))}`:''],
    ['','무지출',`${Math.max(0,elapsed-spentDays.size)}일`,`${elapsed}일 중`],
    ['','기록',`${sp.length}건`,sp.length?`건당 ${krw(spent/sp.length)}`:'＋ 버튼으로 입력']];
  $('bsum').innerHTML=F.map(f=>`<div class="fig ${f[0]}"><span>${f[1]}</span><b>${f[2]}</b><small>${f[3]}</small></div>`).join('');
  const by={};for(const x of sp)by[x.cat]=(by[x.cat]||0)+x.amt;
  const cats=[...bs.map(b=>b.cat),...Object.keys(by).filter(c=>!bs.some(b=>b.cat===c))];
  const pace=offset===0?elapsed/daysAll:1;
  $('bcats').innerHTML=cats.length?cats.map(c=>{const b=bs.find(x=>x.cat===c)?.amt||0,s=by[c]||0,r=b?s/b:(s?1.01:0);
    return `<div class="cat"><div class="ch"><b>${esc(c)}</b><span>${krw(s)}${b?` / ${krw(b)}`:''}</span></div>${bar(r,r>1?'over':r>pace+.1?'warn':'')}</div>`}).join(''):'<p class="note">시트 \'예산\' 탭에 분류와 월 예산을 넣어 주세요.</p>';
  const fx=fixedIn(P.s,P.e),inc=fx.filter(f=>f.kind==='수입').reduce((a,f)=>a+f.amt,0),out=fx.filter(f=>f.kind!=='수입').reduce((a,f)=>a+f.amt,0);
  $('bfixed').innerHTML=fx.length?fx.map(f=>`<li class="${f.date<t0?'past':''}"><span class="d">${f.date.getMonth()+1}/${f.date.getDate()}</span><span class="n">${esc(f.name)}<small>${esc(f.acct)}</small></span><b class="${f.kind==='수입'?'up':''}">${f.kind==='수입'?'+':'−'}${krw(f.amt)}</b></li>`).join('')+
    `<li class="sum"><span class="d"></span><span class="n">합계</span><b>+${krw(inc)} / −${krw(out)}</b></li>`:'<li class="note">시트 \'고정지출\' 탭을 채우면 보여요.</li>';
  $('bspend').innerHTML=sp.length?sp.slice(0,80).map(x=>`<li><span class="d">${x.date.getMonth()+1}/${x.date.getDate()}</span><span class="n">${esc(x.memo||x.cat)}<small>${esc(x.cat)}${x.pay?' · '+esc(x.pay):''}</small></span><b>${won(x.amt)}</b><button class="icon del" data-row="${x.row}" data-date="${x.ds}" data-amt="${x.amt}" aria-label="삭제">×</button></li>`).join(''):'<li class="note">이 기간 지출 기록이 없어요. 오른쪽 아래 ＋로 입력해요.</li>';
  const N=netWorth();
  if(N){const parts=N.head.map((h,i)=>({h,i,v:num(N.last[i])})).filter(o=>o.i>0&&o.i!==N.ni&&!isNaN(o.v));
    const pos=parts.filter(o=>o.v>0),neg=parts.filter(o=>o.v<0),tot=pos.reduce((a,o)=>a+o.v,0),pal=['--q','--l2','--l3','--g1','--g2','--g3'];
    $('bnw').innerHTML=`<div class="figs"><div class="fig key"><span>순자산 · ${esc(String(N.last[0]).slice(0,10))}</span><b>${man(N.val)}</b>${N.diff!=null?`<small>직전 기록 대비 ${N.diff>=0?'+':''}${man(N.diff)}</small>`:''}</div></div>
      <div class="stack">${pos.map((o,k)=>`<i style="flex:${o.v};background:var(${pal[k%pal.length]})"></i>`).join('')}</div>
      <div class="leg">${pos.map((o,k)=>`<span><i style="background:var(${pal[k%pal.length]})"></i>${esc(o.h)} ${man(o.v)} (${Math.round(o.v/tot*100)}%)</span>`).join('')}${neg.map(o=>`<span><i style="background:var(--dn)"></i>${esc(o.h)} ${man(o.v)}</span>`).join('')}</div>
      <div class="chart" id="nwc"></div>`;
    line($('nwc'),N.rows.map(r=>[String(r[0]).slice(0,10),num(r[N.ni])]),man);
  }else $('bnw').innerHTML='<p class="note">시트 \'순자산\' 탭이 없어요.</p>';
  const G=goals();
  $('bgoal').innerHTML=G.length?G.map(g=>`<div class="cat"><div class="ch"><b>${esc(g.name)}</b><span>${man(g.cu)} → ${man(g.go)}${g.due?` · ${esc(String(g.due).slice(0,10))}`:''}</span></div>${bar(g.p)}<small class="note">${Math.round(g.p*100)}% 왔어요</small></div>`).join(''):'<p class="note">시트 \'목표\' 탭을 채우면 보여요.</p>';
  const M=sheet('월별 생활비');
  if(M){const ys=M.head.slice(1),cs=['--mut','--l2','--q'];$('bmonthly').innerHTML=`<div class="leg">${ys.map((y,k)=>`<span><i style="background:var(${cs[k%3]})"></i>${esc(y)}</span>`).join('')}</div><div class="chart" id="mc"></div>`;
    bars($('mc'),M.rows.map(r=>String(r[0])),ys.map((y,k)=>({c:cs[k%3],v:M.rows.map(r=>num(r[k+1]))})))}
  else $('bmonthly').innerHTML='';
  const known=['예산','지출','고정지출','목표','순자산','월별 생활비','보유'];
  $('bextra').innerHTML=(data.sheets||[]).filter(s=>!known.includes(s.name)).map(s=>{const v=(s.values||[]).filter(r=>r.some(c=>c!==''));if(!v.length)return '';
    return `<h2>${esc(s.name)}</h2><div class="scroll"><table><thead><tr>${v[0].map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${v.slice(1).map(r=>`<tr>${v[0].map((_,i)=>`<td>${i&&!isNaN(num(r[i]))?num(r[i]).toLocaleString('ko-KR'):esc(r[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}).join('');
  window.renderHome&&renderHome();window.renderHold&&renderHold();
}

function line(box,pts,fmt){
  pts=pts.filter(p=>!isNaN(p[1]));if(pts.length<2){box.innerHTML='';return}
  const W=box.clientWidth||340,H=Math.max(180,Math.min(260,W*.45)),m={l:64,r:14,t:12,b:26};
  const vs=pts.map(p=>p[1]);let lo=Math.min(...vs),hi=Math.max(...vs);const pad=(hi-lo)*.15||Math.abs(hi)*.05||1;lo-=pad;hi+=pad;
  const fx=i=>m.l+i/(pts.length-1)*(W-m.l-m.r),fy=v=>H-m.b-(v-lo)/(hi-lo)*(H-m.t-m.b);
  let g='';for(let k=0;k<=3;k++){const v=lo+(hi-lo)*k/3,y=fy(v);g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y}" y2="${y}" stroke="${css('--line')}"/><text x="${m.l-6}" y="${y+4}" text-anchor="end">${fmt(v)}</text>`}
  const ev=Math.ceil(pts.length/4);pts.forEach((p,i)=>{if(i%ev===0||i===pts.length-1)g+=`<text x="${fx(i)}" y="${H-6}" text-anchor="${i===pts.length-1?'end':i===0?'start':'middle'}">${esc(p[0].slice(2))}</text>`});
  g+=`<path d="${pts.map((p,i)=>(i?'L':'M')+fx(i).toFixed(1)+' '+fy(p[1]).toFixed(1)).join('')}" fill="none" stroke="${css('--q')}" stroke-width="2.4"/>`;
  g+=pts.map((p,i)=>`<circle cx="${fx(i)}" cy="${fy(p[1])}" r="3.5" fill="${css('--q')}"><title>${esc(p[0])} ${fmt(p[1])}</title></circle>`).join('');
  box.innerHTML=`<svg height="${H}">${g}</svg>`;
}
function bars(box,labels,series){
  const W=box.clientWidth||340,H=Math.max(200,Math.min(280,W*.5)),m={l:44,r:8,t:10,b:24};
  const mx=Math.max(...series.flatMap(s=>s.v.filter(v=>!isNaN(v))),1),n=labels.length,gw=(W-m.l-m.r)/n,bw=Math.min(14,gw/(series.length+1));
  const fy=v=>H-m.b-v/mx*(H-m.t-m.b);let g='';
  for(let k=0;k<=3;k++){const v=mx*k/3,y=fy(v);g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y}" y2="${y}" stroke="${css('--line')}"/><text x="${m.l-6}" y="${y+4}" text-anchor="end">${Math.round(v).toLocaleString('ko-KR')}</text>`}
  labels.forEach((l,i)=>{const x0=m.l+gw*i+gw/2-bw*series.length/2;series.forEach((s,k)=>{const v=s.v[i];if(isNaN(v))return;g+=`<rect x="${x0+k*bw}" y="${fy(v)}" width="${bw-1}" height="${H-m.b-fy(v)}" rx="2" fill="${css(s.c)}"><title>${esc(l)} ${v.toLocaleString('ko-KR')}만</title></rect>`});
    g+=`<text x="${m.l+gw*i+gw/2}" y="${H-6}" text-anchor="middle">${esc(l.replace('월',''))}</text>`});
  box.innerHTML=`<svg height="${H}">${g}</svg><p class="note">단위 만원</p>`;
}

// 지출 입력
$('fab').onclick=()=>{const bs=budgets(),all=spendRows();
  $('fCat').innerHTML=[...new Set([...bs.map(b=>b.cat),...all.map(x=>x.cat),'기타'])].map(c=>`<option>${esc(c)}</option>`).join('');
  $('memoList').innerHTML=[...new Set(all.map(x=>x.memo).filter(Boolean))].slice(-50).map(m=>`<option value="${esc(m)}">`).join('');
  $('payList').innerHTML=[...new Set([...all.map(x=>x.pay),...fixed().filter(f=>/카드|BLISS/.test(f.name)).map(f=>f.name)].filter(Boolean))].map(m=>`<option value="${esc(m)}">`).join('');
  $('fDate').value=ymd(new Date());$('fAmt').value='';$('fMemo').value='';$('fErr').textContent='';$('addDlg').showModal();setTimeout(()=>$('fAmt').focus(),50)};
$('fAmt').oninput=e=>{const n=e.target.value.replace(/[^0-9]/g,'');e.target.value=n?(+n).toLocaleString('ko-KR'):''};
$('addForm').onsubmit=async e=>{
  if(e.submitter?.value!=='save')return;e.preventDefault();
  const amount=+$('fAmt').value.replace(/[^0-9]/g,'');if(!amount){$('fErr').textContent='금액을 넣어 주세요.';return}
  $('fSave').disabled=true;$('fErr').textContent='저장하는 중…';
  try{if(data&&data.version!==2)throw new Error('시트의 Apps Script를 새 버전으로 다시 배포해야 입력돼요');
    await api({action:'add',date:$('fDate').value,cat:$('fCat').value,amount,memo:$('fMemo').value,pay:$('fPay').value});
    $('addDlg').close();await load()}
  catch(err){$('fErr').textContent='저장하지 못했어요: '+err.message}
  finally{$('fSave').disabled=false}};
$('bspend').onclick=async e=>{const b=e.target.closest('.del');if(!b)return;if(!confirm('이 지출을 시트에서 지울까요?'))return;
  try{await api({action:'delete',row:b.dataset.row,date:b.dataset.date,amount:b.dataset.amt});await load()}catch(err){setStatus('지우지 못했어요: '+err.message,true)}};

// 설정
$('bsave').onclick=()=>{const url=$('burl').value.trim(),key=$('bkey').value.trim();
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)){setStatus('주소는 https://script.google.com/ 으로 시작해야 해요.',true);return}
  if(!key){setStatus('키를 넣어 주세요.',true);return}
  localStorage.setItem(LS.url,url);localStorage.setItem(LS.key,key);$('bsetup').hidden=true;load()};
$('bedit').onclick=()=>{$('burl').value=localStorage.getItem(LS.url)||'';$('bkey').value=localStorage.getItem(LS.key)||'';$('bstart').value=startDay();$('bsetup').hidden=false;$('bsetup').scrollIntoView({behavior:'smooth'})};
$('bclose').onclick=()=>{$('bsetup').hidden=true};
$('bstart').onchange=e=>{localStorage.setItem(LS.start,Math.min(28,Math.max(1,+e.target.value||25)));offset=0;render()};
$('bforget').onclick=()=>{if(!confirm('이 기기에 저장된 연결 정보와 가계부를 지울까요? 시트는 그대로예요.'))return;Object.values(LS).forEach(k=>localStorage.removeItem(k));data=null;$('burl').value='';$('bkey').value='';setStatus('이 기기에서 지웠어요.');render()};
$('breload').onclick=load;
$('pprev').onclick=()=>{offset--;render()};$('pnext').onclick=()=>{if(offset<0){offset++;render()}};

// 설정 링크(#budget?u=…&k=…): 이 기기에 저장하고 주소창에서 지움. # 뒤는 서버로 안 감
{const h=location.hash,i=h.indexOf('?');if(h.startsWith('#budget')&&i>0){const q=new URLSearchParams(h.slice(i+1));
  if(q.get('u'))localStorage.setItem(LS.url,q.get('u'));if(q.get('k'))localStorage.setItem(LS.key,q.get('k'));
  history.replaceState(null,'',location.pathname+'#budget')}}
{const c=localStorage.getItem(LS.cache);if(c)try{data=JSON.parse(c)}catch(e){}}
let loaded=false;
window.openBudget=()=>{if(!loaded){loaded=true;load()}else render()};
if(localStorage.getItem(LS.url)){loaded=true;load()}
addEventListener('market',()=>{window.renderHold&&renderHold();window.renderHome&&renderHome()});
}
