import {test,expect} from '@playwright/test'

test('Home does not execute optional route chunks; opening Progress loads only requested details',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,serviceWorkers:'block'})
 try{
  const page=await ctx.newPage(),requests:string[]=[]
  page.on('request',r=>requests.push(new URL(r.url()).pathname))
  await page.goto('/')
  await expect(page.getByRole('img',{name:/0 of 20 pilot questions answered today/})).toBeVisible()
  expect(requests.some(p=>/\/assets\/(Progress|Evaluation|Settings|Practice|Exams|Lab|Review|Sync|Learning|Content)-.*\.js$/.test(p))).toBe(false)
  await page.getByRole('link',{name:'View progress',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Performance analytics'})).toBeVisible()
  expect(requests.some(p=>/\/assets\/Progress-.*\.js$/.test(p))).toBe(true)
  const details=page.getByText('Show individual lesson coverage',{exact:true}).locator('..')
  await expect(details.locator('.coverage-row')).toHaveCount(0)
  await details.locator('summary').click()
  await expect(details.locator('.coverage-row')).toHaveCount(181)
  await details.locator('summary').click()
  await expect(details.locator('.coverage-row')).toHaveCount(0)
  await details.locator('summary').click()
  await expect(details.locator('.coverage-row')).toHaveCount(181)
 }finally{await ctx.close()}
})

test('an unavailable lazy route has explicit recovery and does not erase saved study',async({browser,baseURL})=>{
 const ctx=await browser.newContext({baseURL,serviceWorkers:'block'})
 try{
  const page=await ctx.newPage()
  await page.goto('/learn/lesson/A01.01')
  await page.getByRole('button',{name:'Start pilot lesson'}).click()
  await page.getByRole('button',{name:'Next section'}).click()
  await expect(page.getByRole('region',{name:/Lesson section 2 of/})).toBeVisible()
  await page.route('**/assets/Progress-*.js',r=>r.abort())
  await page.goto('/')
  await page.getByRole('link',{name:'View progress',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Page could not open'})).toBeVisible()
  await page.getByRole('link',{name:'Return home'}).click()
  await expect(page.getByRole('heading',{name:'Continue studying'})).toBeVisible()
  await page.getByRole('link',{name:/Resume/}).click()
  await expect(page.getByRole('region',{name:/Lesson section 2 of/})).toBeVisible()
 }finally{await ctx.close()}
})

test('first visits to all deferred primary routes work offline after precache',async({page,context})=>{
 await page.goto('/')
 await expect(page.getByRole('img',{name:/0 of 20 pilot questions answered today/})).toBeVisible()
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:20000}).toBe(true)
 await context.setOffline(true)
 try{
  for(const [route,title] of [['/learn','Learn'],['/practice','Practice'],['/review','Review'],['/exams','Exams'],['/lab','Interactive Lab'],['/progress','Progress'],['/evaluation','Learning evaluation'],['/settings','Settings'],['/sync','Device sync']]){
   await page.goto(route)
   await expect(page.locator('h1')).toContainText(title)
   await expect(page.getByRole('heading',{name:'Page could not open'})).toHaveCount(0)
  }
 }finally{await context.setOffline(false)}
})
