const vm=require('vm'),fs=require('fs'),assert=require('assert')
let nodes={},storage={},get=id=>nodes[id]??={getBoundingClientRect(){return {}},setAttribute(){},querySelector:get,querySelectorAll:()=>[],isConnected:true,style:{setProperty(){}},close(){},showModal(){},classList:{remove(){},toggle(){}}}
let slots=Array.from({length:8},()=>get(Math.random()))
get('#sets').children=slots;get('#klondike').closest=()=>get('#app')
let card=()=>({style:{},getBoundingClientRect:()=>({top:0,left:0}),animate:()=>({finished:Promise.resolve()})})
get('#stock').getBoundingClientRect=card().getBoundingClientRect
slots.forEach(e=>Object.assign(e,card()))
let piles=Array.from({length:10},()=>({querySelectorAll:()=>Array.from({length:60},card)}))
get('#klondike').querySelectorAll=()=>piles
get('#app').querySelectorAll=()=>slots
let asks=0,yes=true,over
let env={crypto,setTimeout,clearTimeout,confirm:t=>{if(t.includes('自動'))asks++;return yes},document:{getElementById:()=>null,body:get('body'),querySelector:get,createElement:()=>over={setAttribute(){},remove(){},firstChild:card(),...card()}},navigator:{},matchMedia:()=>({matches:true}),localStorage:{setItem:(k,v)=>storage[k]=v,getItem:k=>storage[k]??null,removeItem:k=>delete storage[k]}}
get('body').append=()=>{}
env.window=env
let run=s=>vm.runInNewContext(s,env)
env.mountKlondike=()=>{}
for(const f of ['deals','spider','freecell'])run(fs.readFileSync('./'+f+'.js','utf8'))
const scripts=fs.readFileSync('index.html','utf8').split('<script>').slice(1).map(v=>v.split('</script>')[0])
scripts.forEach(run)
const key='frontier.prototype.v1'
const k=require('../klondike').generate(1).q
env.k=k

const tick=()=>new Promise(r=>setImmediate(r))
;(async()=>{
run('s.resume={n:1,s:k,initial:k,h:[]};game=1')
for(let i=0;i<3;i++){
 run('go("difficulty");startGame('+i+')')
 await get('#stock').onclick();assert.equal(run('s.spiderResume.board.deck.length'),40)
 run('go("difficulty");resumeGame(1)');await tick();await get('#undo').onclick();assert.equal(run('s.spiderResume.board.deck.length'),50)
 run('go("title");startTitle()');get('#resumeYes').onclick();await tick();get('#force').onclick();over.onclick();over.onclick()
 assert(run('s.resume&&!s.spiderResume'))
}
assert(run('s.xp===140&&s.coins===210'))
const q={cols:[[12,11,10,9,8,7],[6,5,4,3,2,1,0],[],[],[],[],[],[],[],[]],deck:[],sets:Array(7).fill(0)}
env.q=q
yes=false;run('s.spiderResume={n:1,initial:q,board:q,history:[]};resumeGame(1)');await tick()
run('go("difficulty");resumeGame(1)');await tick();assert.equal(asks,1)
yes=true;run('s.spiderResume.declined=false;resumeGame(1)');await tick();assert.equal(asks,2);over.onclick()
assert(run('s.xp===160&&s.coins===240&&!s.spiderResume'))
yes=true;get('#klondike').querySelectorAll=()=>[];run('game=2');for(let l=0;l<3;l++){run('go("difficulty");startGame('+l+')');assert(run('s.freeResume.board.flat().length===52'));get('#hint').onclick();run('resumeGame(2)');await tick();
const q=run('s.freeResume.board'),i=q.findIndex(a=>a.length&&a.at(-1)%13!==0)
const tap=(i,j)=>get('#field').onclick({target:{closest:x=>({dataset:{p:i,j}})}})
tap(i,q[i].length-1);await tap(8,undefined);assert(run('s.freeResume.board[8].length===1'));run('go("title");startTitle()');get('#resumeYes').onclick();await tick();assert(run('game===2'));get('#undo').onclick();assert(run('s.freeResume.board[8].length===0'));get('#force').onclick();over.onclick();assert(run('!s.freeResume&&s.resume'))};assert(run('s.xp===300&&s.coins===450'))
assert(run('storageOK'))
const raw=storage[key]
assert.equal(JSON.parse(raw).revision>10,true)
run("buy('0-1')");get('#yes').onclick();get('#yes').onclick()
assert(run('s.coins===375'))
run("equip('0-1')")
assert.equal(JSON.parse(JSON.parse(storage[key]).payload).equipped['表面'],'0-1')
const old=storage[key]
storage[key]=raw
assert.throws(()=>run('DiveSlots.setItem(KEY,JSON.stringify(s))'),/CONFLICT/)
assert.equal(storage[key],raw)
storage[key]='{"bad":true}'
assert.throws(()=>run('DiveSlots.getItem(KEY)'),/INVALID_DATA/)
storage[key]=JSON.parse(old).payload
run('DiveSlots.getItem(KEY);DiveSlots.setItem(KEY,JSON.stringify(s))')
assert.equal(JSON.parse(storage[key]).revision,1)
console.log('resume, undo, reward, purchase, migration and conflict checks passed')
})()
