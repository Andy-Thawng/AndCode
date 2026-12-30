// Compare production preview servers; fresh browser contexts, service workers blocked
// so startup execution/download is separate from PWA background precaching.
import {chromium} from '@playwright/test'
import {performance} from 'node:perf_hooks'
const urls=process.argv.slice(2)
if(!urls.length)throw new Error('Usage: node scripts/benchmark-startup.mjs http://localhost:4190 [http://localhost:4191]')
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']})
const results=Object.fromEntries(urls.map(url=>[url,[]]))
try{
 for(let round=0;round<7;round++){
  for(const url of (round%2?[...urls].reverse():urls)){
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
   try{
    const page=await context.newPage()
    const t=performance.now()
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.getByRole('img',{name:'0 of 20 pilot questions answered today'}).waitFor()
    const readyMs=performance.now()-t
    const resources=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.endsWith('.js')).map(e=>({name:new URL(e.name).pathname,bytes:e.decodedBodySize})))
    const p=performance.now()
    await page.getByRole('link',{name:'View progress',exact:true}).click()
    await page.getByRole('heading',{name:'Performance analytics'}).waitFor()
    const progressMs=performance.now()-p
    const hiddenRows=await page.locator('.study-detail').filter({has:page.getByText('Show individual lesson coverage',{exact:true})}).locator('.coverage-row').count()
    const d=performance.now()
    await page.getByText('Show individual lesson coverage',{exact:true}).click()
    await page.getByText('Show individual lesson coverage',{exact:true}).locator('..').locator('.coverage-row').first().waitFor()
    const detailRows=await page.getByText('Show individual lesson coverage',{exact:true}).locator('..').locator('.coverage-row').count()
    results[url].push({readyMs:Math.round(readyMs),jsRequests:new Set(resources.map(r=>r.name)).size,jsDecodedBytes:resources.reduce((n,r)=>n+r.bytes,0),progressMs:Math.round(progressMs),hiddenRows,detailRows,expandMs:Math.round(performance.now()-d)})
   }finally{await context.close()}
  }
 }
}finally{await browser.close()}
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]
for(const [url,rows] of Object.entries(results)){
 console.log(url,JSON.stringify({median:Object.fromEntries(Object.keys(rows[0]).map(key=>[key,median(rows.map(row=>row[key]))])),samples:rows},null,2))
}
