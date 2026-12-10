// 用法：node tools/check-gen.js  —— 每個題型跑 400 次，檢查答案合理、可被判定為正確
const fs=require('fs'),path=require('path'),vm=require('vm');
const ctx={window:{},console};vm.createContext(ctx);
for(const f of ['gen.js','curriculum.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f),'utf8'),ctx);
const W=ctx.window.MQ_WORLDS,{gcd}=ctx.window.MQ_GEN.util;
let bad=0,count=0;
function fail(where,q,msg){bad++;if(bad<40)console.log('✘',where,msg,JSON.stringify(q.a),q.q.replace(/<[^>]+>/g,' ').slice(0,120))}
const isNum=v=>typeof v==='number'&&isFinite(v)&&v>=0;
const decOK=v=>Math.abs(v*1e6-Math.round(v*1e6))<1e-6;
W.forEach(w=>w.maps.forEach((m,mi)=>m.gens.forEach((g,gi)=>{
  const where=`G${w.g} 地圖${mi+1} #${gi} ${g.name}`;
  if(typeof g!=='function'){bad++;console.log('missing gen',where);return}
  for(let i=0;i<400;i++){count++;let q;try{q=g()}catch(e){fail(where,{a:{},q:''},'throw '+e.message);break}
    if(!q||typeof q.q!=='string'||!q.e||!q.a){fail(where,q||{a:{},q:''},'shape');continue}
    if(/NaN|undefined|Infinity/.test(q.q+q.e))fail(where,q,'NaN/undefined in text');
    const a=q.a;
    if(a.t==='num'){if(!isNum(a.v)||!decOK(a.v))fail(where,q,'bad num')}
    else if(a.t==='multi'){if(!a.parts.every(p=>isNum(p.v)&&Number.isInteger(p.v)))fail(where,q,'bad multi')}
    else if(a.t==='frac'){if(!(Number.isInteger(a.n)&&Number.isInteger(a.d)&&a.n>0&&a.d>0))fail(where,q,'bad frac');
      if(!a.mix&&a.reduce&&a.n%a.d===0)fail(where,q,'integer result without whole box');}
    else if(a.t==='mc'){if(!(a.v>=0&&a.v<a.opts.length)||new Set(a.opts).size!==a.opts.length||a.opts.length<(a.cmp?2:4))fail(where,q,'bad mc '+a.opts.length)}
    else fail(where,q,'unknown type');
    if(q.q.length>600)fail(where,q,'too long');
  }
})));
// 選擇題轉換：每題型轉 400 次
const {toMC,frv,fr,dec}=ctx.window.MQ_GEN.util;let conv=0,never=[];
const vOf=h=>{const m=String(h).replace(/<[^>]+>/g,' ');return m};
W.forEach(w=>w.maps.forEach((m,mi)=>m.gens.forEach((g,gi)=>{let c=0;
  for(let i=0;i<400;i++){const q=g();if(q.a.t==='mc')continue;
    {const tf=ctx.window.MQ_GEN.util.toTF(q);if(tf!==q){const a2=tf.a;if(a2.t!=='mc'||a2.opts.length!==2||!(a2.v===0||a2.v===1)||!/<b>/.test(tf.q.split('claim')[1]||''))fail('TF '+g.name,tf,'bad tf')}}
    const t=toMC(q);if(t===q)continue;c++;conv++;
    const a=t.a,where=`MC G${w.g} 地圖${mi+1} ${g.name}`;
    if(a.t!=='mc'||a.opts.length!==4||new Set(a.opts).size!==4||!(a.v>=0&&a.v<4))fail(where,t,'bad mc conversion');
    if(a.opts.some(o=>/NaN|undefined|Infinity/.test(o)))fail(where,t,'NaN in option');
    if(q.a.t==='num'){const vals=a.opts.map(o=>parseFloat(o));if(vals.filter(x=>Math.abs(x-q.a.v)<1e-9).length!==1||Math.abs(vals[a.v]-q.a.v)>1e-9)fail(where,t,'num option values')}
    if(q.a.t==='frac'){const val=o=>{const m=o.match(/(?:<span class="mx">(\d+))?<span class="fr"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/);if(m)return ((+m[1]||0)*m[3]+(+m[2]))/m[3];return parseFloat(o)};
      const tv=q.a.n/q.a.d,vals=a.opts.map(val);if(vals.some(isNaN)||vals.filter(x=>Math.abs(x-tv)<1e-9).length!==1||Math.abs(vals[a.v]-tv)>1e-9)fail(where,t,'frac option values '+a.opts.join(' | '))}
    if(q.a.t==='multi'){const ok=q.a.parts.map(p=>p.v).join(',');const got=a.opts.map(o=>(o.match(/\d+/g)||[]).join(','));if(got.filter(x=>x===ok).length!==1||got[a.v]!==ok)fail(where,t,'multi options '+a.opts.join(' | '))}
  }
  if(!c&&g().a.t!=='mc')never.push(`G${w.g}-${mi+1}-${g.name}`);
})));
console.log(`選擇題轉換 ${conv} 題${never.length?`；無法轉換的題型：${[...new Set(never)].join('、')}`:''}`);
// 判斷函式測試（複製 app.js 的 check）
const src=fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');
try{new Function(src)}catch(e){bad++;console.log('app.js 語法錯誤：',e.message)}
const body=src.slice(src.indexOf('const num='),src.indexOf('function submit'));
const chk=new Function('gcd',body+';return check;')(gcd);
const T=(a,vals,exp,c)=>{const r=chk(a,vals,c);if(r!==exp){bad++;console.log('check ✘',JSON.stringify(a),vals,'expected',exp)}};
const F=(n,d,o)=>Object.assign({t:'frac',n,d,mix:false,reduce:false,needMix:false},o||{});
T({t:'num',v:3.5},['3.5'],true);T({t:'num',v:3.5},['3.50'],true);T({t:'num',v:3.5},['35'],false);T({t:'num',v:0.5},['.5'],true);
T(F(3,4),['','3','4'],true);T(F(3,4),['','6','8'],true);T(F(3,4,{reduce:true}),['','6','8'],false);
T(F(7,4,{mix:true,needMix:true}),['1','3','4'],true);T(F(7,4,{mix:true,needMix:true}),['','7','4'],false);
T(F(7,4,{mix:true,reduce:true}),['','7','4'],true);T(F(7,4,{mix:true,reduce:true}),['1','3','4'],true);T(F(7,4,{mix:true,reduce:true}),['1','6','8'],false);
T(F(8,4,{mix:true,reduce:true}),['2','',''],true);T(F(8,4,{mix:true,reduce:true}),['','',''],false);T(F(3,4),['','3','0'],false);
T({t:'multi',parts:[{v:3},{v:20}]},['3','20'],true);T({t:'multi',parts:[{v:3},{v:20}]},['3','2'],false);
T({t:'mc',opts:['a','b'],v:1},[],true,1);
console.log(`檢查 ${count} 題，問題 ${bad} 個`);process.exit(bad?1:0);
