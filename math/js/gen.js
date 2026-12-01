/* 數學大冒險：題目產生器（全部原創、數字隨機）
   每個產生器回傳 {q: 題目HTML, fig?: 圖SVG, a: 答案, e: 解說HTML}
   答案型別：
     {t:'num', v}                       整數或小數
     {t:'frac', n, d, mix, reduce, needMix}  分數（n/d 為值；mix 顯示整數格；reduce 需最簡；needMix 需帶分數）
     {t:'multi', parts:[{v, pre, suf}]} 多格整數（時分、商餘、比）
     {t:'mc', opts:[html], v, cmp}      選擇題（cmp = 比大小）
*/
(function(){
'use strict';
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a};
const lcm=(a,b)=>a/gcd(a,b)*b;
const dec=v=>String(parseFloat((+v).toFixed(6)));          // 去掉多餘的 0
const fmt=n=>Math.abs(n)>=10000?n.toLocaleString('en-US'):String(n);
const NAMES=['小明','小美','阿寶','小安','小傑','小芸','阿凱','小樂','小晴','阿哲','小宇','小恩'];
const nm=()=>pick(NAMES);
const two=()=>{const a=shuffle(NAMES);return [a[0],a[1]]};

/* ---------- 分數顯示 ---------- */
function fr(n,d,w){const f=`<span class="fr"><span>${n}</span><span>${d}</span></span>`;return w?`<span class="mx">${w}${f}</span>`:f}
function frv(n,d,opt){ // 依值顯示（約分、帶分數）
  opt=opt||{};let g=opt.reduce?gcd(n,d):1;n/=g;d/=g;
  if(d===1)return String(n);
  if(opt.mix&&n>d){const w=Math.floor(n/d),r=n%d;return r?fr(r,d,w):String(w)}
  return fr(n,d);
}
function simp(n,d){const g=gcd(n,d);return [n/g,d/g]}

/* ---------- 答案建構 ---------- */
const N=v=>({t:'num',v:parseFloat((+v).toFixed(6))});
const F=(n,d,o)=>Object.assign({t:'frac',n,d,mix:false,reduce:false,needMix:false},o||{});
const M=parts=>({t:'multi',parts});
function MC(correct,wrongs){ // correct / wrongs 為 HTML 字串
  const uniq=[];wrongs.forEach(w=>{if(w!==correct&&uniq.indexOf(w)<0)uniq.push(w)});
  const opts=shuffle([correct].concat(uniq.slice(0,3)));
  return {t:'mc',opts,v:opts.indexOf(correct)};
}
function CMP(a,b){return {t:'mc',cmp:true,opts:['＞','＜','＝'],v:a>b?0:a<b?1:2}}
function near(v,spread,count,min){ // 產生接近的錯誤選項
  const s=new Set();let guard=0;min=min==null?0:min;
  while(s.size<count&&guard++<200){const x=v+R(-spread,spread);if(x!==v&&x>=min)s.add(x)}
  return [...s];
}

/* ---------- 圖形 SVG ---------- */
const svgOpen=(w,h)=>`<svg class="fig" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true">`;
function clock(h,m){
  const ha=((h%12)+m/60)*30*Math.PI/180, ma=m*6*Math.PI/180;
  let s=svgOpen(160,160)+`<circle cx="80" cy="80" r="72" class="f-face"/>`;
  for(let i=1;i<=12;i++){const a=i*30*Math.PI/180;s+=`<text x="${80+57*Math.sin(a)}" y="${80-57*Math.cos(a)+6}" text-anchor="middle" class="f-num">${i}</text>`}
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180,r1=i%5?68:64;s+=`<line x1="${80+r1*Math.sin(a)}" y1="${80-r1*Math.cos(a)}" x2="${80+71*Math.sin(a)}" y2="${80-71*Math.cos(a)}" class="f-tick"/>`}
  s+=`<line x1="80" y1="80" x2="${80+36*Math.sin(ha)}" y2="${80-36*Math.cos(ha)}" class="f-hand-h"/>`;
  s+=`<line x1="80" y1="80" x2="${80+54*Math.sin(ma)}" y2="${80-54*Math.cos(ma)}" class="f-hand-m"/>`;
  return s+`<circle cx="80" cy="80" r="5" class="f-dot"/></svg>`;
}
function bar(k,d){
  const W=260,w=W/d;let s=svgOpen(280,56);
  for(let i=0;i<d;i++)s+=`<rect x="${10+i*w}" y="8" width="${w}" height="40" class="${i<k?'f-on':'f-off'}"/>`;
  return s+'</svg>';
}
function pie(k,d){
  let s=svgOpen(140,140);
  if(d===1)return s+`<circle cx="70" cy="70" r="60" class="${k?'f-on':'f-off'}"/></svg>`;
  for(let i=0;i<d;i++){
    const a1=i/d*2*Math.PI,a2=(i+1)/d*2*Math.PI;
    const p=`M70 70 L${70+60*Math.sin(a1)} ${70-60*Math.cos(a1)} A60 60 0 ${a2-a1>Math.PI?1:0} 1 ${70+60*Math.sin(a2)} ${70-60*Math.cos(a2)} Z`;
    s+=`<path d="${p}" class="${i<k?'f-on':'f-off'}"/>`;
  }
  return s+'</svg>';
}
const lbl=(x,y,t,anchor)=>`<text x="${x}" y="${y}" text-anchor="${anchor||'middle'}" class="f-lbl">${t}</text>`;
function rect(wl,hl,ratio){
  const W=180,H=Math.max(50,Math.min(130,180*(ratio||0.6)));
  return svgOpen(260,H+50)+`<rect x="40" y="10" width="${W}" height="${H}" class="f-shape"/>`+lbl(130,H+36,wl)+lbl(32,10+H/2+5,hl,'end')+'</svg>';
}
function tri(bl,hl){
  return svgOpen(260,170)+`<polygon points="30,130 230,130 90,20" class="f-shape"/><line x1="90" y1="20" x2="90" y2="130" class="f-dash"/><rect x="90" y="120" width="10" height="10" class="f-sq"/>`+lbl(130,155,bl)+lbl(84,85,hl,'end')+'</svg>';
}
function para(bl,hl){
  return svgOpen(270,170)+`<polygon points="30,130 200,130 250,30 80,30" class="f-shape"/><line x1="110" y1="30" x2="110" y2="130" class="f-dash"/><rect x="110" y="120" width="10" height="10" class="f-sq"/>`+lbl(115,155,bl)+lbl(104,88,hl,'end')+'</svg>';
}
function trap(tl,bl,hl){
  return svgOpen(270,180)+`<polygon points="25,135 245,135 185,35 85,35" class="f-shape"/><line x1="135" y1="35" x2="135" y2="135" class="f-dash"/><rect x="135" y="125" width="10" height="10" class="f-sq"/>`+lbl(135,25,tl)+lbl(135,160,bl)+lbl(129,92,hl,'end')+'</svg>';
}
function cuboid(l,w,h){
  return svgOpen(270,190)+`<polygon points="40,70 170,70 170,160 40,160" class="f-shape"/><polygon points="40,70 90,30 220,30 170,70" class="f-shape2"/><polygon points="170,70 220,30 220,120 170,160" class="f-shape3"/>`+lbl(105,182,l)+lbl(212,152,w,'start')+lbl(34,120,h,'end')+'</svg>';
}
function circle(t){
  return svgOpen(200,170)+`<circle cx="100" cy="80" r="65" class="f-shape"/><line x1="100" y1="80" x2="165" y2="80" class="f-dash2"/><circle cx="100" cy="80" r="3" class="f-dot"/>`+lbl(133,72,t)+'</svg>';
}
function circleD(t){
  return svgOpen(200,170)+`<circle cx="100" cy="80" r="65" class="f-shape"/><line x1="35" y1="80" x2="165" y2="80" class="f-dash2"/><circle cx="100" cy="80" r="3" class="f-dot"/>`+lbl(100,72,t)+'</svg>';
}
function cyl(rl,hl){
  return svgOpen(220,200)+`<path d="M40 40 L40 160 A70 18 0 0 0 180 160 L180 40" class="f-shape"/><ellipse cx="110" cy="40" rx="70" ry="18" class="f-shape2"/><line x1="110" y1="40" x2="180" y2="40" class="f-dash2"/>`+lbl(145,34,rl)+lbl(188,105,hl,'start')+'</svg>';
}
function angleLine(x){ // 平角上的一角
  return svgOpen(260,130)+`<line x1="20" y1="100" x2="240" y2="100" class="f-line"/><line x1="130" y1="100" x2="${130+90*Math.cos(x*Math.PI/180)}" y2="${100-90*Math.sin(x*Math.PI/180)}" class="f-line"/>`+lbl(185,92,x+'°')+lbl(80,92,'?')+'</svg>';
}

/* ======================================================
   二年級
   ====================================================== */
