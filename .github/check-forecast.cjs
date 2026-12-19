const {chromium} = require('playwright-core')
const {setTimeout: delay} = require('node:timers/promises')
const site = 'https://tothur.github.io/Weather-Lab/'

async function inspect(browser) {
  const page = await browser.newPage({locale:'en-GB', timezoneId:'Europe/Budapest'})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto(site, {waitUntil:'domcontentloaded'})
    await page.waitForFunction(() => window.document.querySelector('#days tr') ||
      document.querySelector('#run')?.textContent.includes('unavailable'))
    const status = await page.evaluate(() => ({
      label: document.querySelector('#run').innerText,
      cycle: typeof F === 'undefined' ? null : F?.cycle,
      days: document.querySelectorAll('#days tr').length,
      samples: typeof all === 'undefined' ? 0 : all?.length
    }))
    console.log(status)
    if (!status.cycle || status.days !== 15 || status.samples !== 60) throw Error('Incomplete forecast')
    await page.waitForFunction(() => currentFrame?.step === nearestStep(D) && currentFrame.wind.length === 3*plane)
    await page.click('#report')
    await page.waitForSelector('#hours article')
    if (errors.length) throw Error(errors.join(', '))
    return status.cycle
  } catch (error) {
    throw Error([error.message, ...errors].join(' · '))
  } finally {
    await page.close()
  }
}

async function main() {
  const {CHECK_SCHEDULE, DEPLOYMENT} = process.env
  if (DEPLOYMENT && DEPLOYMENT !== 'success') throw Error('Pages deployment: '+DEPLOYMENT)
  const now = new Date()
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Europe/Budapest', year:'numeric', month:'2-digit', day:'2-digit'
  })
  const today = date.format(now).replaceAll('-', '')+'00'
  const yesterday = date.format(new Date(Date.parse(date.format(now)+'T12:00Z')-86400000)).replaceAll('-', '')+'00'
  const localTime = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Europe/Budapest', hour:'2-digit', minute:'2-digit'
  }).format(now)
  const early = CHECK_SCHEDULE === '0 10 * * *'
  const browser = await chromium.launch({channel:'chrome'})
  try {
    for (let attempt=1; attempt<=3; attempt++) {
      try {
        const cycle = await inspect(browser)
        if (cycle === today) return
        if (cycle === yesterday && (early || (!CHECK_SCHEDULE && localTime < '10:30'))) {
          console.log('::warning::Awaiting '+today+' · public cycle '+cycle+' · recheck at 10:30 Budapest')
          return
        }
        throw Error('Expected '+today+', public cycle '+cycle)
      } catch (error) {
        console.warn('Attempt', attempt, error.message)
        if (attempt === 3) throw error
        await delay(20000)
      }
    }
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
