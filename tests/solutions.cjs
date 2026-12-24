const {board,apply,won,valid,home}=require('../freecell'),assert=require('assert')
for(let n=1;n<=3;n++){
 const b=board([],n)
 for(let i=0;i<8;i++)b[i]=[20]
 b[0]=[6,18,4,16,2,14,0]
 assert.equal(valid(b,[0,0,1]),n===1)
 b[1]=[6]
 assert.equal(valid(b,[0,1,1]),n<=2)
 const last=n===3?11:b.length-1
 assert(apply(b,[0,6,last]))
 assert.deepEqual(home(b),[last,0,12])
 assert(apply(b,home(b)))
}
let total=0,atomic=0
const fs=require('fs')
const [free,spider]=JSON.parse(require('zlib').inflateSync(Buffer.from(fs.readFileSync('tests/answers.b64','utf8'),'base64')))
const decks=JSON.parse(fs.readFileSync('freecell.js','utf8').split('const decks=')[1].split('\n')[0])
for(const [g,paths] of free.entries()){
assert.equal(paths.length,64)
const group=paths.map((p,i)=>({p,d:decks[g][i]}))
for(const {d,p} of group){
 assert.deepEqual([...d].sort((x,y)=>x-y),Array.from({length:52},(_,i)=>i))
 const b=board(d,g+1),q=board(d,g+1)
 function one(i,k){
  let c=q[i].pop(),a=q[k],x=a.at(-1);assert(c>=0&&i<12)
  if(k>=12)assert.equal(c,(k-12)*13+a.length)
  else if(k>=8)assert(!a.length)
  else if(a.length)assert(x%13===c%13+1&&(Math.floor(c/13)+Math.floor(x/13))%2===1)
  a.push(c);atomic++
 }
 function move(i,k,len,cells,cols){
  if(len===1)return one(i,k)
  if(cols.length){
   const mid=cols.at(-1),rest=cols.slice(0,-1),n=(cells.length+1)*2**rest.length
   if(n>=len)return move(i,k,len,cells,rest)
   move(i,mid,len-n,cells,rest);move(i,k,n,cells,rest);move(mid,k,len-n,cells,rest);return
  }
  assert(len<=cells.length+1)
  const used=cells.slice(0,len-1)
  used.forEach(t=>one(i,t));one(i,k);used.reverse().forEach(t=>one(t,k))
 }
 for(const m of p){
  const [i,j,k]=m,empty=q.map((a,t)=>!a.length&&t!==k?t:-1).filter(t=>t>=0)
  move(i,k,q[i].length-j,empty.filter(t=>t>=8&&t<12),empty.filter(t=>t<8))
  assert(apply(b,m));assert.deepStrictEqual(b,q);total++
 }
 assert(won(b))
}}
console.log({total,atomic})
const e=require('../spider.js'),bank=JSON.parse(fs.readFileSync('deals.js','utf8').split('=')[1].split(';')[0])
for(const n of [1,2,4]){
 let steps=0
 spider[Math.log2(n)].forEach((path,index)=>{
 const initial=bank[n][index],b=JSON.parse(JSON.stringify(initial))
 const check=()=>{
 const cards=b.cols.flat().map(c=>c<0?~c:c).concat(b.deck)
 for(const suit of b.sets)for(let i=0;i<13;i++)cards.push(suit*13+i)
 assert.equal(cards.length,104)
 const hist=Array(13*n).fill(0);for(const c of cards)hist[c]++
 assert(hist.every(x=>x===8/n))
 }
 check()
 for(const m of path){
 if(m){let [i,j,k]=m,a=b.cols[i],d=b.cols[k];assert(i!==k&&a[j]>=0)
 assert(!d.length||d.at(-1)%13===a[j]%13+1)
 for(let t=j+1;t<a.length;t++)assert(a[t]===a[t-1]-1&&Math.floor(a[t]/13)===Math.floor(a[j]/13))
 }else assert(b.deck.length>=10&&(b.cols.every(a=>a.length)||b.cols.flat().length<10))
 assert(e.play(b,m));steps++;check()
 }
 assert(b.sets.length===8&&!b.deck.length&&!b.cols.flat().length)
 return initial
 })
 assert.equal(new Set(bank[n].map(x=>JSON.stringify(x))).size,64);console.log(n,steps)
}


const k=require('../klondike.js')
for(const n of [1,2,3]){
 for(let i=0;i<10;i++){
  const g=k.generate(n);assert(g)
  const b=k.copy(g.q)
  for(const m of g.p){
   if(m.a.k!=='s')assert(k.legal(b,m.a,m.b))
   k.apply(b,m,n)
   assert.deepStrictEqual([...b.stock,...b.w,...b.f.flat(),...b.t.flat().map(x=>x.c)].sort((a,b)=>a-b),Array.from({length:52},(_,i)=>i))
  }
  assert(k.won(b))
 }
 console.log('Klondike draw',n,'10 wins')
}
