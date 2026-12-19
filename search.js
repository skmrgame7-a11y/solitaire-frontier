function search(engine,n,width,limit){
 const {deal,play}=engine, initial=deal(1),seen=new Set()
 let beam=[{b:initial,path:[]}],steps=0
 for(let depth=0;depth<195&&beam.length;depth++){
  let next=[]
  for(const {b,path} of beam){
   if(++steps>limit)return
   const moves=[]
   b.cols.forEach((a,i)=>{
    for(let j=a.length-1;j>=0&&a[j]>=0;j--){
     const x=a[j]
     if(j<a.length-1&&(x!==a[j+1]+1||x%13===0))break
     let empty=false
     b.cols.forEach((d,k)=>{
      if(i===k)return
      if(!d.length){
       if(!j||empty||a[j-1]===x+1&&j!==a.length-1)return
       empty=true
      }else if(d.at(-1)%13!==x%13+1)return
      else if(a[j-1]===x+1)return
      moves.push([i,j,k])
     })
    }
   })
   if(b.deck.length)moves.push(null)
   for(const m of moves){
    const q={cols:b.cols.map(a=>a.slice()),deck:b.deck.slice(),sets:b.sets.slice()}
    if(!play(q,m))continue
    if(q.sets.length===8)return colorDeal(engine,n,initial,[...path,m])
    const key=q.deck.length+'|'+q.cols.map(a=>a.join(',')).join('|')
    if(seen.has(key))continue
    seen.add(key)
    let score=q.sets.length*36+(50-q.deck.length)*.16+Math.random()*4
    for(const a of q.cols){
     if(!a.length)score+=8
     for(let j=0;j<a.length;j++){
      const x=a[j]
      if(x<0)score-=5
      else if(j&&a[j-1]%13===x%13+1)score+=a[j-1]===x+1?2.5:.65
     }
    }
    next.push({b:q,score,path:[...path,m]})
   }
  }
  beam=next.sort((a,b)=>b.score-a.score).slice(0,width)
 }
}
if(typeof module!=='undefined')module.exports=search
function colorDeal(engine,n,initial,path){
 // Track individual cards through a rank-only solution, then assign suits by completed run.
 const card=x=>({x}),cols=initial.cols.map(a=>a.map(card)),deck=initial.deck.map(card)
 const b={cols:cols.map(a=>a.slice()),deck:deck.slice()},groups=[]
 for(const m of path){
  if(m){const [i,j,k]=m;b.cols[k].push(...b.cols[i].splice(j))}
  else b.cols.forEach(a=>a.push(b.deck.pop()))
  for(const a of b.cols)while(a.length){
   const c=a.at(-1);if(c.x<0)c.x=~c.x
   if(a.length<13||!a.slice(-13).every((v,i)=>v.x===12-i))break
   groups.push(a.splice(-13))
  }
 }
 if(groups.length!==8)return
 for(let attempt=0;attempt<8;attempt++){
  const suits=Array.from({length:8},(_,i)=>i%n)
  for(let i=7;i;i--){let j=Math.floor(Math.random()*(i+1));[suits[i],suits[j]]=[suits[j],suits[i]]}
  groups.forEach((a,i)=>a.forEach(c=>c.value=c.x+suits[i]*13))
  const q={cols:cols.map(a=>a.map((c,j)=>j===a.length-1?c.value:~c.value)),deck:deck.map(c=>c.value),sets:[]}
  const test=JSON.parse(JSON.stringify(q))
  if(path.every(m=>engine.play(test,m))&&test.sets.length===8)return {initial:q,path}
 }
}