const g2={
place(){const h=R(1,9),t=R(0,9),o=R(0,9);const v=h*100+t*10+o;
  return {q:`${h} 個百、${t} 個十和 ${o} 個一，合起來是多少？`,a:N(v),e:`${h} 個百是 ${h*100}，${t} 個十是 ${t*10}，再加 ${o}，合起來是 <b>${v}</b>。`}},
digit(){const n=R(101,999);const k=R(0,2);const name=['個','十','百'][k];const d=Math.floor(n/10**k)%10;
  if(Math.random()<.5)return {q:`${n} 的<b>${name}位</b>數字是多少？`,a:N(d),e:`${n}：百位 ${Math.floor(n/100)}、十位 ${Math.floor(n/10)%10}、個位 ${n%10}。${name}位是 <b>${d}</b>。`};
  return {q:`${n} 的${name}位數字代表多少？`,a:N(d*10**k),e:`${name}位的 ${d} 代表 ${d} 個${name==='個'?'一':name}，就是 <b>${d*10**k}</b>。`}},
cmp(){const a=R(100,999);let b=Math.random()<.15?a:Math.random()<.6?Math.floor(a/100)*100+R(0,99):R(100,999);
  return {q:`比比看，○ 裡該填什麼？<div class="big">${a} ○ ${b}</div>`,a:CMP(a,b),e:`先比百位，百位一樣再比十位，再比個位。${a} ${a>b?'＞':a<b?'＜':'＝'} ${b}。`}},
count(){const step=pick([2,5,10,100]);const start=step===100?R(1,5)*100+R(0,9)*10:R(10,900-step*5);
  const seq=[0,1,2,3,4].map(i=>start+i*step);const k=R(1,3);const v=seq[k];
  return {q:`依照規律，□ 裡是多少？<div class="big">${seq.map((x,i)=>i===k?'□':x).join('、')}</div>`,a:N(v),e:`每次多 ${step}，${seq[k-1]} + ${step} = <b>${v}</b>。`}},
money(){const h=R(1,7),f=R(0,1),t=R(0,4),o=R(0,9);const v=h*100+f*50+t*10+o;
  return {q:`${h} 張百元鈔${f?'、1 個五十元':''}${t?`、${t} 個十元`:''}${o?`、${o} 個一元`:''}，一共是多少元？`,a:N(v),e:`${h*100}${f?' + 50':''}${t?` + ${t*10}`:''}${o?` + ${o}`:''} = <b>${v}</b> 元。`}},
most(){const base=R(1,8)*100;const ns=new Set();while(ns.size<4)ns.add(base+R(0,199));const arr=[...ns];const big=Math.random()<.5;
  const ans=big?Math.max(...arr):Math.min(...arr);
  return {q:`下面哪一個數<b>${big?'最大':'最小'}</b>？`,a:MC(String(ans),arr.filter(x=>x!==ans).map(String)),e:`從百位開始比，${big?'最大':'最小'}的是 <b>${ans}</b>。`}},
add2(){let a,b;do{a=R(15,89);b=R(12,89)}while((a%10)+(b%10)<10);
  return {q:`<div class="big">${a} + ${b} = ?</div>`,a:N(a+b),e:`個位 ${a%10}+${b%10}=${a%10+b%10}，滿十進一；答案 <b>${a+b}</b>。`}},
sub2(){let a,b;do{a=R(31,98);b=R(12,a-5)}while((a%10)>=(b%10));
  return {q:`<div class="big">${a} − ${b} = ?</div>`,a:N(a-b),e:`個位不夠減，向十位借 1 當 10：${a%10+10}−${b%10}=${a%10+10-b%10}；答案 <b>${a-b}</b>。`}},
add3(){const a=R(120,700),b=R(105,999-a);
  return {q:`<div class="big">${a} + ${b} = ?</div>`,a:N(a+b),e:`個位、十位、百位依序相加，滿十進位。答案 <b>${a+b}</b>。`}},
sub3(){const a=R(300,999),b=R(101,a-50);
  return {q:`<div class="big">${a} − ${b} = ?</div>`,a:N(a-b),e:`從個位減起，不夠減就向前一位借 1。答案 <b>${a-b}</b>。`}},
miss(){const t=R(0,2);const a=R(20,500),b=R(10,400);
  if(t===0)return {q:`<div class="big">□ + ${b} = ${a+b}</div>`,a:N(a),e:`□ = ${a+b} − ${b} = <b>${a}</b>。`};
  if(t===1)return {q:`<div class="big">${a+b} − □ = ${a}</div>`,a:N(b),e:`□ = ${a+b} − ${a} = <b>${b}</b>。`};
  return {q:`<div class="big">□ − ${b} = ${a}</div>`,a:N(a+b),e:`□ = ${a} + ${b} = <b>${a+b}</b>。`}},
word(){const [p,q2]=two();const t=R(0,2);
  if(t===0){const a=R(25,400),b=R(15,300);return {q:`${p}有 ${a} 張貼紙，${q2}又送他 ${b} 張。${p}現在有幾張貼紙？`,a:N(a+b),e:`${a} + ${b} = <b>${a+b}</b> 張。`}}
  if(t===1){const a=R(100,800),b=R(20,a-10);return {q:`果園採了 ${a} 顆橘子，賣掉 ${b} 顆，還剩幾顆？`,a:N(a-b),e:`${a} − ${b} = <b>${a-b}</b> 顆。`}}
  const a=R(150,900),b=R(50,a-20);return {q:`${p}跳繩跳了 ${a} 下，${q2}跳了 ${b} 下。${p}比${q2}多跳幾下？`,a:N(a-b),e:`求「多幾下」用減法：${a} − ${b} = <b>${a-b}</b> 下。`}},
};
/* 乘法（依乘法表） */
function mulGens(T){return {
mul(){const a=pick(T),b=R(1,9);return {q:`<div class="big">${a} × ${b} = ?</div>`,a:N(a*b),e:`${a} 的 ${b} 倍：${a} × ${b} = <b>${a*b}</b>。`}},
rep(){const a=pick(T.filter(x=>x>1)),k=R(2,6);if(Math.random()<.5)return {q:`<div class="big">${Array(k).fill(a).join(' + ')} = ${a} × □</div>`,a:N(k),e:`有 ${k} 個 ${a} 相加，就是 ${a} × <b>${k}</b>。`};
  return {q:`${k} 個 ${a} 是多少？`,a:N(a*k),e:`${k} 個 ${a} 就是 ${a} × ${k} = <b>${a*k}</b>。`}},
miss(){const a=pick(T.filter(x=>x>1)),b=R(2,9);return Math.random()<.5?{q:`<div class="big">${a} × □ = ${a*b}</div>`,a:N(b),e:`背 ${a} 的乘法：${a} × ${b} = ${a*b}，□ = <b>${b}</b>。`}:{q:`<div class="big">□ × ${a} = ${a*b}</div>`,a:N(b),e:`${b} × ${a} = ${a*b}，□ = <b>${b}</b>。`}},
word(){const a=pick(T.filter(x=>x>1)),b=R(2,9);const c=pick([
  [`每盒雞蛋有 ${a} 顆，${b} 盒共有幾顆？`,'顆'],[`每張桌子坐 ${a} 人，${b} 張桌子可以坐幾人？`,'人'],
  [`一包餅乾有 ${a} 片，買了 ${b} 包，一共幾片？`,'片'],[`${nm()}每天看 ${a} 頁故事書，${b} 天看了幾頁？`,'頁'],[`每串葡萄有 ${a} 顆，${b} 串有幾顆？`,'顆']]);
  return {q:c[0],a:N(a*b),e:`每份 ${a}，有 ${b} 份：${a} × ${b} = <b>${a*b}</b> ${c[1]}。`}},
cmp(){const a=pick(T),b=R(1,9),c=pick(T),d=R(1,9);return {q:`比比看，○ 裡該填什麼？<div class="big">${a} × ${b} ○ ${c} × ${d}</div>`,a:CMP(a*b,c*d),e:`${a}×${b}=${a*b}，${c}×${d}=${c*d}，所以填 ${a*b>c*d?'＞':a*b<c*d?'＜':'＝'}。`}},
}}
const m258=mulGens([2,5,4,8]), m3697=mulGens([3,6,9,7,1,0]), mAll=mulGens([2,3,4,5,6,7,8,9]);
Object.assign(g2,{
cmm(){const t=R(0,2);if(t===0){const m=R(1,9);return {q:`${m} 公尺 = □ 公分`,a:N(m*100),e:`1 公尺 = 100 公分，${m} 公尺 = <b>${m*100}</b> 公分。`}}
  const m=R(1,8),c=R(1,99);if(t===1)return {q:`${m} 公尺 ${c} 公分 = □ 公分`,a:N(m*100+c),e:`${m} 公尺 = ${m*100} 公分，再加 ${c} 公分 = <b>${m*100+c}</b> 公分。`};
  return {q:`${m*100+c} 公分 = □ 公尺 □ 公分`,a:M([{v:m,suf:'公尺'},{v:c,suf:'公分'}]),e:`100 公分 = 1 公尺，${m*100+c} 公分 = <b>${m} 公尺 ${c} 公分</b>。`}},
len(){const a=R(12,85),b=R(8,60);if(Math.random()<.5)return {q:`紅緞帶長 ${a} 公分，藍緞帶長 ${b} 公分，兩條接起來（不重疊）共長幾公分？`,a:N(a+b),e:`${a} + ${b} = <b>${a+b}</b> 公分。`};
  const c=a+b;return {q:`一條繩子長 ${c} 公分，剪掉 ${b} 公分，還剩幾公分？`,a:N(a),e:`${c} − ${b} = <b>${a}</b> 公分。`}},
clock(){const h=R(1,12),m=5*R(0,11);return {q:`時鐘上是幾時幾分？`,fig:clock(h,m),a:M([{v:h,suf:'時'},{v:m,suf:'分'}]),e:`短針（時針）過了 ${h}，長針（分針）指著 ${m/5||12}，是 <b>${h} 時 ${m} 分</b>。`}},
dur(){if(Math.random()<.4){const hh=R(1,2),mm=5*R(1,11);return {q:`${hh} 小時 ${mm} 分 = □ 分`,a:N(hh*60+mm),e:`1 小時 = 60 分，${hh} 小時 = ${hh*60} 分，再加 ${mm} 分 = <b>${hh*60+mm}</b> 分。`}}
  const h=R(7,11),m1=5*R(0,6),m2=m1+5*R(2,(55-m1)/5);return {q:`${nm()}從 ${h} 時 ${m1} 分開始寫作業，${h} 時 ${m2} 分寫完。寫了幾分鐘？`,a:N(m2-m1),e:`${m2} − ${m1} = <b>${m2-m1}</b> 分鐘。`}},
days(){const t=R(0,2);if(t===0){const w=R(2,5),d=R(1,6);return {q:`${w} 星期又 ${d} 天，共是幾天？`,a:N(w*7+d),e:`1 星期 7 天：7 × ${w} + ${d} = <b>${w*7+d}</b> 天。`}}
  if(t===1){const d=R(2,3);return {q:`${d} 天共有幾小時？`,a:N(d*24),e:`1 天 = 24 小時，24 × ${d} = <b>${d*24}</b> 小時。`}}
  const y=R(1,2),mo=R(1,11);return {q:`${y} 年 ${mo} 個月，共是幾個月？`,a:N(y*12+mo),e:`1 年 = 12 個月：12 × ${y} + ${mo} = <b>${y*12+mo}</b> 個月。`}},
change(){const pay=pick([100,100,500,1000]);const p=R(Math.floor(pay*.2),pay-5);const it=pick(['鉛筆盒','故事書','玩具車','水壺','拼圖']);
  return {q:`${nm()}帶 ${pay} 元買一個 ${p} 元的${it}，應該找回多少元？`,a:N(pay-p),e:`${pay} − ${p} = <b>${pay-p}</b> 元。`}},
two(){const a=R(20,45),b=R(3,15),c=R(2,18);return {q:`公車上有 ${a} 人，到站下車 ${b} 人，又上車 ${c} 人。現在車上有幾人？`,a:N(a-b+c),e:`${a} − ${b} + ${c} = <b>${a-b+c}</b> 人。`}},
mulplus(){const a=R(3,9),b=R(3,9),c=R(1,a-1);return {q:`禮堂每排放 ${a} 張椅子，放了 ${b} 排，還多 ${c} 張。共有幾張椅子？`,a:N(a*b+c),e:`${a} × ${b} = ${a*b}，${a*b} + ${c} = <b>${a*b+c}</b> 張。`}},
share(){const k=R(2,5),e=R(2,9);return {q:`${k*e} 顆糖果平分給 ${k} 個人，每人分到幾顆？`,a:N(e),e:`想一想 ${k} × □ = ${k*e}，□ = <b>${e}</b>，每人 ${e} 顆。`}},
unitfrac(){const d=pick([2,3,4,6,8]);return {q:`一個蛋糕平分成 ${d} 塊，吃掉 1 塊（塗色部分），吃掉的是整個蛋糕的幾分之幾？`,fig:pie(1,d),a:F(1,d),e:`平分成 ${d} 份，1 份是 ${fr(1,d)}。`}},
});

