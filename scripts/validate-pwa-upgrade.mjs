// Local-only integration check using the previous and candidate production builds.
import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {chromium,webkit,devices,expect} from '@playwright/test'
const [oldPath,newPath,oldVersion='1.27.1',newVersion='1.27.2']=process.argv.slice(2)
if(!oldPath||!newPath)throw Error('Usage: node scripts/validate-pwa-upgrade.mjs OLD_DIST NEW_DIST [OLD_VERSION NEW_VERSION]')
const oldDir=resolve(oldPath),newDir=resolve(newPath)
let root=oldDir,simulatedNext=false,workerRequests=0
const mobile=process.env.ANDCODE_PWA_WEBKIT==='1'
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'}
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  let file=resolve(root,'.'+decodeURIComponent(url.pathname))
  if(!file.startsWith(root+'/')&&file!==root){res.writeHead(403).end();return}
  if(url.pathname==='/sw.js')workerRequests++
  if(url.pathname.startsWith('/__/')){res.writeHead(404).end();return}
  try{if(!(await stat(file)).isFile())file=resolve(root,'index.html')}catch{if(!req.headers.accept?.includes('text/html')){res.writeHead(404).end();return}file=resolve(root,'index.html')}
  if(file===root)file=resolve(root,'index.html')
  let body=await readFile(file)
  if(simulatedNext&&file.endsWith('/index.html'))body=Buffer.from(body.toString().replace('</head>','<meta name="upgrade-fixture" content="confirmed"></head>'))
  if(simulatedNext&&file.endsWith('/sw.js'))body=Buffer.from(body.toString().replace(/(url:"index.html",revision:")[^"]+/, '$1upgrade-fixture-v1272')+'\n// simulated next release\n')
  res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-cache'}).end(body)
 }catch{res.writeHead(500).end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=mobile?await webkit.launch({headless:true,args:[],executablePath:webkit.executablePath()}):await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']})
 const context=await browser.newContext(mobile?{...devices['iPhone 13']}:{viewport:{width:1440,height:900}})
 // A controlled wall-clock offset only exercises the foreground update cooldown.
 // Real service worker registration, network requests and activation are used.
 await context.addInitScript(()=>{const real=Date.now.bind(Date);window.__qaUpdateOffset=0;Date.now=()=>real()+window.__qaUpdateOffset})
 let page=await context.newPage()
 await page.goto(url+'/learn/lesson/A01.01')
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:20000}).toBe(true)
 await expect(page.getByText('AndCode v'+oldVersion,{exact:true})).toBeAttached()
 await page.getByRole('button',{name:oldVersion==='1.27.0'||oldVersion==='1.26.0'||oldVersion==='1.22.0'?'Start pilot lesson':'Start lesson'}).click()
 await page.getByRole('button',{name:'Next section'}).click()
 await expect(page.getByRole('region',{name:/Lesson section 2 of/})).toBeVisible()
 // Persist a real v1.26 journal entry before swapping application assets.
 const hasJournal=['1.26.0','1.27.0','1.27.1'].includes(oldVersion)
 if(hasJournal){
  await page.getByText('Lesson feedback',{exact:true}).click()
  const note=page.locator('details.evaluation-feedback[open]')
  await note.getByLabel('What did you notice?').fill('Saved before release upgrade.')
  await note.getByRole('button',{name:'Save feedback'}).click()
  await expect(note.getByText('Feedback saved on this device.')).toBeVisible()
 }
 // Replace only the production files; no database or service worker registration reset.
 root=newDir
 await page.evaluate(async()=>{const registration=await navigator.serviceWorker.getRegistration();await registration.update()})
 const apply=page.getByRole('button',{name:'Apply update'})
 await expect(apply).toBeVisible({timeout:25000})
 await expect(apply).toBeDisabled()
 await page.getByRole('button',{name:'Pause and exit'}).click()
 await expect(apply).toBeEnabled()
 await apply.click()
 // Older releases may not reload automatically. Close the old tab to let
 // the waiting worker activate, without clearing site data.
 try{await expect(page.getByText('AndCode v'+newVersion,{exact:true})).toBeAttached({timeout:25000})}
 catch(e){if(oldVersion!=='1.22.0')throw e;await page.close();page=await context.newPage();await page.goto(url+'/');await expect(page.getByText('AndCode v'+newVersion,{exact:true})).toBeAttached({timeout:25000});console.log('Prior release required close/reopen fallback.')}
 // Independently exercise the candidate's update itself with a changed index revision.
 await page.goto(url+'/learn/lesson/A01.01')
 await page.getByRole('button',{name:'Resume lesson'}).click()
 await expect(page.getByRole('region',{name:/Lesson section 2 of/})).toBeVisible()
 // Do not call registration.update() here. Simulate returning to an
 // already-open app after a deployment and wait for automatic discovery.
 simulatedNext=true
 const requestCount=workerRequests
 await page.evaluate(()=>{window.__qaUpdateOffset+=61000;Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))})
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))})
 await expect.poll(()=>workerRequests,{timeout:20000}).toBeGreaterThan(requestCount)
 const next=page.getByRole('button',{name:'Apply update'})
 await expect(next).toBeVisible({timeout:25000})
 await expect(next).toBeDisabled()
 await page.getByRole('button',{name:'Pause and exit'}).click()
 await expect(next).toBeEnabled()
 // An update may remain waiting while a timed rehearsal is started.
 // Neither the foreground discovery nor the update button may interrupt it.
 await page.getByRole('navigation',{name:mobile?'Mobile navigation':'Main navigation'}).getByRole('link',{name:'Exams',exact:true}).click()
 await page.getByRole('button',{name:'Prepare timed test'}).click()
 await page.getByRole('button',{name:'Start timed test'}).click()
 await expect(page.getByRole('timer')).toBeVisible()
 await page.getByRole('radio').first().click()
 await expect(page.getByRole('radio').first()).toBeChecked()
 await expect(next).toBeDisabled()
 await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('pageshow'))})
 await expect(page.getByRole('radio').first()).toBeChecked()
 await expect(next).toBeDisabled()
 await page.getByRole('button',{name:'Submit test',exact:true}).click()
 await page.getByRole('button',{name:'Confirm submission'}).click()
 await expect(page.getByRole('heading',{name:'Timed test results'})).toBeVisible()
 await expect(next).toBeEnabled()
 await next.click()
 await expect(page.locator('meta[name="upgrade-fixture"]')).toHaveAttribute('content','confirmed',{timeout:25000})
 await page.context().setOffline(true)
 await page.goto(url+'/progress')
 await expect(page.getByRole('heading',{name:'Performance analytics'})).toBeVisible()
 if(hasJournal){
  await page.goto(url+'/evaluation')
  await expect(page.getByText('Saved before release upgrade.')).toBeVisible()
  await expect(page.getByRole('button',{name:'Export feedback backup'})).toBeEnabled()
 }
 await page.goto(url+'/')
 await expect(page.getByRole('heading',{name:'Continue studying'})).toBeVisible()
 await page.getByRole('link',{name:/Resume/}).click()
 await page.getByRole('button',{name:'Resume lesson'}).click()
 await expect(page.getByRole('region',{name:/Lesson section 2 of/})).toBeVisible()
 console.log('PASS: '+(mobile?'mobile WebKit':'desktop Chromium')+' v'+oldVersion+' to v'+newVersion+' upgrade and simulated next update; activation confirmed, foreground discovery without direct update call, update gated during active study and timed exam, offline routes and saved section 2 restored.'+(hasJournal?' Previous journal entry retained offline.':''))
}finally{await browser?.close();await new Promise(ok=>server.close(ok))}
