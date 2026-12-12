// 홈 화면과 투자 탭의 '내 투자' 카드
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pc=x=>(x>=0?'+':'')+(x*100).toFixed(1)+'%';
const set=(id,num,small)=>{const c=$(id);c.querySelector('.num').textContent=num;c.querySelector('small').innerHTML=small||''};

window.renderHome=()=>{
  const K=window.fmtKRW,M=window.fmtMan;
  // 적립 종목
  const S=window.signalInfo&&signalInfo();
  if(S){const c={QQQ:'--q',QLD:'--l2',TQQQ:'--l3'}[S.name];$('h-sig').querySelector('.num').innerHTML=`<span class="tag" style="background:var(${c})">${S.name}</span>`;
    $('h-sig').querySelector('small').textContent=`QQQ $${S.px.toFixed(2)} · 200일선 ${pc(S.px/S.m2-1)} · 신고가 ${pc(S.px/S.ath-1)}`;}
  const Q=window.qldWeekly&&qldWeekly();
  if(Q){const z={above:['대기','--mut'],between:['매수 구간','--l2'],below:['강한 매수','--l3']}[Q.zone];$('h-qw').querySelector('.num').innerHTML=`<span class="tag" style="background:var(${z[1]})">${z[0]}</span>`;
    $('h-qw').querySelector('small').textContent=`QLD $${Q.close.toFixed(2)} · 120주선 ${pc(Q.close/Q.ma120-1)} · 200주선 ${pc(Q.close/Q.ma200-1)}`}
  const B=window.budgetSummary&&budgetSummary();
  if(!B){return}
  // 이번 달 지출
  const r=B.budget?B.spent/B.budget:0;
  set('h-spend',K(B.spent),B.budget?`예산 ${K(B.budget)} 중 ${Math.round(r*100)}% · ${B.days}일 남음 · 하루 ${K(Math.max(0,(B.budget-B.spent)/Math.max(1,B.days)))}`:'시트 예산 탭을 채우면 비교해요');
  $('h-spend').querySelector('.bar i').style.width=Math.min(100,r*100)+'%';$('h-spend').querySelector('.bar').className='bar'+(r>1?' over':'');
  $('h-spend').querySelector('.lbl').textContent=`이번 달 쓴 돈 (${B.P.label})`;
  if(B.nw)set('h-nw',M(B.nw.val),`${esc(String(B.nw.last[0]).slice(0,10))} 기록${B.nw.diff!=null?` · 직전 대비 ${B.nw.diff>=0?'+':''}${M(B.nw.diff)}`:''}`);
  const H=window.holdings&&holdings();
  if(H&&H.items.length)set('h-hold',K(H.total),H.cost?`산 돈 대비 ${pc(H.costV/H.cost-1)} · ${H.items.filter(x=>x.live).length?'시세 반영':'시트 평가액 기준'}`:'');
  // 다가오는 7일
  const today=new Date();today.setHours(0,0,0,0);
  $('h-due').innerHTML=B.due.length?B.due.map(f=>{const dd=Math.round((f.date-today)/864e5);return `<li><span class="d">${dd===0?'오늘':dd===1?'내일':(f.date.getMonth()+1)+'/'+f.date.getDate()}</span><span class="n">${esc(f.name)}<small>${esc(f.acct)}</small></span><b class="${f.kind==='수입'?'up':''}">${f.kind==='수입'?'+':'−'}${K(f.amt)}</b></li>`}).join(''):'<li class="note">7일 안에 정해진 결제나 입금이 없어요.</li>';
  $('h-goal').innerHTML=B.goals.length?B.goals.map(g=>`<div class="cat"><div class="ch"><b>${esc(g.name)}</b><span>${M(g.cu)} → ${M(g.go)}</span></div>${barHTML(g.p)}</div>`).join(''):'<p class="note">시트 \'목표\' 탭을 채우면 보여요.</p>';
};

window.renderHold=()=>{
  const H=window.holdings&&holdings(),K=window.fmtKRW;if(!H||!H.items.length)return;
  const q=window.MARKET?.quotes||{};
  $('hold').innerHTML=`<div class="figs"><div class="fig key"><span>평가액 합계</span><b>${K(H.total)}</b><small>${H.cost?`산 돈 ${K(H.cost)} 대비 ${pc(H.costV/H.cost-1)}`:''}${H.fx?` · 환율 ${H.fx.toFixed(0)}원`:''}</small></div></div>
  <ul class="list">${H.items.map(x=>`<li><span class="n">${esc(x.name)}<small>${esc(x.acct)}${x.live?' · 오늘 시세':' · 시트 평가액'}</small></span><span class="r"><b>${K(x.v)}</b><small class="${x.chg>=0?'up':'dn'}">${x.chg!=null?pc(x.chg)+' 오늘':(!isNaN(x.cost)&&x.cost?pc(x.v/x.cost-1):'')}</small></span></li>`).join('')}</ul>
  <p class="note">시트 '보유' 탭에 수량을 넣으면 매일 아침 시세로 다시 계산해요. 지원: ${Object.keys(q).filter(k=>k!=='KRW=X').map(k=>k.replace('-USD','')).join(', ')}</p>`;
};
addEventListener('load',()=>{window.renderHome();window.renderHold()});
}