/* ======================================================
   三年級
   ====================================================== */
const g3={
place(){if(Math.random()<.5){const a=R(1,9),b=R(0,9),c=R(0,9),d=R(0,9);const v=a*1000+b*100+c*10+d;return {q:`${a} 個千、${b} 個百、${c} 個十和 ${d} 個一，合起來是多少？`,a:N(v),e:`${a*1000} + ${b*100} + ${c*10} + ${d} = <b>${v}</b>。`}}
  const n=R(1001,9999);const k=R(0,3);const nm2=['個','十','百','千'][k];const dg=Math.floor(n/10**k)%10;
  return {q:`${n} 的${nm2}位數字代表多少？`,a:N(dg*10**k),e:`${nm2}位是 ${dg}，代表 <b>${dg*10**k}</b>。`}},
add(){const a=R(1200,6000),b=R(800,9999-a);return {q:`<div class="big">${a} + ${b} = ?</div>`,a:N(a+b),e:`對齊位數，從個位加起，滿十進位。答案 <b>${a+b}</b>。`}},
sub(){const a=R(2000,9999),b=R(500,a-100);return {q:`<div class="big">${a} − ${b} = ?</div>`,a:N(a-b),e:`對齊位數，從個位減起，不夠減向前一位借。答案 <b>${a-b}</b>。`}},
cmp(){const a=R(1000,9999),b=Math.random()<.5?Math.floor(a/1000)*1000+R(0,999):R(1000,9999);return {q:`比比看，○ 裡該填什麼？<div class="big">${a} ○ ${b}</div>`,a:CMP(a,b),e:`先比千位，一樣再比百位、十位、個位。`}},
word(){const t=R(0,1);if(t===0){const a=R(1500,5000),b=R(300,2500);return {q:`圖書館原有 ${a} 本書，今年又買進 ${b} 本，現在共有幾本？`,a:N(a+b),e:`${a} + ${b} = <b>${a+b}</b> 本。`}}
  const a=R(3000,9000),b=R(800,2800);return {q:`一台腳踏車 ${a} 元，${nm()}存了 ${b} 元，還差多少元？`,a:N(a-b),e:`${a} − ${b} = <b>${a-b}</b> 元。`}},
miss(){const a=R(1000,5000),b=R(500,4000);return Math.random()<.5?{q:`<div class="big">□ + ${b} = ${a+b}</div>`,a:N(a),e:`□ = ${a+b} − ${b} = <b>${a}</b>。`}:{q:`<div class="big">${a+b} − □ = ${a}</div>`,a:N(b),e:`□ = ${a+b} − ${a} = <b>${b}</b>。`}},
m21(){const a=R(12,99),b=R(2,9);return {q:`<div class="big">${a} × ${b} = ?</div>`,a:N(a*b),e:`${Math.floor(a/10)*10} × ${b} = ${Math.floor(a/10)*10*b}，${a%10} × ${b} = ${a%10*b}，合起來 <b>${a*b}</b>。`}},
m31(){const a=R(102,999),b=R(2,9);return {q:`<div class="big">${a} × ${b} = ?</div>`,a:N(a*b),e:`從個位乘起，進位要加上去。答案 <b>${a*b}</b>。`}},
m10(){const t=R(0,2);if(t===0){const a=R(2,99);return {q:`<div class="big">${a} × 10 = ?</div>`,a:N(a*10),e:`乘以 10，就在後面補一個 0：<b>${a*10}</b>。`}}
  if(t===1){const a=R(2,60);return {q:`<div class="big">${a} × 100 = ?</div>`,a:N(a*100),e:`乘以 100，後面補兩個 0：<b>${a*100}</b>。`}}
  const a=R(2,9)*10,b=R(2,9);return {q:`<div class="big">${a} × ${b} = ?</div>`,a:N(a*b),e:`${a/10} × ${b} = ${a/10*b}，再補一個 0：<b>${a*b}</b>。`}},
mword(){const a=R(15,250),b=R(3,9);const c=pick([[`一張門票 ${a} 元，買 ${b} 張要多少元？`,'元'],[`每箱有 ${a} 瓶水，${b} 箱共有幾瓶？`,'瓶'],[`${nm()}每天走 ${a} 步去公園，${b} 天共走幾步？`,'步']]);
  return {q:c[0],a:N(a*b),e:`${a} × ${b} = <b>${a*b}</b> ${c[1]}。`}},
mstep(){const a=R(12,60),b=R(3,8),pay=Math.ceil((a*b+1)/100)*100+pick([0,100,500]);return {q:`每盒鉛筆 ${a} 元，買 ${b} 盒，付 ${pay} 元，應找回多少元？`,a:N(pay-a*b),e:`${a} × ${b} = ${a*b}，${pay} − ${a*b} = <b>${pay-a*b}</b> 元。`}},
d1(){const d=R(2,9),q=R(2,Math.random()<.5?9:30);return {q:`<div class="big">${d*q} ÷ ${d} = ?</div>`,a:N(q),e:`想 ${d} × □ = ${d*q}，□ = <b>${q}</b>。`}},
drem(){const d=R(2,9),q=R(2,15),r=R(1,d-1);const n=d*q+r;return {q:`<div class="big">${n} ÷ ${d} = ? … ?</div>`,a:M([{v:q,suf:'…'},{v:r,suf:'（餘數）'}]),e:`${d} × ${q} = ${d*q}，${n} − ${d*q} = ${r}，所以商 <b>${q}</b>、餘 <b>${r}</b>（餘數要比除數小）。`}},
d3(){const d=R(2,9),q=R(25,Math.floor(999/d));return {q:`<div class="big">${d*q} ÷ ${d} = ?</div>`,a:N(q),e:`從最高位開始除。驗算：${d} × ${q} = ${d*q}。答案 <b>${q}</b>。`}},
dword(){const d=R(3,9),q=R(3,12),r=R(1,d-1);const n=d*q+r;return {q:`有 ${n} 顆彈珠，每 ${d} 顆裝一袋，可以裝滿幾袋？剩下幾顆？`,a:M([{v:q,suf:'袋'},{v:r,suf:'顆'}]),e:`${n} ÷ ${d} = ${q} … ${r}，裝滿 <b>${q}</b> 袋，剩 <b>${r}</b> 顆。`}},
dceil(){const d=R(4,9),q=R(3,9),r=R(1,d-1);const n=d*q+r;return {q:`${n} 位同學要搭車，每輛車最多坐 ${d} 人，至少需要幾輛車？`,a:N(q+1),e:`${n} ÷ ${d} = ${q} … ${r}，剩下的 ${r} 人也要坐車，所以 ${q} + 1 = <b>${q+1}</b> 輛。`}},
dcheck(){const d=R(3,9),q=R(4,20),r=R(1,d-1);return {q:`<div class="big">□ ÷ ${d} = ${q} … ${r}</div>`,a:N(d*q+r),e:`被除數 = 除數 × 商 + 餘數 = ${d} × ${q} + ${r} = <b>${d*q+r}</b>。`}},
fpic(){const d=R(3,10),k=R(1,d-1);const f=Math.random()<.5?bar(k,d):pie(k,d);return {q:`塗色部分是整個圖形的幾分之幾？`,fig:f,a:F(k,d),e:`平分成 ${d} 份，塗了 ${k} 份，是 ${fr(k,d)}。`}},
fcmp(){if(Math.random()<.5){const d=R(4,12);let a=R(1,d-1),b=R(1,d-1);return {q:`比比看，○ 裡該填什麼？<div class="big">${fr(a,d)} ○ ${fr(b,d)}</div>`,a:CMP(a,b),e:`分母一樣，分子大的比較大。`}}
  const a=R(2,10);let b;do{b=R(2,10)}while(b===a);return {q:`比比看，○ 裡該填什麼？<div class="big">${fr(1,a)} ○ ${fr(1,b)}</div>`,a:CMP(b,a),e:`分子都是 1，分母越大，每一份越小。`}},
fadd(){const d=R(4,12),a=R(1,d-2),b=R(1,d-1-a);return {q:`<div class="big">${fr(a,d)} + ${fr(b,d)} = ?</div>`,a:F(a+b,d),e:`分母不變，分子相加：${a} + ${b} = ${a+b}，答案 ${fr(a+b,d)}。`}},
fsub(){const d=R(4,12),a=R(2,d-1),b=R(1,a-1);return {q:`<div class="big">${fr(a,d)} − ${fr(b,d)} = ?</div>`,a:F(a-b,d),e:`分母不變，分子相減：${a} − ${b} = ${a-b}，答案 ${fr(a-b,d)}。`}},
fone(){const d=R(2,12);if(Math.random()<.5)return {q:`<div class="big">1 = ${fr('□',d)}</div>`,a:N(d),e:`把 1 平分成 ${d} 份，${d} 份就是全部：1 = ${fr(d,d)}，□ = <b>${d}</b>。`};
  const k=R(1,d-1);return {q:`${k} 個 ${fr(1,d)} 合起來是多少？`,a:F(k,d),e:`${k} 個 ${fr(1,d)} 是 ${fr(k,d)}。`}},
fof(){const d=R(2,8),k=R(1,d-1),u=R(2,9);const n=d*u;return {q:`${n} 顆草莓的 ${fr(k,d)} 是幾顆？`,a:N(k*u),e:`先平分成 ${d} 份，每份 ${n} ÷ ${d} = ${u} 顆；取 ${k} 份：${u} × ${k} = <b>${k*u}</b> 顆。`}},
dcount(){const k=R(3,49);if(Math.random()<.5)return {q:`${k} 個 0.1 是多少？`,a:N(k/10),e:`10 個 0.1 是 1，${k} 個 0.1 是 <b>${dec(k/10)}</b>。`};
  return {q:`${dec(k/10)} 是幾個 0.1？`,a:N(k),e:`${dec(k/10)} 裡有 <b>${k}</b> 個 0.1。`}},
dfrac(){const k=R(1,9);if(Math.random()<.5)return {q:`<div class="big">${fr(k,10)} = ?（用小數表示）</div>`,a:N(k/10),e:`${fr(k,10)} 就是 ${k} 個 0.1 = <b>0.${k}</b>。`};
  return {q:`<div class="big">0.${k} = ${fr('□',10)}</div>`,a:N(k),e:`0.${k} 是 ${k} 個 0.1，也就是 ${fr(k,10)}，□ = <b>${k}</b>。`}},
dcmp(){const a=R(1,99),b=Math.random()<.2?a:R(1,99);return {q:`比比看，○ 裡該填什麼？<div class="big">${dec(a/10)} ○ ${dec(b/10)}</div>`,a:CMP(a,b),e:`先比整數部分，再比小數第一位。`}},
dadd(){const a=R(11,79),b=R(11,99-a);return {q:`<div class="big">${dec(a/10)} + ${dec(b/10)} = ?</div>`,a:N((a+b)/10),e:`小數點對齊再相加：答案 <b>${dec((a+b)/10)}</b>。`}},
dsub(){const a=R(30,99),b=R(5,a-1);return {q:`<div class="big">${dec(a/10)} − ${dec(b/10)} = ?</div>`,a:N((a-b)/10),e:`小數點對齊再相減：答案 <b>${dec((a-b)/10)}</b>。`}},
dlen(){const c=R(1,20),m=R(1,9);return {q:`${c} 公分 ${m} 毫米 = □ 公分`,a:N(c+m/10),e:`1 毫米 = 0.1 公分，${m} 毫米 = 0.${m} 公分，合起來 <b>${dec(c+m/10)}</b> 公分。`}},
mm(){const c=R(2,30),m=R(1,9);if(Math.random()<.5)return {q:`${c} 公分 = □ 毫米`,a:N(c*10),e:`1 公分 = 10 毫米，${c} 公分 = <b>${c*10}</b> 毫米。`};
  return {q:`${c*10+m} 毫米 = □ 公分 □ 毫米`,a:M([{v:c,suf:'公分'},{v:m,suf:'毫米'}]),e:`10 毫米 = 1 公分，${c*10+m} 毫米 = <b>${c} 公分 ${m} 毫米</b>。`}},
kg(){const k=R(1,9),g=R(1,999);if(Math.random()<.5)return {q:`${k} 公斤 ${g} 公克 = □ 公克`,a:N(k*1000+g),e:`1 公斤 = 1000 公克：${k*1000} + ${g} = <b>${k*1000+g}</b> 公克。`};
  return {q:`${k*1000+g} 公克 = □ 公斤 □ 公克`,a:M([{v:k,suf:'公斤'},{v:g,suf:'公克'}]),e:`1000 公克 = 1 公斤，所以是 <b>${k} 公斤 ${g} 公克</b>。`}},
L(){const l=R(1,9),ml=R(1,999);if(Math.random()<.5)return {q:`${l} 公升 ${ml} 毫公升 = □ 毫公升`,a:N(l*1000+ml),e:`1 公升 = 1000 毫公升：${l*1000} + ${ml} = <b>${l*1000+ml}</b> 毫公升。`};
  const a=R(300,900),b=R(200,1500);return {q:`水壺裡有 ${a} 毫公升的水，再倒入 ${b} 毫公升，共有幾毫公升？`,a:N(a+b),e:`${a} + ${b} = <b>${a+b}</b> 毫公升。`}},
sec(){const m=R(1,9),s=R(1,59);if(Math.random()<.5)return {q:`${m} 分 ${s} 秒 = □ 秒`,a:N(m*60+s),e:`1 分 = 60 秒：60 × ${m} + ${s} = <b>${m*60+s}</b> 秒。`};
  return {q:`${m*60+s} 秒 = □ 分 □ 秒`,a:M([{v:m,suf:'分'},{v:s,suf:'秒'}]),e:`${m*60+s} ÷ 60 = ${m} … ${s}，是 <b>${m} 分 ${s} 秒</b>。`}},
tadd(){const h=R(6,10),m=5*R(2,11),add=5*R(3,10);const t=h*60+m+add;return {q:`現在是 ${h} 時 ${m} 分，再過 ${add} 分鐘是幾時幾分？`,a:M([{v:Math.floor(t/60),suf:'時'},{v:t%60,suf:'分'}]),e:`${m} + ${add} = ${m+add} 分${m+add>=60?`，滿 60 分進 1 時`:''}，是 <b>${Math.floor(t/60)} 時 ${t%60} 分</b>。`}},
};

