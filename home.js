// 홈 화면과 투자 탭의 '내 투자' 카드
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 한국 주식 앱 기준: 0 이상 빨강(up), 0 미만 파랑(dn). 표시 반올림 뒤 부호로 판단
const r1=x=>Math.round(x*1000)/10||0,pc=x=>{const v=r1(x);return (v>0?'+':'')+v.toFixed(1)+'%'},pcls=x=>r1(x)>=0?'up':'dn';
const set=(id,num,small)=>{const c=$(id);c.querySelector('.num').textContent=num;c.querySelector('small').innerHTML=small||''};

window.renderHome=()=>{
  const K=window.fmtKRW,M=window.fmtMan;
  // 적립 종목
  const S=window.signalInfo&&signalInfo();
  if(S){const c={QQQ:'--q',QLD:'--l2',TQQQ:'--l3'}[S.name];$('h-sig').querySelector('.num').innerHTML=`<span class="tag" style="background:var(${c})">${S.name}</span>`;
    const BP=window.buyPlan&&buyPlan();$('h-sig').querySelector('small').textContent=BP?(([BP.repay?`마통 ${Math.round(BP.repay)}만원`:'',...BP.items.map(x=>`${x.sym} ${Math.round(x.man).toLocaleString('ko-KR')}만원(약 ${x.sh!=null?(x.sh<10?Math.floor(x.sh*10)/10:Math.floor(x.sh)):'-'}주)`)].filter(Boolean).join(' + ')||'이번 달 적립 0원')+` · ${S.next}`):`QQQ $${S.px.toFixed(2)} · 200일선 ${pc(S.px/S.m2-1)}`;}
  const Q=window.qldWeekly&&qldWeekly();
  if(Q){const z={above:['대기','--mut'],between:['매수 구간','--l2'],below:['강한 매수','--l3']}[Q.zone];$('h-qw').querySelector('.num').innerHTML=`<span class="tag" style="background:var(${z[1]})">${z[0]}</span>`;
    $('h-qw').querySelector('small').textContent=`QLD $${Q.close.toFixed(2)} · 120주선 ${pc(Q.close/Q.ma120-1)} · 200주선 ${pc(Q.close/Q.ma200-1)}`}

  const T=window.todayPlan&&todayPlan();
  if(T){const K2=x=>Math.round(x).toLocaleString('ko-KR')+'만원',shs=x=>x.sh!=null?`약 ${x.sh<10?Math.floor(x.sh*10)/10:Math.floor(x.sh)}주`:'';
    let h=`<span class="lbl">오늘 살 것 · ${T.today}</span>`;
    if(T.acts.length){const tot=T.acts.reduce((a,x)=>a+x.man,0);
      h+=`<b class="num">${K2(tot)}</b><ul class="list">${T.acts.map(a=>`<li><span class="n"><b>${a.sym}</b><small>${esc(a.why)}</small></span><span class="r"><b>${K2(a.man)}</b><small>${a.loan?'계좌로 넣기':shs(a)+' · $'+a.price.toFixed(2)}</small></span><button class="btn ghost sm" onclick="markBought('${a.key}')">샀어요</button></li>`).join('')}</ul>
      <small>${T.isDay?'오늘 밤 미국장에서 사요(한국 시간 23:30 개장).':'추가 매수 신호예요. 여유 자금이 있을 때만.'} 주 수는 전날 종가·환율 기준 대략값.</small>`}
    else{const nx=T.P.R.map(x=>`${x.sym} ${K2(x.man)}`).concat(T.P.items.map(x=>`${x.sym} ${K2(x.man)}(${shs(x)})`)).join(' + ');
      h+=!nx?`<b class="num">살 것 없음</b><small>이번 달은 적립 가능액이 0원이에요. 수입·지출은 자산 탭 '돈 흐름 · 적립 계획'에서 볼 수 있어요.</small>`:T.isDay?`<b class="num">오늘 적립 끝</b><small>다음 적립일은 내일 아침 데이터가 갱신되면 보여요.</small>`:`<b class="num">살 것 없음</b><small>다음 적립일 ${T.next} (${T.dleft}일 뒤)에 ${nx}</small>`}
    if(T.ath)h+=`<p class="warn">오늘 QQQ 종가 신고가예요. 갖고 있는 QLD·TQQQ를 전부 QQQ로 바꾸는 날이에요.</p>`;
    const DA=window.dcaAdvice&&dcaAdvice();if(DA&&DA.out.length)h+=`<p class="note" style="margin-top:10px">주식모으기: ${DA.out[0].t}</p>`;
    $('h-today').innerHTML=h}
  const KD=window.stackPlan&&stackPlan(),DA2=window.dcaAdvice&&dcaAdvice(),q=window.MARKET?.quotes||{};
  if(KD){const day=KD.list.filter(x=>x.cycle==='매일').reduce((s,x)=>s+x.each,0);$('h-dca').hidden=false;
    $('h-dca').innerHTML=`<span class="lbl">주식모으기${KD.est?' (추정)':''}</span><b class="num">하루 ${day.toLocaleString('ko-KR')}원</b><small>월 약 ${Math.round(KD.month/1e4)}만 · ${KD.list.length}종목</small>
     <div class="dchips">${KD.list.map(x=>{return `<span class="dchip"><b>${esc(x.sym)}</b> ${x.cycle==='매일'?'':x.cycle+' '}${(x.each/1e4).toFixed(x.each%10000?1:0)}만</span>`}).join('')}</div>
     ${DA2&&DA2.out.length?`<small class="dadv">${esc(DA2.out[DA2.out.length>1&&DA2.out[0].k==='swap'?0:0].t)}</small>`:''}`}
  const B=window.budgetSummary&&budgetSummary();
  const CK=window.numChecks&&numChecks(),cw=CK?CK.filter(x=>x.lvl==='warn'):[];$('h-chk').hidden=!cw.length;
  if(cw.length)$('h-chk').innerHTML=`<span class="lbl">숫자 점검 · 확인할 것 ${cw.length}개</span><small>${esc(cw[0].t)}${cw.length>1?` 외 ${cw.length-1}개`:''} ›</small>`;
  if(!B){return}
  // 이번 달 지출
  const r=B.budget>0?B.spent/B.budget:B.fb&&B.spent>0?1.01:0;
  set('h-spend',K(B.spent),B.fb&&B.budget<=0?`고정비를 빼면 쓸 수 있는 돈이 ${K(B.budget)}이에요`:B.budget?`${B.fb?'쓸 수 있는 돈':'예산'} ${K(B.budget)} 중 ${Math.round(r*100)}% · ${B.days}일 남음 · 하루 ${K(Math.max(0,(B.budget-B.spent)/Math.max(1,B.days)))}`:'시트 예산 탭을 채우면 비교해요');
  $('h-spend').querySelector('.bar i').style.width=Math.min(100,r*100)+'%';$('h-spend').querySelector('.bar').className='bar'+(r>1?' over':'');
  $('h-spend').querySelector('.lbl').textContent=`이번 달 사용한 금액 (${B.P.label})`;
  if(B.nw)set('h-nw',M(B.nw.val),`${esc(String(B.nw.last[0]).slice(0,10))} 기록${B.nw.diff!=null?` · 직전 대비 ${B.nw.diff>=0?'+':''}${M(B.nw.diff)}`:''}`);
  const H=window.holdings&&holdings();
  if(H&&H.items.length)set('h-hold',K(H.total),H.cost?`산 돈 대비 <i class="${pcls(H.costV/H.cost-1)}">${pc(H.costV/H.cost-1)}</i> · ${H.items.filter(x=>x.live).length?'시세 반영':'시트 평가액 기준'}`:'');
  // 다가오는 7일
  const today=new Date();today.setHours(0,0,0,0);
  $('h-due').innerHTML=B.due.length?B.due.map(f=>{const dd=Math.round((f.date-today)/864e5);return `<li><span class="d">${dd===0?'오늘':dd===1?'내일':(f.date.getMonth()+1)+'/'+f.date.getDate()}</span><span class="n">${esc(f.name)}<small>${esc(f.acct)}${f.src==='추정'?' · 추정':f.stale?' · ⚠ 지난 값':''}</small></span><b class="${f.kind==='수입'?'up':''}">${f.kind==='수입'?'+':'−'}${K(f.amt)}</b></li>`}).join(''):'<li class="note">7일 안에 정해진 결제나 입금이 없어요.</li>';
  $('h-goal').innerHTML=B.goals.filter(g=>!/은퇴|금융자산/.test(g.name)).length?B.goals.filter(g=>!/은퇴|금융자산/.test(g.name)).map(g=>`<div class="cat"><div class="ch"><b>${esc(g.name)}</b><span>${M(g.cu)} → ${M(g.go)}</span></div>${barHTML(g.p)}</div>`).join(''):'<p class="note">시트 \'목표\' 탭을 채우면 보여요.</p>';
  window.renderRetire&&window.renderRetire();
};


