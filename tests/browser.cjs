const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const context=await browser.newContext({viewport:{width:375,height:812},reducedMotion:'reduce'})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('dialog',d=>d.accept())
  page.setDefaultTimeout(20000)
  const click=s=>page.locator(s).first().click(),text=s=>page.getByText(s,{exact:true}).first().click()
  const url='http://127.0.0.1:8061/'
  await page.addInitScript(()=>{
   window.played=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...a){
    start.apply(this,a);played.push(this.buffer.duration)
   }
  })
  await page.goto(url)
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await text('TAP TO START')
  await text('設定')
  await page.getByText('オフライン準備完了',{exact:true}).waitFor()
  await context.setOffline(true)
  await page.reload()
  await text('TAP TO START')
  await text('設定')
  await page.locator('#fxVol').fill('31')
  await page.waitForFunction(()=>played.length>0)
  await click('#fxOn')
  await page.reload();await text('TAP TO START');await text('設定')
  assert.equal(await page.locator('#fxVol').inputValue(),'31')
  assert.equal(await page.locator('#fxOn').isChecked(),false)
  assert.equal(await page.evaluate(()=>played.length),0)
  await click('#fxOn')
  await page.waitForFunction(()=>played.length>0)
  await page.evaluate(async()=>{
   for(let i=1;i<=9;i++){
    await new Promise(r=>setTimeout(r,240))
    const before=played.length
    frontierFX.play(i)
    if(played.length!==before+1)throw Error('Missing sound '+i)
   }
  })
  await page.reload();await text('TAP TO START')
  for(let g=0;g<3;g++){
   await page.locator('.tile').nth(g).click()
   await page.locator('.tile').nth(g).click()
   if(g===0)await click('#kt .kc')
   if(g===1)await click('#stock')
   if(g===2){
    await click('#field .fcPile:first-child .kc:last-child')
    await click('#cells .fcPile:first-child .kc')
   }
   await page.waitForFunction(()=>!document.querySelector('main').inert)
   await page.waitForFunction(()=>{const a=s[slot(game)];return (a.h||a.history).length===1})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   await page.reload()
   await text('TAP TO START');await click('#resumeYes')
   await click(g?'#undo':'#ku')
   await page.waitForFunction(()=>{const a=s[slot(game)];return !(a.h||a.history).length})
   await click(g?'#gear':'#kg');await click('#force')
   await page.locator('#homeResult').waitFor();await click('#homeResult')
  }
  assert.deepEqual(await page.evaluate(()=>[s.coins,s.xp,s.wins,storageOK]),[210,140,[1,1,1],true])
  await page.reload();await text('TAP TO START')
  assert.deepEqual(await page.evaluate(()=>[s.coins,s.xp]),[210,140])
  for(let i=0;i<3;i++){
   await page.locator('.tile').nth(2).click()
   await page.locator('.tile').nth(i).click()
   assert.equal(await page.locator('#homes .fcPile').count(),4)
   assert.equal(await page.locator('#cells .fcPile').count(),6-i)
   assert(await page.evaluate(()=>homes.getBoundingClientRect().bottom<=cells.getBoundingClientRect().top&&document.documentElement.scrollWidth<=innerWidth+1))
   const move=async target=>{
    await click('#field .fcPile:first-child .kc:last-child')
    await click('#cells .fcPile:'+target+'-child .kc')
   }
   const resume=async()=>{await page.reload();await text('TAP TO START');await click('#resumeYes')}
   if(i<2){
    await move('first')
    await page.evaluate(()=>{
     const q=s.freeResume
     for(const b of [q.board,q.initial,...q.history])b.length=16
     save()
    })
    await resume()
    await click('#undo')
    assert.equal(await page.locator('#cells .empty').count(),6-i)
   }
   await move('last')
   await resume()
   assert.equal(await page.locator('#cells .fcPile:last-child svg').count(),1)
   await click('#undo')
   assert.equal(await page.locator('#cells .empty').count(),6-i)
   await click('#gear');await click('#force');await click('#homeResult')
  }
  assert.deepEqual(errors,[])
  console.log('Chromium 375x812, offline reload, all three moves/resumes/undo/rewards OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
