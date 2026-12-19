importScripts('./spider.js','./search.js')
onmessage=({data:n})=>{
 let tries=0
 function attempt(){
  const g=search(self.engine,n,5,1200)
  if(g||++tries>=12){postMessage(g||null);close()}
  else setTimeout(attempt,150)
 }
 attempt()
}
