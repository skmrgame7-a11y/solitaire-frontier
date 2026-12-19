(()=>{
const marks='♠♥♣♦', suit=c=>Math.floor(c/13),rank=c=>c%13
function deal(n){
 const deck=Array.from({length:104},(_,i)=>i%(13*n))
 for(let i=103;i;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return {cols:Array.from({length:10},(_,i)=>deck.splice(0,i<4?6:5).map((c,j,a)=>j===a.length-1?c:~c)),deck,sets:[]}
}
function run(a,j){
 if(!(a[j]>=0))return false
 for(let k=j+1;k<a.length;k++)if(a[k-1]!==a[k]+1||suit(a[k])!==suit(a[j]))return false
 return true
}
function settle(b){
 for(const a of b.cols)while(a.length){
  if(a.at(-1)<0)a[a.length-1]=~a.at(-1)
  if(a.length<13||!run(a,a.length-13))break
  b.sets.push(suit(a.at(-1)));a.splice(-13)
 }
}
function can(a,j,d){return d!==a&&(!d.length||rank(d.at(-1))===rank(a[j])+1)&&run(a,j)}
function play(b,m){
 if(!m){
  if(!b.deck.length||b.cols.some(a=>!a.length)&&b.cols.flat().length>=10)return false
  b.cols.forEach(a=>a.push(b.deck.pop()))
 }else{
  const [i,j,k]=m,a=b.cols[i],d=b.cols[k]
  if(!can(a,j,d))return false
  d.push(...a.splice(j))
 }
 settle(b);return true
}
if(typeof document==='undefined'&&typeof module==='undefined'){self.engine={deal,run,play,settle};return}
if(typeof module!=='undefined'){module.exports={deal,run,play,settle};return}
const queues={},prepared={}
let worker
function prepare(n){
 if(prepared[n]||typeof Worker==='undefined')return
 worker?.terminate()
 try{
  const w=worker=new Worker('./generator.js')
  w.onmessage=({data:g})=>{
   if(!g||worker!==w)return
   const b=JSON.parse(JSON.stringify(g.initial))
   if(g.path.every(m=>play(b,m))&&b.sets.length===8)prepared[n]=g.initial
  }
  w.postMessage(n)
 }catch{}
}
function nextDeal(n){
 const key='frontier.spider.pool.v1.'+n,bank=window.spiderDeals[n]
 let q=queues[n]
 if(!q){
  try{q=JSON.parse(localStorage.getItem(key))}catch{}
  if(!q||!Array.isArray(q.ids)||!q.ids.every(i=>bank[i]))q={ids:[]}
  queues[n]=q
 }
 let result
 if(prepared[n]&&!q.generated){
  result=prepared[n];delete prepared[n];q.generated=true
 }else{
  if(!q.ids.length){
   q.ids=bank.map((_,i)=>i)
   for(let i=q.ids.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[q.ids[i],q.ids[j]]=[q.ids[j],q.ids[i]]}
   if(q.ids.at(-1)===q.last)q.ids.reverse()
  }
  q.generated=false;q.last=q.ids.pop();result=bank[q.last]
 }
 try{localStorage.setItem(key,JSON.stringify(q))}catch{}
 prepare(n)
 return JSON.parse(JSON.stringify(result))
}

window.mountSpider=(root,n,skin,win,saved,save,version)=>{
 const copy=x=>JSON.parse(JSON.stringify(x)),count=2**(n-1)
 let initial=saved?.initial||nextDeal(count),b=saved?.board||copy(initial),history=saved?.history||[],sel=null,target=-1,idx=0,done=false
 if(saved)prepare(count)
 const $=id=>root.querySelector('#'+id)
 root.className='sp'
 root.style.cssText='--slot:var(--play-ink);--face:'+skin[0]+';--back:'+skin[1]
 root.innerHTML=`<div class="kbar"><button id="gear">設定</button><b>${['EASY','NORMAL','HARD'][n-1]}</b><button id="stock"></button></div>
 <div id="opts" hidden><p>数字が1つ大きい札に重ねます。同じマークの連番はまとめて動かせます。KからAまで揃えて8組完成でクリア。</p><button id="force">強制クリア（開発用）</button><p>Ver. ${version}</p></div>
 <div id="sets"></div><div id="columns"></div><div id="note" role="status"></div>
 <div class="kbar"><button id="undo">↶ 戻る</button><button id="hint">ヒント</button><button id="restart">やり直す</button><button id="fresh">新規</button></div>`
 function draw(msg=''){
  $('sets').textContent='完成 '+b.sets.length+' / 8　'+b.sets.map(i=>marks[i]).join(' ')
  $('stock').textContent='配る　'+b.deck.length/10+' 回'
  $('stock').disabled=!b.deck.length;$('undo').disabled=!history.length
  $('note').textContent=msg
  $('columns').innerHTML=b.cols.map((a,i)=>'<div class="col '+(target===i?'dest':'')+'">'+(a.length?a.map((c,j)=>{
   let red=suit(c)%2===1, dark=colors.indexOf(skin[0])>=6
   let ink=red?(dark?'#ffb0ae':'#971328'):(dark?'white':'#121b25')
   return '<div class="kc '+(c<0?'back':'')+(sel&&sel[0]===i&&j>=sel[1]?' chosen':'')+'" data-j="'+j+'">'+(c<0?'':`<svg viewBox="0 0 40 60" fill="${ink}" text-anchor="middle" font-weight="800"><text x="20" y="17" font-size="${rank(c)===9?16:19}">${marks[suit(c)]}${['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][rank(c)]}</text><text x="20" y="49" font-size="26">${marks[suit(c)]}</text></svg>`)+'</div>'
  }).join(''):'<div class="kc empty">+</div>')+'</div>').join('')
  root.querySelectorAll('.col').forEach((el,i)=>el.onclick=e=>{
   let a=b.cols[i],j=Number(e.target.closest('.kc')?.dataset.j)
   if(sel&&sel[0]!==i)return move([...sel,i])
   if(sel&&sel[1]===j){sel=null;target=-1;return draw()}
   if(!run(a,j))return draw('同じマークの連番を選んでください')
   sel=[i,j];target=-1;draw('移動先をタップ')
  })
 }
 function finish(){if(!done&&root.isConnected){done=true;win()}}
 function update(){
  sel=null;target=-1;idx=0
  if(b.sets.length===8)return finish()
  save({n,initial,board:b,history});draw()
 }
 function move(m){
  let old=copy(b)
  if(!play(b,m))return draw(m?'移動できません。選択中の札をタップで解除':'空列を埋めてから配ってください')
  history.push(old);update()
 }
 $('gear').onclick=()=>$('opts').hidden=!$('opts').hidden
 $('force').onclick=()=>{if(confirm('強制クリアしますか？'))finish()}
 $('stock').onclick=()=>move(null)
 $('undo').onclick=()=>{if(history.length){b=history.pop();update()}}
 $('restart').onclick=()=>{if(confirm('同じ配置でやり直しますか？')){history=[];b=copy(initial);update()}}
 $('fresh').onclick=()=>{if(confirm('新しく配り直しますか？')){initial=nextDeal(count);history=[];b=copy(initial);update()}}
 $('hint').onclick=()=>{
  let options=[]
  b.cols.forEach((a,i)=>a.forEach((c,j)=>b.cols.forEach((d,k)=>{
   if((j||d.length)&&can(a,j,d))options.push([i,j,k])
  })))
  let m=options[idx++%options.length]
  sel=m?.slice(0,2);target=m?.[2]
  draw(m?(m[0]+1)+'列目 → '+(m[2]+1)+'列目':b.deck.length?'山札を配れます':'移動候補がありません')
 }
 update()
}
})()