/* ======================================================
   四年級
   ====================================================== */
const PL=['個','十','百','千','萬','十萬','百萬','千萬','億'];
const g4={
bplace(){const n=R(100000000,999999999);const k=R(4,8);const d=Math.floor(n/10**k)%10;return {q:`${fmt(n)} 的<b>${PL[k]}位</b>數字是多少？`,a:N(d),e:`從右邊數：個、十、百、千、萬、十萬、百萬、千萬、億。${PL[k]}位是 <b>${d}</b>。`}},
bwrite(){const y=R(1,9),w=R(1,9999),r=Math.random()<.4?0:R(1,9999);const v=y*1e8+w*1e4+r;return {q:`「${y}億${w}萬${r||''}」寫成數字是多少？`,a:N(v),e:`億、萬各占四位一節：${y} | ${String(w).padStart(4,'0')} | ${String(r).padStart(4,'0')}，就是 <b>${v}</b>。`}},
round(){const p=pick([1000,10000]);const n=R(p*3,p*900+R(0,p));const v=Math.round(n/p)*p;const nm3=p===1000?'千':'萬';return {q:`把 ${fmt(n)} 用四捨五入法取概數到<b>${nm3}位</b>，是多少？`,a:N(v),e:`看${nm3}位的下一位（${p===1000?'百':'千'}位）是 ${Math.floor(n/(p/10))%10}，${Math.floor(n/(p/10))%10>=5?'五入':'四捨'}，得 <b>${fmt(v)}</b>。`}},
bcmp(){const a=R(10000000,999999999);const b=Math.random()<.5?a+pick([-1,1])*R(1,9)*10**R(3,6):R(10000000,999999999);return {q:`比比看，○ 裡該填什麼？<div class="big2">${fmt(a)} ○ ${fmt(b)}</div>`,a:CMP(a,b),e:`先比位數，位數一樣從最高位比起。`}},
bunit(){const t=R(0,3);if(t===0){const x=R(1,9)*10;return {q:`${x} 個一千萬是幾億？`,a:N(x/10),e:`10 個一千萬是 1 億，${x} 個一千萬是 <b>${x/10}</b> 億。`}}
  if(t===1){const y=R(2,9);return {q:`${y} 億 = □ 個一千萬`,a:N(y*10),e:`1 億 = 10 個一千萬，${y} 億 = <b>${y*10}</b> 個一千萬。`}}
  if(t===2)return {q:`1 億 = □ 個一萬`,a:N(10000),e:`1 億 = 10000 萬，也就是 <b>10000</b> 個一萬。`};
  const z=R(2,99);return {q:`${z} 萬 = □ 個一千`,a:N(z*10),e:`1 萬 = 10 個一千，${z} 萬 = <b>${z*10}</b> 個一千。`}},
m32(){const a=R(102,999),b=R(11,99);return {q:`<div class="big">${a} × ${b} = ?</div>`,a:N(a*b),e:`${a} × ${b%10} = ${a*(b%10)}，${a} × ${Math.floor(b/10)*10} = ${a*Math.floor(b/10)*10}，相加 <b>${a*b}</b>。`}},
d2(){const b=R(12,49),q=R(3,Math.floor(999/b));return {q:`<div class="big">${b*q} ÷ ${b} = ?</div>`,a:N(q),e:`試商後驗算：${b} × ${q} = ${b*q}。答案 <b>${q}</b>。`}},
drem2(){const b=R(12,45),q=R(3,Math.floor(900/b)),r=R(1,b-1);const n=b*q+r;return {q:`<div class="big">${n} ÷ ${b} = ? … ?</div>`,a:M([{v:q,suf:'…'},{v:r,suf:'（餘數）'}]),e:`${b} × ${q} = ${b*q}，${n} − ${b*q} = ${r}。商 <b>${q}</b> 餘 <b>${r}</b>。`}},
mzero(){if(Math.random()<.5){const a=R(12,99)*10,b=R(2,9)*100;return {q:`<div class="big">${a} × ${b} = ?</div>`,a:N(a*b),e:`先算 ${a/10} × ${b/100} = ${a/10*b/100}，再補 3 個 0：<b>${a*b}</b>。`}}
  const b=R(2,9)*10,q=R(2,90);return {q:`<div class="big">${b*q} ÷ ${b} = ?</div>`,a:N(q),e:`被除數和除數同時去掉一個 0：${b*q/10} ÷ ${b/10} = <b>${q}</b>。`}},
mdword(){if(Math.random()<.5){const a=R(105,480),b=R(12,40);return {q:`學校買了 ${b} 個書包，每個 ${a} 元，共要付多少元？`,a:N(a*b),e:`${a} × ${b} = <b>${a*b}</b> 元。`}}
  const b=R(12,36),q=R(5,30);return {q:`${b*q} 本作業簿平分給 ${b} 個班，每班分到幾本？`,a:N(q),e:`${b*q} ÷ ${b} = <b>${q}</b> 本。`}},
ord(){const t=R(0,5);let q,v,e;
  if(t===0){const a=R(10,99),b=R(2,12),c=R(2,9);q=`${a} + ${b} × ${c}`;v=a+b*c;e=`先乘後加：${b}×${c}=${b*c}，${a}+${b*c}=`}
  else if(t===1){const b=R(2,12),c=R(2,9),a=b*c+R(5,80);q=`${a} − ${b} × ${c}`;v=a-b*c;e=`先乘後減：${b}×${c}=${b*c}，${a}−${b*c}=`}
  else if(t===2){const a=R(5,40),b=R(5,40),c=R(2,9);q=`(${a} + ${b}) × ${c}`;v=(a+b)*c;e=`先算括號：${a}+${b}=${a+b}，${a+b}×${c}=`}
  else if(t===3){const b=R(2,9),qq=R(2,12),c=R(5,60);q=`${b*qq} ÷ ${b} + ${c}`;v=qq+c;e=`先除後加：${b*qq}÷${b}=${qq}，${qq}+${c}=`}
  else if(t===4){const c=R(2,9),qq=R(2,12),a=qq+R(5,60);q=`${a} − ${c*qq} ÷ ${c}`;v=a-qq;e=`先除後減：${c*qq}÷${c}=${qq}，${a}−${qq}=`}
  else {const a=R(3,12),b=R(3,12),c=R(2,9),d=R(2,9);if(a*b<c*d)return g4.ord();q=`${a} × ${b} − ${c} × ${d}`;v=a*b-c*d;e=`兩邊先乘：${a*b} − ${c*d} =`}
  return {q:`<div class="big">${q} = ?</div>`,a:N(v),e:e+` <b>${v}</b>。（先算括號，再乘除，後加減）`}},
par(){const c=R(2,9),qq=R(3,15),b=R(5,50),a=c*qq+b;return {q:`<div class="big">(${a} − ${b}) ÷ ${c} = ?</div>`,a:N(qq),e:`先算括號 ${a}−${b}=${a-b}，再 ${a-b}÷${c}=<b>${qq}</b>。`}},
w4(){const t=R(0,1);if(t===0){const a=R(12,45),b=R(3,9),pay=Math.ceil((a*b+1)/100)*100+pick([0,100]);return {q:`一枝色筆 ${a} 元，買 ${b} 枝，付 ${pay} 元，應找回多少元？（列成一個算式再算）`,a:N(pay-a*b),e:`${pay} − ${a} × ${b} = ${pay} − ${a*b} = <b>${pay-a*b}</b> 元。`}}
  let a,b,c;do{a=R(3,9);b=R(4,9);c=R(2,6)}while((a*b)%c);return {q:`每盒有 ${a} 個杯子蛋糕，${nm()}買了 ${b} 盒，平分給 ${c} 個小組，每組分到幾個？（列成一個算式再算）`,a:N(a*b/c),e:`${a} × ${b} ÷ ${c} = ${a*b} ÷ ${c} = <b>${a*b/c}</b> 個。`}},
easy(){const t=R(0,3),k=R(3,19);
  if(t===0)return {q:`<div class="big">25 × ${k} × 4 = ?</div>`,a:N(100*k),e:`先算 25 × 4 = 100，再 100 × ${k} = <b>${100*k}</b>。`};
  if(t===1)return {q:`<div class="big">125 × ${k} × 8 = ?</div>`,a:N(1000*k),e:`先算 125 × 8 = 1000，再 1000 × ${k} = <b>${1000*k}</b>。`};
  if(t===2){const a=R(11,89),b=R(11,89),c=100-b;return {q:`<div class="big">${a} + ${b} + ${c} = ?</div>`,a:N(a+100),e:`先算 ${b} + ${c} = 100，再加 ${a}：<b>${a+100}</b>。`}}
  return {q:`<div class="big">50 × ${k} × 2 = ?</div>`,a:N(100*k),e:`50 × 2 = 100，100 × ${k} = <b>${100*k}</b>。`}},
dist(){const t=R(0,2),a=R(12,89);
  if(t===0){const b=R(11,89),c=100-b;return {q:`<div class="big">${b} × ${a} + ${c} × ${a} = ?</div>`,a:N(100*a),e:`(${b} + ${c}) × ${a} = 100 × ${a} = <b>${100*a}</b>。`}}
  if(t===1)return {q:`<div class="big">${a} × 99 + ${a} = ?</div>`,a:N(100*a),e:`${a} × 99 + ${a} × 1 = ${a} × 100 = <b>${100*a}</b>。`};
  return {q:`<div class="big">${a} × 101 − ${a} = ?</div>`,a:N(100*a),e:`${a} × (101 − 1) = ${a} × 100 = <b>${100*a}</b>。`}},
toMix(){const d=R(2,9),w=R(1,5),r=R(1,d-1);const n=d*w+r;return {q:`把 <span class="big2">${fr(n,d)}</span> 化成帶分數。`,a:F(n,d,{mix:true,needMix:true}),e:`${n} ÷ ${d} = ${w} … ${r}，所以 ${fr(n,d)} = ${fr(r,d,w)}。`}},
toImp(){const d=R(2,9),w=R(1,5),r=R(1,d-1);return {q:`把 <span class="big2">${fr(r,d,w)}</span> 化成假分數。`,a:F(w*d+r,d),e:`${w} = ${fr(w*d,d)}，${fr(w*d,d)} + ${fr(r,d)} = ${fr(w*d+r,d)}。`}},
fadd(){const d=R(3,9);const w1=R(0,3),w2=R(1,3),r1=R(1,d-1),r2=R(1,d-1);const n=w1*d+r1+w2*d+r2;return {q:`<div class="big">${frv(w1*d+r1,d,{mix:true})} + ${frv(w2*d+r2,d,{mix:true})} = ?</div>`,a:F(n,d,{mix:true}),e:`整數加整數、分數加分數：答案 ${frv(n,d,{mix:true})}（也可寫成 ${fr(n,d)}）。`}},
fsub(){const d=R(3,9);const r1=R(1,d-2),r2=R(r1+1,d-1),w2=R(0,2),w1=w2+R(1,3);const n=w1*d+r1-(w2*d+r2);return {q:`<div class="big">${fr(r1,d,w1)} − ${frv(w2*d+r2,d,{mix:true})} = ?</div>`,a:F(n,d,{mix:true}),e:`${fr(r1,d)} 不夠減，向整數借 1 = ${fr(d,d)}：答案 ${frv(n,d,{mix:true})}。`}},
feq(){const d=R(2,6),n=R(1,d-1),k=R(2,5);return Math.random()<.5?{q:`<div class="big">${fr(n,d)} = ${fr('□',d*k)}</div>`,a:N(n*k),e:`分母乘以 ${k}，分子也要乘以 ${k}：□ = <b>${n*k}</b>。`}:{q:`<div class="big">${fr(n*k,d*k)} = ${fr('□',d)}</div>`,a:N(n),e:`分母除以 ${k}，分子也除以 ${k}：□ = <b>${n}</b>。`}},
fint(){const d=R(3,9),n=R(1,d-1),k=R(2,6);return {q:`<div class="big">${k} × ${fr(n,d)} = ?</div>`,a:F(k*n,d,{mix:true}),e:`${k} 個 ${fr(n,d)} 是 ${fr(k*n,d)}${k*n>=d?` = ${frv(k*n,d,{mix:true})}`:''}。`}},
d2place(){const n=R(101,999);if(Math.random()<.5)return {q:`${dec(n/100)} 是幾個 0.01？`,a:N(n),e:`1 = 100 個 0.01，${dec(n/100)} 是 <b>${n}</b> 個 0.01。`};
  const k=pick([0,1]);const dg=k?Math.floor(n/10)%10:n%10;return {q:`${(n/100).toFixed(2)} 的<b>${k?'十分位':'百分位'}</b>數字是多少？`,a:N(dg),e:`小數點後第一位是十分位、第二位是百分位。答案 <b>${dg}</b>。`}},
dadd2(){const a=R(101,899),b=R(15,999-a);return {q:`<div class="big">${(a/100).toFixed(2)} + ${dec(b/100)} = ?</div>`,a:N((a+b)/100),e:`小數點對齊：答案 <b>${dec((a+b)/100)}</b>。`}},
dsub2(){const a=R(300,999),b=R(15,a-10);return {q:`<div class="big">${dec(a/100)} − ${dec(b/100)} = ?</div>`,a:N((a-b)/100),e:`小數點對齊，位數不夠補 0：答案 <b>${dec((a-b)/100)}</b>。`}},
dmul(){const a=Math.random()<.5?R(11,99)/10:R(101,499)/100,b=R(2,9);const sc=Number.isInteger(a*10+1e-9)?10:100;const v=Math.round(a*sc)*b/sc;return {q:`<div class="big">${dec(a)} × ${b} = ?</div>`,a:N(v),e:`先當整數算 ${Math.round(a*sc)} × ${b} = ${Math.round(a*sc)*b}，再點回 ${sc===10?1:2} 位小數：<b>${dec(v)}</b>。`}},
dunit(){const t=R(0,2);if(t===0){const n=R(101,999);return {q:`${dec(n/100)} 公尺 = □ 公分`,a:N(n),e:`1 公尺 = 100 公分，${dec(n/100)} × 100 = <b>${n}</b> 公分。`}}
  if(t===1){const n=R(11,99);return {q:`${dec(n/10)} 公斤 = □ 公克`,a:N(n*100),e:`1 公斤 = 1000 公克，${dec(n/10)} × 1000 = <b>${n*100}</b> 公克。`}}
  const n=R(105,995);return {q:`${n} 公分 = □ 公尺`,a:N(n/100),e:`100 公分 = 1 公尺，${n} 公分 = <b>${dec(n/100)}</b> 公尺。`}},
dcmp2(){const a=R(100,999);const b=Math.random()<.5?Math.floor(a/10)*10+R(0,9):R(100,999);const sa=(a/100).toFixed(2),sb=Math.random()<.3&&b%10===0?dec(b/100):(b/100).toFixed(2);return {q:`比比看，○ 裡該填什麼？<div class="big">${sa} ○ ${sb}</div>`,a:CMP(a,b),e:`先比整數，再比十分位、百分位。`}},
tri(){const a=R(25,95),b=R(20,150-a);return {q:`三角形的兩個角是 ${a}° 和 ${b}°，第三個角是幾度？`,a:N(180-a-b),e:`三角形三個角合起來 180°：180 − ${a} − ${b} = <b>${180-a-b}</b>°。`}},
line(){if(Math.random()<.6){const x=R(20,160);return {q:`一條直線上，已知一個角是 ${x}°，? 是幾度？`,fig:angleLine(x),a:N(180-x),e:`平角是 180°：180 − ${x} = <b>${180-x}</b>°。`}}
  const a=R(60,150),b=R(50,150);return {q:`繞一點一圈的三個角，其中兩個是 ${a}° 和 ${b}°，第三個角是幾度？`,a:N(360-a-b),e:`周角是 360°：360 − ${a} − ${b} = <b>${360-a-b}</b>°。`}},
rper(){const w=R(6,30),h=R(3,w-1);return {q:`長方形的周長是幾公分？`,fig:rect(w+' 公分',h+' 公分',h/w),a:N(2*(w+h)),e:`(長 + 寬) × 2 = (${w} + ${h}) × 2 = <b>${2*(w+h)}</b> 公分。`}},
rarea(){const w=R(5,25),h=R(3,w);return {q:`長方形的面積是幾平方公分？`,fig:rect(w+' 公分',h+' 公分',h/w),a:N(w*h),e:`長 × 寬 = ${w} × ${h} = <b>${w*h}</b> 平方公分。`}},
sq(){const s=R(3,15);if(Math.random()<.5)return {q:`正方形的周長是 ${4*s} 公分，面積是幾平方公分？`,a:N(s*s),e:`邊長 = ${4*s} ÷ 4 = ${s}，面積 ${s} × ${s} = <b>${s*s}</b> 平方公分。`};
  return {q:`正方形的面積是 ${s*s} 平方公分，邊長是幾公分？`,a:N(s),e:`□ × □ = ${s*s}，□ = <b>${s}</b> 公分。`}},
aunit(){const t=R(0,1);if(t===0){const k=R(1,9);return {q:`${k} 平方公尺 = □ 平方公分`,a:N(k*10000),e:`1 平方公尺 = 100 × 100 = 10000 平方公分，${k} 平方公尺 = <b>${k*10000}</b> 平方公分。`}}
  const w=R(3,9),h=R(2,6);return {q:`一塊長方形花圃長 ${w} 公尺、寬 ${h} 公尺，面積是幾平方公尺？`,a:N(w*h),e:`${w} × ${h} = <b>${w*h}</b> 平方公尺。`}},
};

