import {test,expect,webkit,devices,type BrowserContext,type Page} from '@playwright/test'
import {gunzipSync} from 'node:zlib'
import {performance} from 'node:perf_hooks'

// Reproducible baseline and patch benchmark. All auth/Firestore calls use loopback.
test('latency benchmark: active checkpoint to idle mounted receiver',async({browser,baseURL})=>{
 test.skip(process.env.ANDCODE_EMULATORS!=='1','Requires disposable Firebase emulators')
 test.setTimeout(240000)
 const mobile=process.env.ANDCODE_WEBKIT_PHONE==='1'?await webkit.launch({headless:true,args:[],executablePath:webkit.executablePath()}):undefined
 const pc=await browser.newContext({serviceWorkers:'block',baseURL})
 const phone=await (mobile??browser).newContext({...(mobile?devices['iPhone 13']:{}),viewport:{width:390,height:844},serviceWorkers:'block',baseURL})
 const acks:{device:string,step:number,at:number}[]=[]
 const reads={pc:0,phone:0},writes={pc:0,phone:0}
 async function route(ctx:BrowserContext,device:'pc'|'phone'){
  await ctx.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url())
   if(u.pathname==='/__/firebase/init.json')return r.fulfill({json:{projectId:'andcode-39537',apiKey:'demo-api-key',appId:'1:123:web:abc'}})
   if(u.hostname==='localhost'||u.hostname==='127.0.0.1')return r.continue()
   const store=u.hostname==='firestore.googleapis.com'
   if(!store&&!['identitytoolkit.googleapis.com','securetoken.googleapis.com'].includes(u.hostname))return r.abort()
   const url=store?'http://127.0.0.1:8080'+u.pathname.replace('andcode-39537','demo-andcode')+u.search:'http://127.0.0.1:9099/'+u.hostname+u.pathname+u.search
   if(store&&req.method()==='GET')reads[device]++
   const response=await r.fetch({url,headers:{...req.headers(),host:store?'127.0.0.1:8080':'127.0.0.1:9099'},postData:req.postData()?.replaceAll('andcode-39537','demo-andcode')??undefined})
   if(store&&u.pathname.endsWith(':commit')&&response.ok()){
    writes[device]++
    const head=req.postDataJSON()?.writes?.[0]?.update?.fields
    if(head?.parts?.integerValue==='1'){
     const snapshot=JSON.parse(gunzipSync(Buffer.from(head.payload.bytesValue,'base64')).toString())
     const session=snapshot.sessions.find((s:any)=>s.kind==='learn'&&s.pilot==='B02.01@1.0.0')
       ??snapshot.sessions.find((s:any)=>s.kind==='learn')
     if(session)acks.push({device,step:session.position+1,at:performance.now()})
    }
   }
   await r.fulfill({status:response.status(),contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:(await response.text()).replaceAll('demo-andcode','andcode-39537')})
  })
 }
 try{
  await route(pc,'pc');await route(phone,'phone')
  const a=await pc.newPage(),b=await phone.newPage()
  async function setup(page:Page){
   await page.goto('/sync')
   await page.getByLabel('Email',{exact:true}).fill('owner@example.test')
   await page.getByLabel('Password',{exact:true}).fill('local-test-fixture')
   await page.getByRole('button',{name:'Sign in and preview'}).click()
   await page.getByRole('button',{name:'Enable sync and merge'}).click()
   await expect(page.getByRole('heading',{name:'Synced',exact:true})).toBeVisible({timeout:20000})
  }
  const progress=(page:Page)=>page.getByRole('progressbar',{name:'Lesson section'})
  const checkpoint=(page:Page)=>page.getByRole('link',{name:'Device sync · Checkpoint synced',exact:true})
  const synced=(page:Page)=>page.getByRole('link',{name:'Device sync · Synced',exact:true})
  await setup(a);await setup(b)
  await a.goto('/learn/lesson/B02.01');await b.goto('/learn/lesson/B02.01')
  await b.getByRole('button',{name:'Start pilot lesson'}).click()
  await expect(checkpoint(b)).toBeVisible({timeout:20000})
  await expect(progress(a)).toHaveAttribute('value','1',{timeout:45000})
  const result:{direction:string,step:number,uploadMs:number,retrievalMs:number,totalMs:number}[]=[]
  async function advance(sender:Page,receiver:Page,device:'pc'|'phone',step:number){
   const start=performance.now()
   await sender.getByRole('button',{name:'Next section'}).click()
   await expect(progress(sender)).toHaveAttribute('value',String(step))
   await expect.poll(()=>acks.find(x=>x.device===device&&x.step===step&&x.at>=start)?.at??0,{timeout:20000,intervals:[50,100,200]}).toBeGreaterThan(start)
   const ack=acks.find(x=>x.device===device&&x.step===step&&x.at>=start)!.at
   await expect(progress(receiver)).toHaveAttribute('value',String(step),{timeout:45000})
   const end=performance.now()
   const row={direction:device==='pc'?'PC → phone':'Phone → PC',step,uploadMs:Math.round(ack-start),retrievalMs:Math.round(end-ack),totalMs:Math.round(end-start)}
   result.push(row);console.log('LATENCY_SAMPLE '+JSON.stringify(row))
  }
  await advance(b,a,'phone',2);await advance(b,a,'phone',3)
  await b.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await expect(synced(b)).toBeVisible({timeout:20000})
  await a.getByRole('button',{name:'Resume lesson'}).click()
  await expect(checkpoint(a)).toBeVisible({timeout:20000})
  await advance(a,b,'pc',4);await advance(a,b,'pc',5)
  console.log('LATENCY_RESULT '+JSON.stringify({engine:mobile?'Chromium + mobile WebKit':'Chromium + Chromium',samples:result,reads,writes}))
  // A mounted, clean *active* receiver must also detect incoming changes.
  if(process.env.ANDCODE_BASELINE==='1')return
  await expect(checkpoint(a)).toBeVisible()
  await b.goto('/settings')
  await b.getByLabel('Daily question goal').fill('42')
  await b.getByRole('button',{name:'Save preferences'}).click()
  await expect(synced(b)).toBeVisible({timeout:20000})
  await expect(a.getByRole('heading',{name:'Lesson paused'})).toBeVisible({timeout:15000})
  await a.goto('/settings')
  await expect(a.getByLabel('Daily question goal')).toHaveValue('42')
  console.log('ACTIVE_RECEIVER_REFRESH passed')
 }finally{await pc.close();await phone.close();await mobile?.close()}
})