// 은퇴 목표: 금융자산(현금·예금·청약·투자 열) 진행률과 도달 예상
const RK='retire';
function retireCfg(){try{return Object.assign({save:100,ret:5},JSON.parse(localStorage.getItem(RK)||'{}'))}catch(e){return {save:100,ret:5}}}
function finOf(head,row){let s=0,n=0;head.forEach((h,i)=>{if(/현금|예금|적금|청약|투자|주식|연금|ISA|코인/i.test(h)&&!/빚|대출|집|받을|순자산/.test(h)){const v=parseFloat(String(row[i]).replace(/,/g,''));if(!isNaN(v)){s+=v;n++}}});return n?s:NaN}
function monthsTo(P,goal,C,yr){const r=Math.pow(1+yr/100,1/12)-1;let v=P;for(let m=0;m<=720;m++){if(v>=goal)return m;v=v*(1+r)+C}return null}
window.renderRetire=()=>{
  const box=$('h-ret'),S=window.savingPlan&&savingPlan();if(!box||!S)return;
  const M=window.fmtMan;if(isNaN(S.goal)){box.innerHTML='<p class="note">시트 \'목표\' 탭에 이름에 \'은퇴\'가 들어간 줄을 넣으면 그 목표로 계산해요.</p>';return}
  const P=S.P0||0,p=Math.max(0,Math.min(1,P/S.goal)),ymTxt=m=>`${m.slice(0,4)}년 ${+m.slice(5)}월`;
  const yrs=m=>{const [a,b]=m.split('-').map(Number),[c,d]=S.ym.split('-').map(Number);const k=(a-c)*12+(b-d);return `${Math.floor(k/12)}년 ${k%12}개월 뒤`};
  box.innerHTML=`<div class="ch"><b>금융자산 ${M(P)}</b><span>목표 ${M(S.goal)}</span></div>${window.barHTML(p)}
   <p><b>${(p*100).toFixed(1)}%</b> 왔어요. 이번 달 적립 가능액은 <b>${M(S.auto)}</b>${S.now.surplus<0?`(매달 ${M(-S.now.surplus)} 모자람)`:''}이에요.</p>
   ${S.target!=null?`<p>${S.rAge}세 ${M(S.goal)} 목표 월 적립 <b>${M(S.target)}</b> (매년 목돈 전부 투자 포함) · 지금 가능 ${M(S.auto)}</p>`:''}<p>지금 계획(적립 계산 탭)대로면 ${S.free?`마통은 <b>${ymTxt(S.free)}</b>에 다 갚고, `:''}목표 ${M(S.goal)}엔 ${S.eta?`<b>${ymTxt(S.eta)}</b>(${yrs(S.eta)})`:'50년 안에 못'} 닿아요. 연 ${S.ret}% 가정.</p>
   <p class="note">${S.need!=null?`${S.birth+S.rAge}년(${S.rAge}세) 은퇴까지 닿으려면 매년 목돈(성과급 등)을 다 투자한다고 치고 매달 ${M(S.need)}씩 더 필요해요(목돈 없이 적립만이면 ${M(S.needPure)}).`:`적립 계산 탭에 출생연도를 넣으면 ${S.rAge}세 은퇴까지 매달 얼마가 필요한지 보여 드려요.`} 남는 돈은 매달 여유분을 뺀 금액이고, 목돈은 마통부터 갚는 걸로 쳐요.</p>`;
};