/* ======================================================
   五年級
   ====================================================== */
const FACN=[12,16,18,20,24,28,30,32,36,40,42,45,48,50,54,56,60,64,72];
const facs=n=>{const r=[];for(let i=1;i<=n;i++)if(n%i===0)r.push(i);return r};
function coprimePair(lo,hi){let x,y;do{x=R(lo,hi);y=R(lo,hi)}while(x===y||gcd(x,y)!==1);return [x,y]}
const g5={
nfac(){const n=pick(FACN);const f=facs(n);return {q:`${n} 有幾個因數？`,a:N(f.length),e:`${n} 的因數：${f.join('、')}，共 <b>${f.length}</b> 個。`}},
isfac(){const n=pick(FACN);const f=facs(n).filter(x=>x>1&&x<n);const c=pick(f);const w=[];let g=0;while(w.length<3&&g++<100){const x=R(2,n-1);if(n%x&&w.indexOf(String(x))<0)w.push(String(x))}
  return {q:`下面哪一個是 ${n} 的因數？`,a:MC(String(c),w),e:`${n} ÷ ${c} = ${n/c}，可以整除，所以 <b>${c}</b> 是 ${n} 的因數。`}},
ismul(){const k=R(3,9),c=k*R(3,12);const w=[];let g=0;while(w.length<3&&g++<100){const x=c+R(-9,9);if(x>0&&x%k&&w.indexOf(String(x))<0)w.push(String(x))}
  return {q:`下面哪一個是 ${k} 的倍數？`,a:MC(String(c),w),e:`${c} = ${k} × ${c/k}，所以 <b>${c}</b> 是 ${k} 的倍數。`}},
gcd(){const g=R(2,12);const [x,y]=coprimePair(1,6);const a=g*x,b=g*y;return {q:`${a} 和 ${b} 的<b>最大公因數</b>是多少？`,a:N(g),e:`${a} 的因數：${facs(a).join('、')}；${b} 的因數：${facs(b).join('、')}。最大的公因數是 <b>${g}</b>。`}},
lcm(){let a,b;do{a=R(2,15);b=R(2,15)}while(a===b||lcm(a,b)>120);const v=lcm(a,b);return {q:`${a} 和 ${b} 的<b>最小公倍數</b>是多少？`,a:N(v),e:`${a} 的倍數：${[1,2,3,4,5,6].map(i=>a*i).join('、')}…；${b} 的倍數：${[1,2,3,4,5,6].map(i=>b*i).join('、')}…。最小的公倍數是 <b>${v}</b>。`}},
mult(){const k=R(3,12),L=pick([30,50,100]);const v=Math.floor(L/k);return {q:`1 到 ${L} 之中，${k} 的倍數有幾個？`,a:N(v),e:`${L} ÷ ${k} = ${v} … ${L%k}，所以有 <b>${v}</b> 個（${k}、${2*k}、…、${k*v}）。`}},
simp(){const d=R(3,12);let n;do{n=R(1,d-1)}while(gcd(n,d)!==1);const k=R(2,6);return {q:`把 <span class="big2">${fr(n*k,d*k)}</span> 約成最簡分數。`,a:F(n,d,{reduce:true}),e:`分子、分母同除以最大公因數 ${k}：${fr(n,d)}。`}},
expand(){const d=R(2,9);let n;do{n=R(1,d-1)}while(gcd(n,d)!==1);const k=R(2,6);return Math.random()<.5?{q:`<div class="big">${fr(n,d)} = ${fr('□',d*k)}</div>`,a:N(n*k),e:`分母 × ${k}，分子也 × ${k}：□ = <b>${n*k}</b>。`}:{q:`<div class="big">${fr(n,d)} = ${fr(n*k,'□')}</div>`,a:N(d*k),e:`分子 × ${k}，分母也 × ${k}：□ = <b>${d*k}</b>。`}},
fcmp(){let a,b,c,d;do{b=R(2,12);d=R(2,12);a=R(1,b-1);c=R(1,d-1)}while(b===d||a*d===b*c);const L=lcm(b,d);return {q:`比比看，○ 裡該填什麼？<div class="big">${fr(a,b)} ○ ${fr(c,d)}</div>`,a:CMP(a*d,c*b),e:`通分成分母 ${L}：${fr(a*L/b,L)} 和 ${fr(c*L/d,L)}，比分子就知道。`}},
fadd(){let a,b,c,d;do{b=R(2,10);d=R(2,10);a=R(1,b-1);c=R(1,d-1)}while(b===d||lcm(b,d)>40);const L=lcm(b,d);const n=a*L/b+c*L/d;return {q:`<div class="big">${fr(a,b)} + ${fr(c,d)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(n,L,{reduce:true,mix:true}),e:`通分：${fr(a*L/b,L)} + ${fr(c*L/d,L)} = ${fr(n,L)} = ${frv(n,L,{reduce:true,mix:true})}。`}},
fsub(){let a,b,c,d;do{b=R(2,10);d=R(2,10);a=R(1,b-1);c=R(1,d-1)}while(b===d||lcm(b,d)>40||a*d<=c*b);const L=lcm(b,d);const n=a*L/b-c*L/d;return {q:`<div class="big">${fr(a,b)} − ${fr(c,d)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(n,L,{reduce:true,mix:true}),e:`通分：${fr(a*L/b,L)} − ${fr(c*L/d,L)} = ${fr(n,L)} = ${frv(n,L,{reduce:true,mix:true})}。`}},
mixadd(){let a,b,c,d;do{b=R(2,8);d=R(2,8);a=R(1,b-1);c=R(1,d-1)}while(b===d||lcm(b,d)>24);const w1=R(1,4),w2=R(1,4),L=lcm(b,d);const n=(w1+w2)*L+a*L/b+c*L/d;return {q:`<div class="big">${fr(a,b,w1)} + ${fr(c,d,w2)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(n,L,{reduce:true,mix:true}),e:`整數 ${w1}+${w2}=${w1+w2}，分數通分 ${fr(a*L/b,L)}+${fr(c*L/d,L)}，合起來 ${frv(n,L,{reduce:true,mix:true})}。`}},
fxi(){const d=R(3,12),n=R(1,d-1),k=R(2,12);return {q:`<div class="big">${fr(n,d)} × ${k} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(n*k,d,{reduce:true,mix:true}),e:`分子乘整數：${fr(n+' × '+k,d)} = ${fr(n*k,d)} = ${frv(n*k,d,{reduce:true,mix:true})}。`}},
fxf(){let a,b,c,d;do{b=R(2,9);d=R(2,9);a=R(1,b-1);c=R(1,d-1)}while(gcd(a,b)>1||gcd(c,d)>1);return {q:`<div class="big">${fr(a,b)} × ${fr(c,d)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(a*c,b*d,{reduce:true}),e:`分子乘分子、分母乘分母：${fr(a*c,b*d)} = ${frv(a*c,b*d,{reduce:true})}。`}},
mxi(){const d=R(2,8),n=R(1,d-1),w=R(1,3),k=R(2,6);const N0=w*d+n;return {q:`<div class="big">${fr(n,d,w)} × ${k} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(N0*k,d,{reduce:true,mix:true}),e:`先化成假分數 ${fr(N0,d)}，× ${k} = ${fr(N0*k,d)} = ${frv(N0*k,d,{reduce:true,mix:true})}。`}},
idiv(){let a,b;do{a=R(1,15);b=R(2,12)}while(a%b===0);return {q:`<div class="big">${a} ÷ ${b} = ?</div><div class="tip">用最簡分數表示</div>`,a:F(a,b,{reduce:true,mix:true}),e:`${a} ÷ ${b} = ${fr(a,b)}${gcd(a,b)>1||a>b?` = ${frv(a,b,{reduce:true,mix:true})}`:''}。`}},
fword(){let a,b,c,d;do{b=R(2,9);d=R(2,6);a=R(1,b-1);c=R(1,d-1)}while(gcd(a,b)>1||gcd(c,d)>1);return {q:`一條緞帶長 ${fr(a,b)} 公尺，用掉其中的 ${fr(c,d)}，用掉幾公尺？<div class="tip">答案要約成最簡分數</div>`,a:F(a*c,b*d,{reduce:true}),e:`「${fr(a,b)} 的 ${fr(c,d)}」用乘法：${fr(a,b)} × ${fr(c,d)} = ${frv(a*c,b*d,{reduce:true})} 公尺。`}},
fof(){const d=R(2,9),n=R(1,d-1),u=R(2,15);return {q:`${d*u} 的 ${fr(n,d)} 是多少？`,a:N(n*u),e:`${d*u} × ${fr(n,d)} = ${d*u} ÷ ${d} × ${n} = <b>${n*u}</b>。`}},
dxd(){const a=R(11,99),b=R(11,99);return {q:`<div class="big">${dec(a/10)} × ${dec(b/10)} = ?</div>`,a:N(a*b/100),e:`${a} × ${b} = ${a*b}，兩個數共 2 位小數，點回 2 位：<b>${dec(a*b/100)}</b>。`}},
dxd2(){const a=R(101,999),b=R(2,9);return {q:`<div class="big">${(a/100).toFixed(2)} × ${dec(b/10)} = ?</div>`,a:N(a*b/1000),e:`${a} × ${b} = ${a*b}，共 3 位小數：<b>${dec(a*b/1000)}</b>。`}},
shift(){const m=R(11,999),s=R(1,2),k=pick([10,100,1000]);const x=m/10**s;const mul=Math.random()<.6;const v=mul?x*k:x/k;return {q:`<div class="big">${dec(x)} ${mul?'×':'÷'} ${k} = ?</div>`,a:N(v),e:`${mul?'乘':'除以'} ${k}，小數點向${mul?'右':'左'}移 ${String(k).length-1} 位：<b>${dec(v)}</b>。`}},
dword(){const p=R(15,95),k=R(12,48);return {q:`每公斤香蕉 ${p} 元，買 ${dec(k/10)} 公斤要付多少元？`,a:N(p*k/10),e:`${p} × ${dec(k/10)} = <b>${dec(p*k/10)}</b> 元。`}},
pct(){const t=R(0,2);if(t===0){const p=R(1,99);return {q:`<div class="big">${dec(p/100)} = □ %</div>`,a:N(p),e:`小數 × 100 就是百分率：${dec(p/100)} = <b>${p}</b>%。`}}
  if(t===1){const p=R(1,99);return {q:`<div class="big">${p}% = ?（用小數表示）</div>`,a:N(p/100),e:`${p}% = ${fr(p,100)} = <b>${dec(p/100)}</b>。`}}
  const [n,d]=pick([[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,10],[3,10],[7,10],[1,20],[1,25]]);return {q:`<div class="big">${fr(n,d)} = □ %</div>`,a:N(n*100/d),e:`${fr(n,d)} = ${fr(n*100/d,100)} = <b>${n*100/d}</b>%。`}},
disc(){const pr=100*R(2,20);const [z,r,s]=pick([[9,90,'九折'],[8,80,'八折'],[7,70,'七折'],[75,75,'七五折'],[85,85,'八五折'],[6,60,'六折']]);return {q:`一件外套定價 ${pr} 元，打${s}出售，售價是多少元？`,a:N(pr*r/100),e:`打${s}就是定價的 ${r}%：${pr} × ${dec(r/100)} = <b>${pr*r/100}</b> 元。`}},
pof(){const N0=20*R(2,25),p=5*R(1,19);return {q:`全校有 ${N0} 人，其中 ${p}% 參加運動會，參加的有幾人？`,a:N(N0*p/100),e:`${N0} × ${p}% = ${N0} × ${dec(p/100)} = <b>${N0*p/100}</b> 人。`}},
para(){const b=R(5,25),h=R(3,18);return {q:`平行四邊形的面積是幾平方公分？`,fig:para(b+' 公分',h+' 公分'),a:N(b*h),e:`底 × 高 = ${b} × ${h} = <b>${b*h}</b> 平方公分。`}},
tri(){const b=R(4,24),h=2*R(2,9);return Math.random()<.5?{q:`三角形的面積是幾平方公分？`,fig:tri(b+' 公分',h+' 公分'),a:N(b*h/2),e:`底 × 高 ÷ 2 = ${b} × ${h} ÷ 2 = <b>${b*h/2}</b> 平方公分。`}:{q:`三角形的面積是幾平方公分？`,fig:tri(h+' 公分',b+' 公分'),a:N(b*h/2),e:`底 × 高 ÷ 2 = ${h} × ${b} ÷ 2 = <b>${b*h/2}</b> 平方公分。`}},
trap(){let t,b,h;do{t=R(3,14);b=R(t+2,24);h=R(3,14)}while(((t+b)*h)%2);return {q:`梯形的面積是幾平方公分？`,fig:trap('上底 '+t+' 公分','下底 '+b+' 公分',h+' 公分'),a:N((t+b)*h/2),e:`(上底 + 下底) × 高 ÷ 2 = (${t} + ${b}) × ${h} ÷ 2 = <b>${(t+b)*h/2}</b> 平方公分。`}},
hgt(){const b=R(4,20),h=R(3,15);if(Math.random()<.5)return {q:`平行四邊形的面積是 ${b*h} 平方公分，底是 ${b} 公分，高是幾公分？`,a:N(h),e:`高 = 面積 ÷ 底 = ${b*h} ÷ ${b} = <b>${h}</b> 公分。`};
  const bb=2*R(2,10);return {q:`三角形的面積是 ${bb*h/2} 平方公分，底是 ${bb} 公分，高是幾公分？`,a:N(h),e:`高 = 面積 × 2 ÷ 底 = ${bb*h/2} × 2 ÷ ${bb} = <b>${h}</b> 公分。`}},
hunit(){const t=R(0,2);if(t===0){const k=R(1,9);return {q:`${k} 公頃 = □ 平方公尺`,a:N(k*10000),e:`1 公頃 = 10000 平方公尺，${k} 公頃 = <b>${k*10000}</b> 平方公尺。`}}
  if(t===1){const k=R(1,9);return {q:`${k} 平方公里 = □ 公頃`,a:N(k*100),e:`1 平方公里 = 100 公頃，${k} 平方公里 = <b>${k*100}</b> 公頃。`}}
  const k=R(2,9);return {q:`${k*10000} 平方公尺 = □ 公頃`,a:N(k),e:`10000 平方公尺 = 1 公頃，答案 <b>${k}</b> 公頃。`}},
cub(){const l=R(3,15),w=R(2,10),h=R(2,10);return {q:`長方體的體積是幾立方公分？`,fig:cuboid(l+' 公分',w+' 公分',h+' 公分'),a:N(l*w*h),e:`長 × 寬 × 高 = ${l} × ${w} × ${h} = <b>${l*w*h}</b> 立方公分。`}},
cube(){const a=R(2,12);return {q:`一個正方體的邊長是 ${a} 公分，體積是幾立方公分？`,a:N(a*a*a),e:`邊長 × 邊長 × 邊長 = ${a} × ${a} × ${a} = <b>${a*a*a}</b> 立方公分。`}},
vunit(){const t=R(0,2);if(t===0){const k=R(1,9);return {q:`${k} 公升 = □ 立方公分`,a:N(k*1000),e:`1 公升 = 1000 立方公分，答案 <b>${k*1000}</b>。`}}
  if(t===1){const k=R(11,95);return {q:`${k*100} 立方公分 = □ 公升`,a:N(k/10),e:`1000 立方公分 = 1 公升，${k*100} ÷ 1000 = <b>${dec(k/10)}</b> 公升。`}}
  return {q:`1 立方公尺 = □ 立方公分`,a:N(1000000),e:`1 立方公尺 = 100 × 100 × 100 = <b>1000000</b> 立方公分。`}},
edge(){const l=R(3,12),w=R(2,10),h=R(2,10);return {q:`長方體的體積是 ${l*w*h} 立方公分，長 ${l} 公分、寬 ${w} 公分，高是幾公分？`,a:N(h),e:`高 = 體積 ÷ (長 × 寬) = ${l*w*h} ÷ ${l*w} = <b>${h}</b> 公分。`}},
water(){const l=R(10,30),w=R(8,20),h=R(1,6);return {q:`一個長方體水箱，底面長 ${l} 公分、寬 ${w} 公分。放入一顆石頭（完全沉入水中）後，水面上升 ${h} 公分。石頭的體積是幾立方公分？`,a:N(l*w*h),e:`石頭體積 = 上升的水的體積 = ${l} × ${w} × ${h} = <b>${l*w*h}</b> 立方公分。`}},
};

/* ======================================================
   六年級
   ====================================================== */
const PRIMES=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97];
const FAKEP=[21,27,33,39,49,51,57,63,69,77,81,87,91,93,95,99,15,25,35,45,55,65,85];
const pfac=n=>{const r=[];let d=2;while(n>1){while(n%d===0){r.push(d);n/=d}d++}return r};
const g6={
pf(){const n=pick([12,18,20,24,28,30,36,40,42,44,45,48,50,52,54,56,60,63,66,70,72,75,78,80,84,90,96,98,100,108,120]);const f=pfac(n);const ok=f.join(' × ');
  const w=new Set();
  if(f.length>=3){const m=f.slice();const x=m.shift()*m.shift();m.unshift(x);w.add(m.sort((a,b)=>a-b).join(' × '))} // 有合數，不是質因數分解
  {const m=f.slice();m[m.length-1]=PRIMES[(PRIMES.indexOf(m[m.length-1])+1)%10];w.add(m.sort((a,b)=>a-b).join(' × '))}
  {const m=f.slice();m.pop();if(m.length)w.add(m.join(' × '))}
  {const m=f.slice();m.push(2);w.add(m.sort((a,b)=>a-b).join(' × '))}
  return {q:`${n} 的<b>質因數分解</b>是哪一個？`,a:MC(ok,[...w]),e:`用短除法一直除以質數：${n} = <b>${ok}</b>。每一個因數都要是質數，乘起來要等於 ${n}。`}},
prime(){const p=pick(PRIMES.slice(4));const w=shuffle(FAKEP).slice(0,3).map(String);return {q:`下面哪一個是<b>質數</b>？`,a:MC(String(p),w),e:`質數只有 1 和自己兩個因數。<b>${p}</b> 是質數；${w.map(x=>`${x} = ${pfac(+x).join('×')}`).join('，')}。`}},
gcd(){const g=R(3,18);const [x,y]=coprimePair(2,9);const a=g*x,b=g*y;return {q:`${a} 和 ${b} 的<b>最大公因數</b>是多少？`,a:N(g),e:`${a} = ${pfac(a).join('×')}，${b} = ${pfac(b).join('×')}，共同的質因數相乘 = <b>${g}</b>。`}},
lcm(){let a,b;do{a=R(4,24);b=R(4,24)}while(a===b||lcm(a,b)>240||a%b===0||b%a===0);const v=lcm(a,b);return {q:`${a} 和 ${b} 的<b>最小公倍數</b>是多少？`,a:N(v),e:`最大公因數是 ${gcd(a,b)}，最小公倍數 = ${a} × ${b} ÷ ${gcd(a,b)} = <b>${v}</b>。`}},
gword(){const g=R(3,15);const [x,y]=coprimePair(2,8);return {q:`有 ${g*x} 公分和 ${g*y} 公分的兩條繩子，要剪成一樣長的小段且沒有剩，每段最長是幾公分？`,a:N(g),e:`求 ${g*x} 和 ${g*y} 的最大公因數 = <b>${g}</b> 公分。`}},
lword(){let a,b;do{a=R(4,20);b=R(4,20)}while(a===b||lcm(a,b)>180||a%b===0||b%a===0);return {q:`紅線公車每 ${a} 分鐘一班，藍線公車每 ${b} 分鐘一班。早上兩班車同時發車，至少再過幾分鐘又會同時發車？`,a:N(lcm(a,b)),e:`求 ${a} 和 ${b} 的最小公倍數 = <b>${lcm(a,b)}</b> 分鐘。`}},
fdi(){const d=R(2,9),n=R(1,d-1),k=R(2,6);return {q:`<div class="big">${fr(n,d)} ÷ ${k} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(n,d*k,{reduce:true}),e:`${fr(n,d)} ÷ ${k} = ${fr(n,d)} × ${fr(1,k)} = ${frv(n,d*k,{reduce:true})}。`}},
idf(){const d=R(2,9),n=R(1,d-1),k=R(1,8);return {q:`<div class="big">${k} ÷ ${fr(n,d)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(k*d,n,{reduce:true,mix:true}),e:`除以一個分數 = 乘以它的倒數：${k} × ${fr(d,n)} = ${frv(k*d,n,{reduce:true,mix:true})}。`}},
fdf(){let a,b,c,d;do{b=R(2,9);d=R(2,9);a=R(1,b-1);c=R(1,d-1)}while(gcd(a,b)>1||gcd(c,d)>1);return {q:`<div class="big">${fr(a,b)} ÷ ${fr(c,d)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(a*d,b*c,{reduce:true,mix:true}),e:`${fr(a,b)} × ${fr(d,c)} = ${fr(a*d,b*c)} = ${frv(a*d,b*c,{reduce:true,mix:true})}。`}},
mdf(){const b=R(2,6),a=R(1,b-1),w=R(1,3),d=R(2,8),c=R(1,d-1);const N0=w*b+a;return {q:`<div class="big">${fr(a,b,w)} ÷ ${fr(c,d)} = ?</div><div class="tip">答案要約成最簡分數</div>`,a:F(N0*d,b*c,{reduce:true,mix:true}),e:`先化成假分數 ${fr(N0,b)}，再乘倒數 ${fr(d,c)}：${frv(N0*d,b*c,{reduce:true,mix:true})}。`}},
fdword(){if(Math.random()<.5){const d=R(2,9),n=R(1,d-1),k=R(2,5);return {q:`${fr(n,d)} 公升的果汁平分裝成 ${k} 杯，每杯有幾公升？<div class="tip">答案要約成最簡分數</div>`,a:F(n,d*k,{reduce:true}),e:`${fr(n,d)} ÷ ${k} = ${frv(n,d*k,{reduce:true})} 公升。`}}
  const d=R(2,6),n=R(1,d-1),q=R(3,12);const L=n*q;return {q:`一條 ${frv(L,d,{mix:true,reduce:true})} 公尺長的彩帶，每 ${fr(n,d)} 公尺剪一段，可以剪成幾段？`,a:N(q),e:`${fr(L,d)} ÷ ${fr(n,d)} = ${L} ÷ ${n} = <b>${q}</b> 段。`}},
ddi(){const q=R(11,999),k=R(2,9);return {q:`<div class="big">${dec(q*k/100)} ÷ ${k} = ?</div>`,a:N(q/100),e:`商的小數點要和被除數對齊：<b>${dec(q/100)}</b>。驗算 ${dec(q/100)} × ${k} = ${dec(q*k/100)}。`}},
idd(){let dv,q,n;do{dv=pick([0.2,0.4,0.5,0.25,0.8,1.5,2.5,0.6,1.2,0.75]);q=R(2,40);n=Math.round(dv*q*100)/100}while(!Number.isInteger(n));return {q:`<div class="big">${n} ÷ ${dv} = ?</div>`,a:N(q),e:`被除數和除數同乘 ${dv*100%10?100:10}，變成整數除法：答案 <b>${q}</b>。`}},
ddd(){const d=R(2,25),q=R(2,60);const D=d/10,Q=q/10;const n=d*q/100;return {q:`<div class="big">${dec(n)} ÷ ${dec(D)} = ?</div>`,a:N(Q),e:`除數 ${dec(D)} 變成整數 ${d}（同乘 10）：${dec(n*10)} ÷ ${d} = <b>${dec(Q)}</b>。`}},
dround(){let a,b;do{a=R(10,99);b=pick([3,6,7,9])}while(a%b===0);const v=Math.round(a/b*10)/10;return {q:`${a} ÷ ${b} 的商，用四捨五入法取到<b>小數第一位</b>是多少？`,a:N(v),e:`${a} ÷ ${b} = ${(a/b).toFixed(3)}…，看小數第二位四捨五入：<b>${dec(v)}</b>。`}},
ddword(){const k=R(3,9),q=R(12,95);return {q:`${dec(k*q/10)} 公斤的米平分裝成 ${k} 袋，每袋幾公斤？`,a:N(q/10),e:`${dec(k*q/10)} ÷ ${k} = <b>${dec(q/10)}</b> 公斤。`}},
rval(){let a,b;do{a=R(1,20);b=R(1,20)}while(a===b);return {q:`${a} : ${b} 的<b>比值</b>是多少？<div class="tip">用最簡分數（或整數）表示</div>`,a:F(a,b,{reduce:true,mix:true}),e:`比值 = 前項 ÷ 後項 = ${a} ÷ ${b} = ${frv(a,b,{reduce:true,mix:true})}。`}},
req(){const [a,b]=coprimePair(1,9);const k=R(2,9);return Math.random()<.5?{q:`<div class="big">${a} : ${b} = ${a*k} : □</div>`,a:N(b*k),e:`前項乘以 ${k}，後項也乘以 ${k}：□ = <b>${b*k}</b>。`}:{q:`<div class="big">${a*k} : ${b*k} = □ : ${b}</div>`,a:N(a),e:`後項除以 ${k}，前項也除以 ${k}：□ = <b>${a}</b>。`}},
rsimp(){const [x,y]=coprimePair(1,9);if(Math.random()<.65){const g=R(2,12);return {q:`把 ${x*g} : ${y*g} 化成<b>最簡整數比</b>。`,a:M([{v:x},{v:y,pre:':'}]),e:`前後項同除以最大公因數 ${g}：<b>${x} : ${y}</b>。`}}
  return {q:`把 ${dec(x/10)} : ${dec(y/10)} 化成<b>最簡整數比</b>。`,a:M([{v:x},{v:y,pre:':'}]),e:`前後項同乘 10 得 ${x} : ${y}，已經是最簡：<b>${x} : ${y}</b>。`}},
rsplit(){const [a,b]=coprimePair(1,7);const u=R(3,30);const T=(a+b)*u;const big=Math.random()<.5;const [p,q2]=two();return {q:`${p}和${q2}依 ${a} : ${b} 分 ${T} 張卡片，${big?p:q2}分到幾張？`,a:N((big?a:b)*u),e:`全部分成 ${a}+${b}=${a+b} 份，每份 ${T}÷${a+b}=${u} 張；${big?p:q2}占 ${big?a:b} 份：<b>${(big?a:b)*u}</b> 張。`}},
pct(){const N0=pick([20,25,40,50]);let k;do{k=R(1,N0-1)}while((k*100)%N0);const p=k*100/N0;return {q:`某班有 ${N0} 人，其中 ${k} 人戴眼鏡，戴眼鏡的人占全班的百分之幾？`,a:M([{v:p,suf:'%'}]),e:`${k} ÷ ${N0} = ${dec(k/N0)} = <b>${p}%</b>。`}},
v(){if(Math.random()<.5){const v=R(30,90),t=R(2,5);return {q:`一輛車 ${t} 小時行駛 ${v*t} 公里，平均時速是多少公里？`,a:N(v),e:`速率 = 距離 ÷ 時間 = ${v*t} ÷ ${t} = <b>${v}</b> 公里/時。`}}
  const v=R(50,90),t=R(4,20);return {q:`${nm()}走路 ${t} 分鐘走了 ${v*t} 公尺，平均分速是多少公尺？`,a:N(v),e:`${v*t} ÷ ${t} = <b>${v}</b> 公尺/分。`}},
dist(){const v=R(40,95),t=R(2,6);if(Math.random()<.5)return {q:`火車的時速是 ${v} 公里，${t} 小時可以行駛幾公里？`,a:N(v*t),e:`距離 = 速率 × 時間 = ${v} × ${t} = <b>${v*t}</b> 公里。`};
  const s=R(3,9),m=R(10,40);return {q:`腳踏車的分速是 ${s*50} 公尺，騎了 ${m} 分鐘，騎了幾公里？`,a:N(s*50*m/1000),e:`${s*50} × ${m} = ${s*50*m} 公尺 = <b>${dec(s*50*m/1000)}</b> 公里。`}},
time(){const v=R(30,90),t=R(2,8);return {q:`一艘船的時速是 ${v} 公里，要行駛 ${v*t} 公里，需要幾小時？`,a:N(t),e:`時間 = 距離 ÷ 速率 = ${v*t} ÷ ${v} = <b>${t}</b> 小時。`}},
vconv(){if(Math.random()<.5){const v=3*R(10,30);return {q:`時速 ${v} 公里 = 分速 □ 公尺`,a:N(v*1000/60),e:`${v} 公里 = ${v*1000} 公尺，1 小時 = 60 分：${v*1000} ÷ 60 = <b>${v*1000/60}</b> 公尺/分。`}}
  const s=5*R(1,6);return {q:`秒速 ${s} 公尺 = 時速 □ 公里`,a:N(s*3.6),e:`1 小時 = 3600 秒：${s} × 3600 = ${s*3600} 公尺 = <b>${dec(s*3.6)}</b> 公里/時。`}},
circ(){if(Math.random()<.5){const d=R(2,20);return {q:`圓的周長是幾公分？（圓周率用 3.14）`,fig:circleD('直徑 '+d+' 公分'),a:N(314*d/100),e:`周長 = 直徑 × 3.14 = ${d} × 3.14 = <b>${dec(314*d/100)}</b> 公分。`}}
  const r=R(2,12);return {q:`圓的周長是幾公分？（圓周率用 3.14）`,fig:circle('半徑 '+r+' 公分'),a:N(628*r/100),e:`周長 = 半徑 × 2 × 3.14 = ${r} × 2 × 3.14 = <b>${dec(628*r/100)}</b> 公分。`}},
carea(){const r=R(2,12);return {q:`圓的面積是幾平方公分？（圓周率用 3.14）`,fig:circle('半徑 '+r+' 公分'),a:N(314*r*r/100),e:`面積 = 半徑 × 半徑 × 3.14 = ${r} × ${r} × 3.14 = <b>${dec(314*r*r/100)}</b> 平方公分。`}},
semi(){const r=R(2,10);return {q:`一個半圓，半徑 ${r} 公分，它的周長（含直徑）是幾公分？（圓周率用 3.14）`,a:N((314*r+200*r)/100),e:`半圓弧 = ${r} × 2 × 3.14 ÷ 2 = ${dec(314*r/100)}，加直徑 ${2*r}：<b>${dec((314*r+200*r)/100)}</b> 公分。`}},
cyl(){const r=R(1,8),h=R(2,15);return {q:`圓柱的體積是幾立方公分？（圓周率用 3.14）`,fig:cyl('半徑 '+r+' 公分','高 '+h+' 公分'),a:N(314*r*r*h/100),e:`底面積 × 高 = ${r} × ${r} × 3.14 × ${h} = <b>${dec(314*r*r*h/100)}</b> 立方公分。`}},
prism(){const b=R(3,12),h=2*R(1,6),H=R(3,15);if(Math.random()<.5)return {q:`一個三角柱，底面三角形的底 ${b} 公分、高 ${h} 公分，柱高 ${H} 公分，體積是幾立方公分？`,a:N(b*h/2*H),e:`底面積 ${b} × ${h} ÷ 2 = ${b*h/2}，× 柱高 ${H} = <b>${b*h/2*H}</b> 立方公分。`};
  const A=R(12,80);return {q:`一個柱體的底面積是 ${A} 平方公分，高 ${H} 公分，體積是幾立方公分？`,a:N(A*H),e:`柱體體積 = 底面積 × 高 = ${A} × ${H} = <b>${A*H}</b> 立方公分。`}},
};

window.MQ_GEN={g2,g3,g4,g5,g6,m258,m3697,mAll,util:{fr,frv,gcd,dec,simp,R,pick,shuffle}};
})();
