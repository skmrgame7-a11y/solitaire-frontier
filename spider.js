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
function play(b,m,beforeSettle){
 if(!m){
  if(!b.deck.length||b.cols.some(a=>!a.length)&&b.cols.flat().length>=10)return false
  b.cols.forEach(a=>a.push(b.deck.pop()))
 }else{
  const [i,j,k]=m,a=b.cols[i],d=b.cols[k]
  if(!can(a,j,d))return false
  d.push(...a.splice(j))
 }
 beforeSettle?.(b);settle(b);return true
}
// Search only fully exposed endgames. A failed search leaves the board untouched.
function finishPath(board){
 if(board.deck.length||board.cols.some(a=>a.some(c=>c<0)))return null
 const seen=new Set(),deadline=Date.now()+60
 function visit(q,depth){
  if(q.sets.length===8)return []
  if(depth>85||seen.size>=1500||Date.now()>deadline)return null
  const key=q.cols.map(a=>a.join(',')).sort().join('|')
  if(seen.has(key))return null
  seen.add(key)
  const options=[]
  q.cols.forEach((a,i)=>{
   for(let j=a.length-1;j>=0&&run(a,j);j--){
    let empty=false
    q.cols.forEach((d,k)=>{
     if(!d.length){if(!j||empty)return;empty=true}
     if(!can(a,j,d))return
     const link=d.at(-1)===a[j]+1
     const split=j>0&&run(a,j-1)
     options.push({m:[i,j,k],weight:(link?20:0)+(j===0?3:0)-(split?30:0)+(d.length?0:1)})
    })
   }
  })
  for(const {m} of options.sort((a,b)=>b.weight-a.weight)){
   if(Date.now()>deadline||seen.size>=1500)break
   const b={cols:q.cols.map(a=>a.slice()),sets:q.sets.slice(),deck:[]}
   if(!play(b,m))continue
   const tail=visit(b,depth+1)
   if(tail)return [m,...tail]
  }
  return null
 }
 return visit(board,0)
}
if(typeof document==='undefined'&&typeof module==='undefined'){self.engine={deal,run,play,settle};return}
if(typeof module!=='undefined'){module.exports={finishPath,deal,run,play,settle};return}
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
  try{q=JSON.parse(DiveSlots.getItem(key))}catch{}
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
 try{DiveSlots.setItem(key,JSON.stringify(q))}catch{}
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
  $('sets').innerHTML=Array.from({length:8},(_,i)=>{
   const u=b.sets[i],dark=colors.indexOf(skin[0])>=6
   const ink=u%2?(dark?'#ffb0ae':'#971328'):(dark?'white':'#121b25')
   return u===undefined?'<div class="kc empty"></div>':`<div class="kc bundle" style="color:${ink}"><b>K</b>${marks[u]}</div>`
  }).join('')
  $('sets').setAttribute('aria-label','完成 '+b.sets.length+' / 8')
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
   globalThis.frontierFX?.play(2);sel=[i,j];target=-1;draw('移動先をタップ')
  })
 }
 let busy=false,declined=!!saved?.declined
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const rect=e=>e?.getBoundingClientRect()
 const cols=()=>Array.from(root.querySelectorAll('.col'))
 const cards=e=>Array.from(e.querySelectorAll('.kc:not(.empty)'))
 function animate(el,frames,duration,delay=0){
  if(reduced||!el?.animate)return Promise.resolve()
  if(!el.style.zIndex)el.style.zIndex='20'
  return el.animate(frames,{duration,delay,fill:'both',easing:'ease-in-out'}).finished.catch(()=>{})
 }
 function travel(el,from,to,delay=0,ms=155){
  if(!from||!to)return
  return animate(el,[{transform:'translate(0,0)'},{transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px)'}],ms,delay)
 }
 function lock(flag){
  busy=flag
  root.closest('main').inert=flag
 }
 function finish(){
  if(done||!root.isConnected)return
  done=true
  $('opts').hidden=true
  win()
 }
 function persist(){save({n,initial,board:b,history,declined})}
 function update(){
  sel=null;target=-1;idx=0
  draw()
  if(b.sets.length===8)return finish()
  persist()
 }
 async function step(m){
  const old=copy(b),next=copy(b)
  let mid
  if(!play(next,m,q=>mid=copy(q))){
   draw(m?'移動できません。選択中の札をタップで解除':'空列を埋めてから配ってください')
   return false
  }
  const origin=m?rect(cards(cols()[m[0]])[m[1]]):rect($('stock'))
  globalThis.frontierFX?.play(m?3:5);old.move=m;history.push(old)
  sel=null;target=-1;idx=0
  if(next.sets.length<8)save({n,initial,board:next,history,declined})
  b=mid;draw()
  const piles=cols().map(cards),jobs=[]
  for(let i=0;i<10;i++){
   if(m&&m[2]!==i)continue
   const moved=piles[i].slice(old.cols[i].length)
   if(!moved.length)continue
   const dest=rect(moved[0])
   for(const el of moved)jobs.push(animate(el,[{transform:'translate('+(origin.left-dest.left)+'px,'+(origin.top-dest.top)+'px)',opacity:m?1:0},{transform:'none',opacity:1}],160,m?0:i*35))
  }
  await Promise.all(jobs)
  for(const a of piles)for(const el of a)el.getAnimations?.().forEach(x=>x.cancel())
  let slot=old.sets.length
  for(let i=0;i<10;i++){
   let length=mid.cols[i].length
   while(length-next.cols[i].length>=13){globalThis.frontierFX?.play(6);
    const stack=piles[i].slice(length-13,length),end=rect($('sets').children[slot++])
    await Promise.all(stack.map((el,j)=>{
     const r=rect(el)
     const order=12-j
     const dx=end.left-r.left,dy=end.top-r.top
     el.style.zIndex=String(25+j)
     const flight=animate(el,[
      {transform:'translate(0,0)',filter:'brightness(1)',zIndex:25+j},
      {transform:'translate(0,0)',offset:.01,zIndex:60+order},
      {transform:'translate('+dx*.32+'px,'+(dy*.32-14)+'px)',filter:'brightness(1.35)',offset:.32,zIndex:60+order},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+(end.width/r.width)+')',filter:'brightness(1)',zIndex:60+order}
     ],310,order*40)
     return flight
    }))
    length-=13
   }
  }
  b=next;draw()
  if(b.sets.length===8)finish()
  if(!done)await Promise.all(cols().map((el,i)=>{
   const j=b.cols[i].length-1
   if(mid.cols[i][j]<0&&b.cols[i][j]>=0)return animate(cards(el)[j],[{transform:'rotateY(90deg)'},{transform:'none'}],175)
  }))
  if(!done)draw()
  return true
 }
 async function offer(){
  if(done||declined)return
  const path=finishPath(b)
  if(!path?.length)return
  if(!confirm('残りのカードを自動で回収しますか？')){
   declined=true;persist();return
  }
  for(const m of path){
   if(done||!await step(m))break
  }
 }
 async function move(m){
  if(busy||done)return
  lock(true)
  try{if(await step(m))await offer()}finally{if(!done)lock(false)}
 }
 async function undo(){
  if(!history.length||busy||done)return
  lock(true)
  try{
   const prev=history.at(-1),m=prev.move,piles=cols().map(cards)
   const from=m?rect(piles[m[2]][prev.cols[m[2]].length]):null
   if(m===null)await Promise.all(piles.map(a=>travel(a.at(-1),rect(a.at(-1)),rect($('stock')),0,105)))
   b=history.pop();delete b.move;update()
   if(m){
    const group=cards(cols()[m[0]]).slice(m[1])
    const start=from||rect($('sets').children[b.sets.length]),end=rect(group[0])
    await Promise.all(group.map(el=>animate(el,[{transform:'translate('+(start.left-end.left)+'px,'+(start.top-end.top)+'px)'},{transform:'none'}],120)))
   }
  }finally{draw();lock(false)}
 }
 $('gear').onclick=()=>$('opts').hidden=!$('opts').hidden
 $('force').onclick=()=>{if(!busy&&confirm('強制クリアしますか？')){
   const left=Array(count).fill(8/count)
   b.sets.forEach(i=>left[i]--)
   left.forEach((num,i)=>b.sets.push(...Array(num).fill(i)))
   b.cols=b.cols.map(()=>[]);b.deck=[];update()
  }}
 $('stock').onclick=()=>move(null)
 $('undo').onclick=undo
 $('restart').onclick=()=>{if(confirm('同じ配置でやり直しますか？')){history=[];b=copy(initial);update()}}
 $('fresh').onclick=()=>{if(confirm('新しく配り直しますか？')){declined=false;initial=nextDeal(count);history=[];b=copy(initial);update()}}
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
 if(saved&&!done){
  lock(true);offer().finally(()=>{if(!done)lock(false)})
 }
}
})()
