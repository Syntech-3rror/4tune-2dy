// 가계부 탭: 사용자의 비공개 구글시트(Apps Script 웹앱)에서 이 기기로만 데이터를 읽어 온다.
// 연결 주소와 키, 마지막으로 받은 데이터는 이 기기의 localStorage에만 저장된다. 저장소에는 아무 숫자도 없다.
{
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const LS={url:'budget.url',key:'budget.key',cache:'budget.cache'};
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(typeof v==='number')return v;if(typeof v!=='string')return NaN;const t=v.replace(/[,\s원만]/g,'');return t!==''&&!isNaN(+t)?+t:NaN};
const fmt=v=>{const n=num(v);return isNaN(n)?esc(v):n.toLocaleString('ko-KR',{maximumFractionDigits:1})};
let data=null;

function setStatus(t,err){const s=$('bst');s.textContent=t;s.className='note'+(err?' err':'')}

function showSetup(open){$('bsetup').hidden=!open;$('bview').hidden=open&&!data}

async function load(){
  const url=localStorage.getItem(LS.url),key=localStorage.getItem(LS.key);
  if(!url||!key){showSetup(true);setStatus('구글시트를 아직 연결하지 않았어요.');return}
  setStatus('구글시트에서 불러오는 중…');
  try{
    const u=new URL(url);u.searchParams.set('key',key);u.searchParams.set('t',Date.now());
    const r=await fetch(u,{redirect:'follow'});const j=await r.json();
    if(j.error)throw new Error(j.error==='unauthorized'?'키가 맞지 않아요':j.error);
    data=j;localStorage.setItem(LS.cache,JSON.stringify(j));
    setStatus(`${j.title||'가계부'} · ${new Date(j.updated).toLocaleString('ko-KR')}에 불러옴`);
    showSetup(false);render();
  }catch(e){
    const c=localStorage.getItem(LS.cache);
    if(c&&!data){data=JSON.parse(c);render()}
    setStatus(`불러오지 못했어요(${e.message}).`+(data?' 마지막으로 받은 내용을 보여 드려요.':''),true);
  }
}

function chart(box,rows,ci,label){
  const pts=rows.map(r=>[r[0],num(r[ci])]).filter(p=>!isNaN(p[1]));
  if(pts.length<2){box.innerHTML='';return}
  const svg=document.createElementNS(NS,'svg');box.innerHTML='';box.appendChild(svg);
  const W=box.clientWidth||600,H=Math.max(200,Math.min(320,W*.45)),m={l:58,r:12,t:12,b:28};svg.setAttribute('height',H);
  const vs=pts.map(p=>p[1]);let lo=Math.min(0,...vs),hi=Math.max(...vs);if(hi===lo)hi=lo+1;
  const fx=i=>m.l+i/(pts.length-1)*(W-m.l-m.r),fy=v=>H-m.b-(v-lo)/(hi-lo)*(H-m.t-m.b);
  let g='';const n=4;for(let k=0;k<=n;k++){const v=lo+(hi-lo)*k/n,y=fy(v);g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y}" y2="${y}" stroke="${css('--line')}"/><text x="${m.l-6}" y="${y+4}" text-anchor="end">${Math.round(v).toLocaleString('ko-KR')}</text>`}
  const every=Math.ceil(pts.length/6);pts.forEach((p,i)=>{if(i%every===0||i===pts.length-1)g+=`<text x="${fx(i)}" y="${H-8}" text-anchor="${i===pts.length-1?'end':i===0?'start':'middle'}">${esc(String(p[0]).slice(0,10))}</text>`});
  const d=pts.map((p,i)=>(i?'L':'M')+fx(i).toFixed(1)+' '+fy(p[1]).toFixed(1)).join('');
  g+=`<path d="${d}" fill="none" stroke="${css('--q')}" stroke-width="2.2"/>`;
  g+=pts.map((p,i)=>`<circle cx="${fx(i)}" cy="${fy(p[1])}" r="3.5" fill="${css('--q')}"><title>${esc(p[0])} ${esc(label)} ${p[1].toLocaleString('ko-KR')}</title></circle>`).join('');
  svg.innerHTML=g;
}

