import {test,expect,webkit,devices,type BrowserContext,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
// This suite is explicitly opt-in. All Firebase calls must be redirected to
// loopback emulators and the test browser never uses any production credentials.
test.describe('Firebase emulator',()=>{
 test.skip(process.env.ANDCODE_EMULATORS!=='1','Needs local Auth and Firestore emulators with test.rules and a placeholder account.')
 test.describe.configure({mode:'serial'})
 test.setTimeout(150000)
 test('two devices automatically checkpoint, pause on app leave, restore and reconnect',async({browser,baseURL})=>{
  let commits=0,reads=0
  async function route(context:BrowserContext){
   await context.route('**/*',async r=>{
    const req=r.request(),u=new URL(req.url())
    if(u.pathname==='/__/firebase/init.json')return r.fulfill({json:{projectId:'andcode-39537',apiKey:'demo-api-key',appId:'1:123:web:abc'}})
    if(u.hostname==='localhost'||u.hostname==='127.0.0.1')return r.continue()
    const store=u.hostname==='firestore.googleapis.com'
    if(!store&&!['identitytoolkit.googleapis.com','securetoken.googleapis.com'].includes(u.hostname))return r.abort()
    const url=store?'http://127.0.0.1:8080'+u.pathname.replace('andcode-39537','demo-andcode')+u.search:
      'http://127.0.0.1:9099/'+u.hostname+u.pathname+u.search
    if(store&&u.pathname.endsWith(':commit'))commits++
    if(store&&req.method()==='GET')reads++
    const response=await r.fetch({url,headers:{...req.headers(),host:store?'127.0.0.1:8080':'127.0.0.1:9099'},postData:req.postData()?.replaceAll('andcode-39537','demo-andcode')??undefined})
    const body=(await response.text()).replaceAll('demo-andcode','andcode-39537')
    if(!response.ok()&&response.status()!==404)console.info('Test server response',u.hostname,u.pathname,response.status(),body.slice(0,200))
    await r.fulfill({status:response.status(),contentType:'application/json',headers:{'access-control-allow-origin':'*'},body})
   })
  }
  const mobileKit=process.env.ANDCODE_WEBKIT_PHONE==='1'?await webkit.launch({headless:true,args:[],executablePath:webkit.executablePath()}):undefined
  const desktop=await browser.newContext({serviceWorkers:'block'})
  const phone=await (mobileKit??browser).newContext({...(mobileKit?devices['iPhone 13']:{}),serviceWorkers:'block',viewport:{width:320,height:820},baseURL})
  try{
   await route(desktop);await route(phone)
   const a=await desktop.newPage(),b=await phone.newPage()
   async function setup(page:Page){
    await page.goto('/sync')
    await page.getByLabel('Email',{exact:true}).fill('owner@example.test')
    await page.getByLabel('Password',{exact:true}).fill('local-test-fixture')
    await page.getByRole('button',{name:'Sign in and preview'}).click()
    await expect(page.getByRole('heading',{name:'Review before syncing'})).toBeVisible({timeout:15000})
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.getByRole('button',{name:'Enable sync and merge'}).click()
    await expect(page.getByRole('heading',{name:'Synced',exact:true})).toBeVisible({timeout:15000})
   }
   await a.goto('/settings')
   await a.getByLabel('Daily question goal').fill('37')
   await a.getByRole('button',{name:'Save preferences'}).click()
   await expect(a.getByRole('status')).toContainText('Settings saved')
   await a.goto('/learn/lesson/B02.01')
   await a.getByRole('button',{name:'Start lesson'}).click()
   await a.getByRole('button',{name:'Next section'}).click()
   await expect(a.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','2')
   await a.getByRole('link',{name:/Cloud account/}).click()
   await a.getByRole('button',{name:'Pause active study'}).click()
   await expect(a.getByRole('button',{name:'Sign in and preview'})).toBeEnabled()
   await setup(a)
   expect(commits).toBe(1)
   await setup(b)
   expect(commits).toBe(1)
   const audit=await new AxeBuilder({page:b}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
   expect(audit.violations.map(x=>x.id)).toEqual([])
   await b.goto('/settings')
   await expect(b.getByLabel('Daily question goal')).toHaveValue('37')
   await b.goto('/learn/lesson/B02.01')
   await b.getByRole('button',{name:'Resume lesson'}).click()
   await expect(b.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','2')
   await b.getByRole('button',{name:'Next section'}).click()
   await expect(b.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','3')
   const synced=(page:Page)=>page.getByRole('link',{name:'Cloud account · Synced',exact:true})
   const checkpoint=(page:Page)=>page.getByRole('link',{name:'Cloud account · Checkpoint synced',exact:true})
   // While active, save a resumable projection without moving the reader.
   await expect(checkpoint(b)).toBeVisible({timeout:20000})
   await expect(b.getByRole('button',{name:'Next section'})).toBeEnabled()
   await expect.poll(()=>commits).toBeGreaterThanOrEqual(2)
   const initialCommits=commits
   // Advance again and immediately leave before the normal checkpoint throttle.
   await b.getByRole('button',{name:'Next section'}).click()
   await expect(b.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','4')
   await b.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))})
   await expect(b.getByRole('heading',{name:'Lesson paused'})).toBeVisible({timeout:15000})
   await expect(synced(b)).toBeVisible({timeout:20000})
   expect(commits).toBeGreaterThan(initialCommits)
   // Cold start directly on the lesson: no visit to Cloud account.
   await a.goto('/learn/lesson/B02.01')
   await expect(a.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','4',{timeout:20000})
   await a.getByRole('button',{name:'Resume lesson'}).click()
   await a.getByRole('button',{name:'Next section'}).click()
   await expect(a.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','5')
   await expect(checkpoint(a)).toBeVisible({timeout:20000})
   // Desktop blur triggers automatic local pausing; the synced copy is identical.
   const atLeave=commits
   await a.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await expect(a.getByRole('heading',{name:'Lesson paused'})).toBeVisible({timeout:15000})
   await expect(synced(a)).toBeVisible({timeout:20000})
   expect(commits).toBe(atLeave)
   // Already-mounted receiving reader automatically refreshes on foreground.
   await b.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))})
   await expect(b.getByRole('progressbar',{name:'Lesson section'})).toHaveAttribute('value','5',{timeout:20000})
   await expect(synced(b)).toBeVisible({timeout:15000})
   const beforeReads=reads
   await b.evaluate(()=>{window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'))})
   await expect.poll(()=>reads,{timeout:10000}).toBeGreaterThan(beforeReads)
   await expect(synced(b)).toBeVisible()
   expect(commits).toBe(atLeave)
   // Practice draft and selected option survive automatic pause while offline.
   await b.goto('/practice?lesson=B02.10')
   await b.getByLabel('Number of questions').fill('1')
   await b.getByRole('button',{name:'Start practice'}).click()
   const option=b.getByRole('radio').first()
   await expect(option).toBeVisible()
   await phone.setOffline(true)
   await option.click()
   await expect(option).toBeChecked()
   await b.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
   await expect(b.getByRole('heading',{name:'Practice paused'})).toBeVisible({timeout:15000})
   await expect(b.getByRole('link',{name:/Cloud account · Offline/})).toBeVisible()
   await phone.setOffline(false)
   await b.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
   await expect(synced(b)).toBeVisible({timeout:20000})
   await a.goto('/practice')
   await a.getByRole('link',{name:/Practice.*Resume/}).click()
   await a.getByRole('button',{name:'Resume practice'}).click()
   await expect(a.getByRole('radio').first()).toBeChecked()
   await a.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
   await expect(a.getByRole('heading',{name:'Practice paused'})).toBeVisible()
   await expect(synced(a)).toBeVisible({timeout:20000})
   // Finish the practice and start a timed test on a linked device.
   await a.getByRole('button',{name:'Resume practice'}).click()
   await expect(a.getByRole('radio').first()).toBeChecked()
   await a.getByRole('button',{name:'Submit answer'}).click()
   await a.getByRole('button',{name:'Finish practice'}).click()
   await expect(synced(a)).toBeVisible({timeout:20000})
   await a.goto('/exams')
   await a.getByRole('button',{name:'Prepare timed test'}).click()
   await a.getByRole('button',{name:'Start timed test'}).click()
   await expect(a.getByRole('timer')).toBeVisible()
   await a.getByRole('radio').first().click()
   await expect(a.getByRole('radio').first()).toBeChecked()
   const examCommits=commits
   await a.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
   await expect(a.getByRole('link',{name:'Cloud account · Waiting for exam · Exam in progress',exact:true})).toBeVisible()
   await a.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
   await expect(a.getByRole('timer')).toBeVisible()
   await expect(a.getByRole('radio').first()).toBeChecked()
   expect(commits).toBe(examCommits)
   await a.getByRole('button',{name:'Submit test',exact:true}).click()
   await a.getByRole('button',{name:'Confirm submission'}).click()
   await expect(a.getByRole('heading',{name:'Timed test results'})).toBeVisible()
   await expect(synced(a)).toBeVisible({timeout:20000})
   expect(commits).toBeGreaterThan(examCommits)
   // Independent synced goal update still arrives via idle polling.
   await a.goto('/settings')
   await expect(a.getByLabel('Daily question goal')).toHaveValue('37')
   await b.goto('/settings')
   await expect(synced(b)).toBeVisible({timeout:20000})
   const preOffline=commits
   await phone.setOffline(true)
   await b.getByLabel('Daily question goal').fill('41')
   await b.getByRole('button',{name:'Save preferences'}).click()
   await expect(b.getByRole('status')).toContainText('Settings saved')
   await expect(b.getByRole('link',{name:/Cloud account · Offline/})).toBeVisible()
   expect(commits).toBe(preOffline)
   await phone.setOffline(false)
   await expect.poll(()=>commits,{timeout:20000}).toBe(preOffline+1)
   await b.getByRole('link',{name:/Cloud account ·/}).click()
   await expect(b.getByRole('heading',{name:'Synced',exact:true})).toBeVisible({timeout:15000})
   await expect(a.getByLabel('Daily question goal')).toHaveValue('41',{timeout:40000})
   expect(commits).toBe(preOffline+1)
   // Analytics is derived from synced records, not a separate cloud document.
   await a.goto('/progress');await b.goto('/progress')
   const coverage=(page:Page)=>page.getByText('Question bank coverage',{exact:true}).locator('..')
   await expect(coverage(a)).toContainText('/1000')
   await expect(coverage(b)).toContainText('/1000')
   await expect.poll(async()=>await coverage(b).innerText()).toBe(await coverage(a).innerText())
   await b.goto('/sync')
   await expect(b.getByRole('heading',{name:'Synced',exact:true})).toBeVisible({timeout:15000})
   await phone.setOffline(true)
   await b.getByRole('button',{name:'Turn off and sign out'}).click()
   await phone.setOffline(false)
   await expect(b.getByRole('button',{name:'Sign in and preview'})).toBeVisible()
   await b.reload()
   await expect(b.getByRole('heading',{name:'Sync off'})).toBeVisible()
   await b.goto('/settings')
   await expect(b.getByLabel('Daily question goal')).toHaveValue('41')
  }finally{await desktop.close();await phone.close();await mobileKit?.close()}
 })

 test('published rule template isolates the owner and rejects invalid data and stale commits',async()=>{
  async function account(method:string,email:string){
   const res=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:'+method+'?key=demo-api-key',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'local-test-fixture',returnSecureToken:true})
   })
   expect(res.ok).toBe(true)
   const user=await res.json()
   return {uid:user.localId,headers:{Authorization:'Bearer '+user.idToken,'Content-Type':'application/json'}}
  }
  const owner=await account('signInWithPassword','owner@example.test')
  const other=await account('signUp','other@example.test')
  const root='projects/demo-andcode/databases/(default)/documents'
  const url='http://127.0.0.1:8080/v1/'+root
  const base='/andcodeUsers/'+owner.uid+'/sync'
  const head=base+'/head'
  const get=(path:string,headers?:Record<string,string>)=>fetch(url+path,{headers})
  const denied=(r:Response)=>expect([401,403]).toContain(r.status)
  denied(await get(head))
  denied(await get(head,other.headers))
  denied(await get('/andcodeUsers/'+other.uid+'/sync/head',other.headers))
  denied(await get(base,owner.headers))
  const current=await get(head,owner.headers)
  expect(current.ok).toBe(true)
  const {fields,updateTime}=await current.json()
  const mask='?mask.fieldPaths=format&mask.fieldPaths=parts&mask.fieldPaths=hash&mask.fieldPaths=run'
  denied(await get(head+mask,other.headers))
  const masked=await get(head+mask,owner.headers)
  expect(masked.ok).toBe(true)
  const metadata=await masked.json()
  expect(metadata.updateTime).toBe(updateTime)
  expect(metadata.fields.payload).toBeUndefined()
  const commit=(headers:Record<string,string>,value:unknown,guard?:unknown)=>fetch(url+':commit',{
   method:'POST',headers,body:JSON.stringify({writes:[{update:{name:root+head,fields:value},currentDocument:guard}]})
  })
  denied(await commit(other.headers,fields))
  denied(await commit(owner.headers,{bad:{stringValue:'incomplete'}}))
  const stale=await commit(owner.headers,fields,{exists:false})
  expect([400,409]).toContain(stale.status)
  const recheck=await get(head,owner.headers)
  expect((await recheck.json()).updateTime).toBe(updateTime)
 })
})
