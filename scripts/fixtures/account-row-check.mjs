import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {accountValue,waitAccountValue} from './account-row.mjs';

const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--no-sandbox']});
try {
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});
  // Source-shaped Account.tsx / Section.tsx fixture: no network, no auth service.
  await page.setContent('<section aria-label="Account"><h3>Account</h3><ul><li><span>Signed in as</span><span><span>fixture-a@example.com</span></span></li><li><span>Role</span><span>participant</span></li></ul></section><aside>fixture-b@example.com</aside>');
  assert.equal(await page.getByText('Signed in as fixture-a@example.com',{exact:true}).count(),0);
  await waitAccountValue(page,'Signed in as','fixture-a@example.com');
  await waitAccountValue(page,'Role',/^(participant|steward)$/);
  assert.equal(await accountValue(page,'Signed in as','fixture-b@example.com').value.count(),0);
  assert.equal(await accountValue(page,'Signed in as','fixture-a@example.com.evil').value.count(),0);
  assert.equal(await accountValue(page,'Role',/^admin$/).value.count(),0);
  await page.locator('section[aria-label="Account"] ul').evaluate(el=>el.append(el.firstElementChild.cloneNode(true)));
  assert.equal(await accountValue(page,'Signed in as','fixture-a@example.com').row.count(),2);
  console.log('PASS '+width+'px: old locator mismatch, exact scoped identity and role, wrong identity/role denied, duplicate detected');
  await page.close();
 }
}finally{await browser.close()}
