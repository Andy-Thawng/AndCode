import { defineConfig } from '@playwright/test'
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.ts',fullyParallel:false,workers:1,
 timeout:30000,reporter:'list',
 use:{baseURL:'http://localhost:4173',browserName:'chromium',headless:true,trace:'retain-on-failure',launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']}},
 webServer:{command:'npm run preview -- --host 127.0.0.1 --strictPort',url:'http://localhost:4173',reuseExistingServer:false,timeout:20000}
})
