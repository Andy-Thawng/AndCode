import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const routes=['/','/learn','/practice','/review','/exams','/lab','/progress','/settings']
test('all routes render and have no horizontal page overflow at reference widths',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900})
  for(const route of routes){
   await page.goto(route)
   await expect(page.locator('h1')).toBeVisible()
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true)
  }
 }
 expect(errors).toEqual([])
})
test('settings persist, original Andō colours and fixed appearance are correct',async({page})=>{
 await page.goto('/settings')
 await page.getByRole('button',{name:'Ember',exact:true}).click()
 await expect(page.locator('html')).toHaveAttribute('data-palette','ember')
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--hero-progress').trim().toUpperCase())).toBe('#FF552E')
 await expect(page.getByLabel('Appearance',{exact:true})).toBeDisabled()
 await page.getByLabel('Daily question goal').fill('35')
 await page.getByRole('button',{name:'Save preferences'}).click()
 await expect(page.getByRole('status')).toContainText('Settings saved')
 await page.reload()
 await expect(page.getByLabel('Daily question goal')).toHaveValue('35')
 await expect(page.locator('html')).toHaveAttribute('data-palette','ember')
 await page.getByRole('button',{name:'Burgundy Bloom',exact:true}).click()
 await expect(page.locator('html')).toHaveAttribute('data-palette','burgundy')
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--hero-progress').trim().toUpperCase())).toBe('#FF3E85')
 await page.getByRole('button',{name:'Cherry Bloom',exact:true}).click()
 await expect(page.locator('html')).toHaveAttribute('data-palette','cherry')
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--hero-progress').trim().toUpperCase())).toBe('#F4EB06')
 await page.getByRole('button',{name:'Blue',exact:true}).click()
 await expect(page.locator('html')).toHaveAttribute('data-palette','blue')
 await page.getByLabel('Appearance',{exact:true}).selectOption('dark')
 await expect(page.locator('html')).toHaveAttribute('data-appearance','dark')
 await page.goto('/')
 await expect(page.locator('.goal-numbers')).toContainText('35')
})
test('offline shell supports direct route reload and local settings',async({page,context})=>{
 await page.goto('/settings')
 await expect(page.getByText('Ready',{exact:true})).toBeVisible({timeout:20000})
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true)
 await context.setOffline(true)
 try{
  await page.reload()
  await expect(page.getByRole('heading',{name:'Settings',exact:true})).toBeVisible()
  await page.getByLabel('Daily question goal').fill('29')
  await page.getByRole('button',{name:'Save preferences'}).click()
  await expect(page.getByRole('status')).toContainText('Settings saved')
  await page.goto('/')
  await expect(page.locator('.goal-numbers')).toContainText('29')
 }finally{await context.setOffline(false)}
})
test('learn filters and responsive navigation work',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/')
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Learn'}).click()
 await page.getByRole('button',{name:'Subject B',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Applied skills',exact:true}).first()).toBeVisible()
 await page.getByLabel('Search study tracks').fill('nonezz')
 await expect(page.getByText('No matching tracks')).toBeVisible()
 await page.goBack()
 await expect(page.getByRole('button',{name:'Subject A'})).toHaveAttribute('aria-pressed','true')
})
test('settings backup export/import preview, cancel, restore',async({page})=>{
 await page.goto('/settings')
 await expect(page.getByRole('button',{name:'Export JSON'})).toBeEnabled()
 const downloadPromise=page.waitForEvent('download')
 await page.getByRole('button',{name:'Export JSON'}).click()
 const d=await downloadPromise;const path=await d.path();expect(path).toBeTruthy()
 await page.getByLabel('Daily question goal').fill('99');await page.getByRole('button',{name:'Save preferences'}).click()
 await expect(page.getByRole('status')).toContainText('Settings saved')
 await page.getByLabel('Choose backup file').setInputFiles(path!)
 await expect(page.getByRole('heading',{name:'Restore preview'})).toBeVisible()
 await page.getByRole('button',{name:'Cancel',exact:true}).click()
 await expect(page.getByLabel('Daily question goal')).toHaveValue('99')
 await page.getByLabel('Choose backup file').setInputFiles(path!)
 await page.getByRole('button',{name:'Replace settings'}).click()
 await expect(page.getByLabel('Daily question goal')).toHaveValue('20')
})
test('axe on home and settings in default palette',async({page})=>{
 for(const route of ['/','/settings']){
  await page.goto(route)
  await expect(page.locator('h1')).toBeVisible()
  if(route==='/settings')await expect(page.getByRole('button',{name:'Blue',exact:true})).toBeVisible()
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([])
 }
})
test('axe on all imported palettes and Blue dark at mobile width',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 for(const palette of ['Ember','Burgundy Bloom','Cherry Bloom','Blue']){
  await page.goto('/settings')
  await page.getByRole('button',{name:palette,exact:true}).click()
  await expect(page.getByRole('button',{name:palette,exact:true})).toHaveAttribute('aria-pressed','true')
  if(palette==='Blue'){await page.getByLabel('Appearance',{exact:true}).selectOption('dark');await expect(page.locator('html')).toHaveAttribute('data-appearance','dark')}
  for(const route of ['/settings','/']){
   await page.goto(route)
   if(route==='/settings')await expect(page.getByRole('button',{name:palette,exact:true})).toHaveAttribute('aria-pressed','true')
   else await expect(page.locator('html')).toHaveAttribute('data-palette',palette==='Burgundy Bloom'?'burgundy':palette==='Cherry Bloom'?'cherry':palette.toLowerCase())
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
   expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),palette+' '+route).toEqual([])
  }
 }
})