function render(){
  if(!data||$('tab-budget').hidden)return;
  const wrap=$('bsheets');wrap.innerHTML='';
  (data.sheets||[]).forEach((s,si)=>{
    const vals=(s.values||[]).filter(r=>r.some(c=>c!==''&&c!=null));if(!vals.length)return;
    const head=vals[0],rows=vals.slice(1);
    const numCols=head.map((_,ci)=>ci).filter(ci=>ci>0&&rows.filter(r=>!isNaN(num(r[ci]))).length>=Math.max(1,rows.length*.6));
    const sec=document.createElement('section');sec.className='bsheet';
    let h=`<h2>${esc(s.name)}</h2>`;
    if(numCols.length&&rows.length){
      const ci=numCols[numCols.length-1],filled=rows.filter(r=>!isNaN(num(r[ci]))),last=filled[filled.length-1]||rows[rows.length-1],prev=filled[filled.length-2];
      const v=num(last[ci]),pv=prev?num(prev[ci]):NaN;
      h+=`<div class="figs"><div class="fig key"><span>${esc(head[ci])} · ${esc(last[0])}</span><b>${fmt(last[ci])}</b>${!isNaN(pv)&&!isNaN(v)?`<small>직전(${esc(prev[0])}) 대비 ${(v-pv>=0?'+':'')+(v-pv).toLocaleString('ko-KR',{maximumFractionDigits:1})}</small>`:''}</div></div>`;
    }
    if(numCols.length&&rows.length>1){
      h+=`<label class="bsel">그래프로 볼 칸<select data-si="${si}">${numCols.map(ci=>`<option value="${ci}"${ci===numCols[numCols.length-1]?' selected':''}>${esc(head[ci])}</option>`).join('')}</select></label><div class="chart bchart"></div>`;
    }
    h+=`<div class="scroll"><table><thead><tr>${head.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${head.map((_,ci)=>`<td>${ci===0?esc(r[ci]??''):fmt(r[ci]??'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    sec.innerHTML=h;wrap.appendChild(sec);
    const sel=sec.querySelector('select'),box=sec.querySelector('.bchart');
    if(sel){const draw=()=>chart(box,rows,+sel.value,head[+sel.value]);sel.onchange=draw;draw()}
  });
  $('bview').hidden=false;
}

$('bsave').onclick=()=>{
  const url=$('burl').value.trim(),key=$('bkey').value.trim();
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)){setStatus('주소는 https://script.google.com/ 으로 시작해야 해요.',true);return}
  if(!key){setStatus('키를 넣어 주세요.',true);return}
  localStorage.setItem(LS.url,url);localStorage.setItem(LS.key,key);load();
};
$('bedit').onclick=()=>{$('burl').value=localStorage.getItem(LS.url)||'';$('bkey').value=localStorage.getItem(LS.key)||'';showSetup(true)};
$('breload').onclick=load;
$('bforget').onclick=()=>{Object.values(LS).forEach(k=>localStorage.removeItem(k));data=null;$('bsheets').innerHTML='';$('bview').hidden=true;$('burl').value='';$('bkey').value='';showSetup(true);setStatus('이 기기에서 연결 정보와 받아 둔 가계부를 지웠어요.')};

// 설정 링크(#budget?u=…&k=…)로 열면 연결 주소와 키를 이 기기에 저장하고 주소창에서 지운다. # 뒤는 서버로 안 감.
{const h=location.hash,i=h.indexOf('?');if(h.startsWith('#budget')&&i>0){const q=new URLSearchParams(h.slice(i+1));
  if(q.get('u'))localStorage.setItem(LS.url,q.get('u'));if(q.get('k'))localStorage.setItem(LS.key,q.get('k'));
  history.replaceState(null,'',location.pathname+'#budget')}}
let loaded=false;
window.openBudget=()=>{if(!loaded){loaded=true;const c=localStorage.getItem(LS.cache);if(c){data=JSON.parse(c)}load()}render()};
}
