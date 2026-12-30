import {test,expect,webkit,devices,type BrowserContext,type Page} from '@playwright/test'
import {deferred} from './fixtures/lifecycle'

test('foreground recovery stays gated until a fresh read after an older in-flight probe',async({browser,baseURL})=>{
 test.skip(process.env.ANDCODE_EMULATORS!=='1','Needs disposable loopback emulators')
 test.setTimeout(120000)
 const kit=process.env.ANDCODE_WEBKIT_PHONE==='1'?await webkit.launch({headless:true,args:[],executablePath:webkit.executablePath()}):undefined
 const pc=await browser.newContext({baseURL,serviceWorkers:'block'})
 const phone=await (kit??browser).newContext({...(kit?devices['iPhone 13']:{}),baseURL,serviceWorkers:'block'})
 const captured=deferred(),releaseOld=deferred(),fresh=deferred(),releaseNew=deferred()
 let trap=0
 async function route(ctx:BrowserContext,receiver:boolean){
  await ctx.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url())
   if(u.pathname==='/__/firebase/init.json')return r.fulfill({json:{projectId:'andcode-39537',apiKey:'demo-api-key',appId:'1:123:web:abc'}})
   if(u.hostname==='localhost'||u.hostname==='127.0.0.1')return r.continue()
   const store=u.hostname==='firestore.googleapis.com'
   if(!store&&!['identitytoolkit.googleapis.com','securetoken.googleapis.com'].includes(u.hostname))return r.abort()
   const url=store?'http://127.0.0.1:8080'+u.pathname.replace('andcode-39537','demo-andcode')+u.search:'http://127.0.0.1:9099/'+u.hostname+u.pathname+u.search
   const response=await r.fetch({url,headers:{...req.headers(),host:store?'127.0.0.1:8080':'127.0.0.1:9099'},postData:req.postData()?.replaceAll('andcode-39537','demo-andcode')??undefined})
   const body=(await response.text()).replaceAll('demo-andcode','andcode-39537')
   if(receiver&&store&&req.method()==='GET'&&u.searchParams.has('mask.fieldPaths')){
    if(trap===1){trap=2;captured.resolve();await releaseOld.promise}
    else if(trap===2){trap=3;fresh.resolve();await releaseNew.promise}
   }
   await r.fulfill({status:response.status(),contentType:'application/json',headers:{'access-control-allow-origin':'*'},body})
  })
 }
 const synced=(page:Page)=>page.getByRole('link',{name:'Cloud account · Synced',exact:true})
 async function setup(page:Page){
  await page.goto('/sync')
  await page.getByLabel('Email',{exact:true}).fill('owner@example.test')
  await page.getByLabel('Password',{exact:true}).fill('local-test-fixture')
  await page.getByRole('button',{name:'Sign in and preview'}).click()
  await page.getByRole('button',{name:'Enable sync and merge'}).click()
  await expect(synced(page)).toBeVisible({timeout:20000})
 }
 try{
  await route(pc,false);await route(phone,true)
  const a=await pc.newPage(),b=await phone.newPage()
  await setup(a);await setup(b)
  await a.goto('/settings');await b.goto('/settings')
  await expect(b.getByLabel('Daily question goal')).toBeEnabled()
  await expect(synced(b)).toBeVisible({timeout:20000})
  // Hold an already-read (old) metadata response across suspension/return.
  trap=1;await b.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await captured.promise
  await b.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))})
  await a.getByLabel('Daily question goal').fill('67')
  await a.getByRole('button',{name:'Save preferences'}).click()
  await expect(a.getByRole('status')).toContainText('Settings saved')
  await expect(synced(a)).toBeVisible({timeout:20000})
  await b.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))})
  const gated=b.locator('.route-content')
  await expect(gated).toHaveAttribute('aria-busy','true')
  releaseOld.resolve()
  await fresh.promise
  // The earlier probe must not reopen stale controls while the new pull is pending.
  await expect(gated).toHaveAttribute('aria-busy','true',{timeout:1000})
  await expect(b.getByRole('link',{name:'Cloud account · Checking cloud… · Checking cloud',exact:true})).toBeVisible()
  await expect(b.locator('header .cloud-account-shortcut')).toHaveAttribute('data-indicator','checking')
  await expect(b.locator('header .cloud-account-mark')).toHaveCount(0)
  releaseNew.resolve()
  await expect(b.getByLabel('Daily question goal')).toHaveValue('67',{timeout:20000})
  await expect(gated).toHaveAttribute('aria-busy','false')
  await expect(synced(b)).toBeVisible({timeout:20000})
 }finally{releaseOld.resolve();releaseNew.resolve();await pc.close();await phone.close();await kit?.close()}
})
