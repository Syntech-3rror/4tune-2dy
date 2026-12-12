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
    const BP=window.buyPlan&&buyPlan();$('h-sig').querySelector('small').textContent=BP?(BP.repay?`마통 ${Math.round(BP.repay)}만원 + `:'')+BP.items.map(x=>`${x.sym} ${Math.round(x.man).toLocaleString('ko-KR')}만원(약 ${x.sh!=null?(x.sh<10?Math.floor(x.sh*10)/10:Math.floor(x.sh)):'-'}주)`).join(' + ')+` · ${S.next}`:`QQQ $${S.px.toFixed(2)} · 200일선 ${pc(S.px/S.m2-1)}`;}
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
      h+=T.isDay?`<b class="num">오늘 적립 끝</b><small>다음 적립일은 내일 아침 데이터가 갱신되면 보여요.</small>`:`<b class="num">살 것 없음</b><small>다음 적립일 ${T.next} (${T.dleft}일 뒤)에 ${nx}</small>`}
    if(T.ath)h+=`<p class="warn">오늘 QQQ 종가 신고가예요. 갖고 있는 QLD·TQQQ를 전부 QQQ로 바꾸는 날이에요.</p>`;
    $('h-today').innerHTML=h}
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
  $('h-goal').innerHTML=B.goals.filter(g=>!/은퇴|금융자산/.test(g.name)).length?B.goals.filter(g=>!/은퇴|금융자산/.test(g.name)).map(g=>`<div class="cat"><div class="ch"><b>${esc(g.name)}</b><span>${M(g.cu)} → ${M(g.go)}</span></div>${barHTML(g.p)}</div>`).join(''):'<p class="note">시트 \'목표\' 탭을 채우면 보여요.</p>';
  window.renderRetire&&window.renderRetire();
};


// 은퇴 목표: 금융자산(현금·예금·청약·투자 열) 진행률과 도달 예상
const RK='retire';
function retireCfg(){try{return Object.assign({save:100,ret:7},JSON.parse(localStorage.getItem(RK)||'{}'))}catch(e){return {save:100,ret:7}}}
function finOf(head,row){let s=0,n=0;head.forEach((h,i)=>{if(/현금|예금|적금|청약|투자|주식|연금|ISA|코인/i.test(h)&&!/빚|대출|집|엄마|순자산/.test(h)){const v=parseFloat(String(row[i]).replace(/,/g,''));if(!isNaN(v)){s+=v;n++}}});return n?s:NaN}
function monthsTo(P,goal,C,yr){const r=Math.pow(1+yr/100,1/12)-1;let v=P;for(let m=0;m<=720;m++){if(v>=goal)return m;v=v*(1+r)+C}return null}
window.renderRetire=()=>{
  const box=$('h-ret'),B=window.budgetSummary&&budgetSummary();if(!box||!B||!B.nw)return;
  const M=window.fmtMan,c=retireCfg(),G=B.goals.find(g=>/은퇴|금융자산/.test(g.name));if(!c.goal)c.goal=G?G.go:0;if(!c.goal){box.innerHTML='<p class="note">시트 \'목표\' 탭에 이름에 \'은퇴\'가 들어간 줄을 넣으면 그 목표로 계산해요.</p>';return}
  const hd=B.nw.head,rows=B.nw.rows;
  const pts=rows.map(r=>[String(r[0]).slice(0,10),finOf(hd,r)]).filter(p=>!isNaN(p[1]));if(!pts.length){box.innerHTML='<p class="note">순자산 탭에 현금·예금, 청약, 투자 열이 있어야 해요.</p>';return}
  const [ld,P]=pts[pts.length-1],p=Math.max(0,Math.min(1,P/c.goal));
  const mo=monthsTo(P,c.goal,c.save,c.ret),now=new Date(ld+'T00:00:00');
  const eta=mo==null?'60년 넘게 걸려요':(()=>{const d=new Date(now);d.setMonth(d.getMonth()+mo);return `${d.getFullYear()}년 ${d.getMonth()+1}월 (${Math.floor(mo/12)}년 ${mo%12}개월 뒤)`})();
  // 기록으로 본 실제 속도(90일 이상 쌓이면)
  let pace='';const [fd,F]=pts[0],days=(Date.parse(ld)-Date.parse(fd))/864e5;
  if(days>=90){const per=(P-F)/(days/30.44);pace=`기록상 실제로는 한 달에 ${per>=0?'+':''}${M(per)}씩 늘었어요.`}
  else pace=`기록이 ${Math.round(days)}일치라 실제 속도는 90일이 쌓이면 보여 드려요.`;
  const need=[5,7,10].map(y=>{const r=Math.pow(1+y/100,1/12)-1,n=12*20,f=Math.pow(1+r,n);return [y,Math.max(0,(c.goal-P*f)*r/(f-1))]});
  box.innerHTML=`<div class="ch"><b>금융자산 ${M(P)}</b><span>목표 ${M(c.goal)}</span></div>${window.barHTML(p)}
   <p><b>${(p*100).toFixed(1)}%</b> 왔어요. 매달 ${M(c.save)}씩 넣고 연 ${c.ret}% 불어나면 <b>${eta}</b>에 닿아요.</p>
   <p class="note">${pace} 20년 안에 닿으려면 한 달에 ${need.map(x=>`연 ${x[0]}%면 ${M(x[1])}`).join(', ')}씩 필요해요.</p>
   <div class="chips"><label>목표(만원)<input id="rg" type="number" inputmode="numeric" value="${c.goal}"></label><label>월 적립(만원)<input id="rs" type="number" inputmode="numeric" value="${c.save}"></label><label>연 수익률(%)<input id="rr" type="number" step="0.5" value="${c.ret}"></label></div>
   <p class="note">금융자산 = 시트 '순자산' 탭의 현금과 예금 + 청약 + 투자(${ld} 기록). 집 몫, 엄마 받을 돈, 빚은 뺐어요. 숫자는 이 기기에만 있어요.</p>`;
  ['rg','rs','rr'].forEach(id=>$(id).onchange=()=>{localStorage.setItem(RK,JSON.stringify({goal:+$('rg').value||0,save:+$('rs').value||0,ret:+$('rr').value||0}));window.renderRetire()});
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
