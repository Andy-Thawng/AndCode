import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('production pages avoid obsolete terminology; methodology remains available',async({page})=>{
 const obsolete=/Pilot mode · Author-checked drafts|Curriculum and pilot previews|Released curriculum|Independent full mock exams|Show modules with available lessons only|Independent review pending\./i
 for(const route of ['/','/learn','/learn/module/A01','/learn/lesson/A01.01','/practice','/review','/exams','/lab','/progress','/evaluation','/sync']){
  await page.goto(route)
  await expect(page.locator('main h1').first()).toBeVisible()
  await expect(page.locator('main')).not.toContainText(obsolete)
 }
 await page.goto('/settings')
 await page.getByText('Content and methodology',{exact:true}).click()
 await expect(page.getByText(/Independent subject-matter review and learner calibration remain pending/)).toBeVisible()
 await expect(page.getByText(/no independently reviewed bank/)).toBeVisible()
})
test('compact Home progress and unified cloud account control fit smallest phones and desktop',async({page,context})=>{
 await page.goto('/')
 await expect(page.getByRole('progressbar',{name:'Learning progress'})).toHaveAttribute('max','181')
 await expect(page.getByText('0 of 181 lessons completed')).toBeVisible()
 for(const width of [320,390,844,1440]){
  await page.setViewportSize({width,height:844})
  const cloud=page.locator('header .cloud-account-shortcut')
  const settings=page.locator('header a[href="/settings"]')
  await expect(cloud).toHaveAttribute('data-indicator','signed-out')
  await expect(cloud).toHaveAccessibleName(/Cloud account · Sync off · Sign in to sync/)
  await expect(cloud).toHaveText('')
  await expect(cloud.locator('svg')).toHaveCount(1)
  await expect(cloud.locator('.cloud-account-mark')).toHaveCount(0)
  await expect(page.locator('header .cloud-account-chip')).toHaveCount(0)
  await expect(page.locator('header a[href="/sync"]')).toHaveCount(1)
  await expect(page.locator('header .connection-label')).toHaveCount(0)
  const cloudBox=(await cloud.boundingBox())!,settingsBox=(await settings.boundingBox())!
  expect(cloudBox.width).toBe(44)
  expect(cloudBox.height).toBeGreaterThanOrEqual(44)
  expect(cloudBox.width).toBe(settingsBox.width)
  expect(cloudBox.height).toBe(settingsBox.height)
  expect(cloudBox.y).toBe(settingsBox.y)
  for(const property of ['borderRadius','borderColor','backgroundColor']){
   expect(await cloud.evaluate((el,p)=>getComputedStyle(el)[p as 'borderRadius'],property)).toBe(await settings.evaluate((el,p)=>getComputedStyle(el)[p as 'borderRadius'],property))
  }
  expect((await page.locator('.home-study-summary').boundingBox())!.height).toBeLessThanOrEqual(145)
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 await page.setViewportSize({width:320,height:844})
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(v=>v.id)).toEqual([])
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true)
 await context.setOffline(true)
 try{
  await expect(page.locator('header .cloud-account-shortcut')).toHaveAttribute('data-indicator','offline')
  await expect(page.locator('header .cloud-account-shortcut')).toHaveAccessibleName(/Offline/)
  await page.locator('header .cloud-account-shortcut').click()
  await expect(page.getByRole('heading',{name:'Cloud account',exact:true})).toBeVisible()
  await expect(page.getByRole('button',{name:'Sign in and preview'})).toBeDisabled()
 }finally{await context.setOffline(false)}
})
