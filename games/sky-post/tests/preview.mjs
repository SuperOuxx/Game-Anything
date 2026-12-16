import {launch,file,shot,selector} from './browser-util.mjs'

const browser=await launch()
try {
  for(const width of [1440,390,320,768]) {
    const page=await browser.newPage({viewport:{width,height:width===1440?900:width===768?1024:844},hasTouch:width<900,offline:true})
    page.setDefaultTimeout(4000)
    page.on('pageerror',e=>console.error(e))
    await page.goto(file)
    const click=act=>page.locator(selector(act)).first().click()
    await shot(page,'home-'+width)
    await click('atlas')
    await shot(page,'atlas-'+width)
    await click('go:lane')
    await shot(page,'lane-'+width)
    await click('path:4')
    await click('check')
    await shot(page,'miss-'+width)
    for(const i of [5,9,10,11,7,3,2]) await click('path:'+i)
    await click('check')
    await shot(page,'reply-'+width)
    console.log(width,await page.evaluate(()=>window.__GA__.state().stage))
    await page.close()
  }
} finally {await browser.close()}