window.renderHold=()=>{
  const H=window.holdings&&holdings(),K=window.fmtKRW;if(!H||!H.items.length)return;
  const q=window.MARKET?.quotes||{};
  $('hold').innerHTML=`<div class="figs"><div class="fig key"><span>평가액 합계</span><b>${K(H.total)}</b><small>${H.cost?`산 돈 ${K(H.cost)} 대비 <i class="${pcls(H.costV/H.cost-1)}">${pc(H.costV/H.cost-1)}</i>`:''}${H.fx?` · 환율 ${H.fx.toFixed(0)}원`:''}</small></div></div>
  <ul class="list">${H.items.map(x=>{const md=s=>esc(String(s||'').slice(5).replace('-','/'));
    const src=x.sym==='CASH'?(x.src==='뱅샐'?` · 뱅샐 ${md(x.base)}`:''):x.live?(x.src==='시트'?` · 시트 수량 × 시세`:` · ${x.src} ${md(x.base)} 기준 수량 × 시세`):' · 시트 평가액';
    const det=x.live?`${+x.qty.toFixed(COINRE.test(x.sym)?6:4)}${COINRE.test(x.sym)?'':'주'}${x.avg>0?` · 평단 ${K(x.avg)}`:''} · 지금 ${K(x.px)}`:'';
    return `<li><span class="n">${esc(x.name)}<small>${esc(x.acct)}${src}${x.auto?` · 그 뒤 모으기 ${x.auto}회(${K(x.autoSum)}) 더함`:''}${det?`<br>${det}`:''}</small></span><span class="r"><b>${K(x.v)}</b>${(()=>{if(isNaN(x.cost)||!x.cost||x.sym==='CASH')return '';const g=x.v-x.cost,r=x.v/x.cost-1;return `<small class="${pcls(g)}">${g>=0?'+':'-'}${K(Math.abs(g))} (${pc(r)})</small>`})()}</span></li>`}).join('')}</ul>
  <p class="note">증권사 로그인 없이 공개 시세로 계산해요: 수량 × 종가(매일 아침 7시 야후) × 환율, BTC는 앱을 열 때 업비트 공개 시세. 수량·산 돈은 '보유 기록'(토스 API는 정확한 수량, 뱅샐 메일은 평가금액 ÷ 그날 시세, 최신 ${esc(H.snap||'없음')})에서 가져오고, '보유' 탭에 기준일과 수량을 적은 줄이 더 최근이면 그걸 써요. 기준일 뒤 '주식모으기' 회차는 자동으로 더해요. 지원: ${Object.keys(q).filter(k=>k!=='KRW=X').map(k=>k.replace('-USD','')).join(', ')}</p>`;
};
const COINRE=/^(BTC|ETH|XRP|SOL)$/;
addEventListener('load',()=>{window.renderHome();window.renderHold()});
}

// 화면 테마: 시스템 / 화이트 / 블랙 (localStorage 'theme')
{const root=document.documentElement,meta=[...document.querySelectorAll('meta[name=theme-color]')];
 const apply=t=>{if(t==='light'||t==='dark')root.dataset.theme=t;else delete root.dataset.theme;
   const c=t==='light'?'#f2f4f6':t==='dark'?'#0f1115':null;meta.forEach(m=>{if(c){m.setAttribute('content',c)}else m.setAttribute('content',m.media.includes('dark')?'#0f1115':'#f2f4f6')});
   document.querySelectorAll('#theme [data-t]').forEach(b=>b.setAttribute('aria-checked',b.dataset.t===(t||'system')));
   window.dispatchEvent(new Event('themechange'))};
 document.querySelectorAll('#theme [data-t]').forEach(b=>{b.setAttribute('role','radio');b.onclick=()=>{const t=b.dataset.t;if(t==='system')localStorage.removeItem('theme');else localStorage.setItem('theme',t);apply(t)}});
 apply(localStorage.getItem('theme')||'system');
 addEventListener('themechange',()=>{try{window.renderHome&&renderHome()}catch(e){}});}
