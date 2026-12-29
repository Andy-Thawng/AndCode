import { defineConfig } from '@playwright/test'
const port=Number(process.env.ANDCODE_TEST_PORT??4173)
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.ts',fullyParallel:false,workers:1,
 timeout:30000,reporter:'list',
 use:{baseURL:'http://localhost:'+port,browserName:'chromium',headless:true,trace:'retain-on-failure',launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']}},
 webServer:{command:'npm run preview -- --host 127.0.0.1 --strictPort --port '+port,url:'http://localhost:'+port,reuseExistingServer:false,timeout:20000}
})
