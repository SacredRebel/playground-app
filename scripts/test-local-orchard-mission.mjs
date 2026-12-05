// Run only against the disposable local stack. The browser starts from a completed
// orchard checkpoint, then uses the real catalog and authenticated mission RPCs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright';
import { importDrafts } from './import-mission-drafts.mjs';

const url = process.env.API_URL;
const app = process.env.PLAYGROUND_TEST_APP_URL || 'http://127.0.0.1:8080';
assert.equal(url, 'http://127.0.0.1:54321');
assert.match(app, /^http:\/\/127\.0\.0\.1:[0-9]+$/);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, process.env.SERVICE_ROLE_KEY, options);
const steward = createClient(url, process.env.ANON_KEY, options);
const check = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
async function account() {
  const email = 'orchard-' + crypto.randomUUID() + '@example.com';
  return check(await service.auth.admin.createUser({ email, email_confirm: true })).user;
}
async function signInLink(email, redirectTo) {
  const link = check(await service.auth.admin.generateLink({ type: 'magiclink', email, options: { redirectTo } })).properties;
  const target = new URL(link.action_link);
  assert.equal(target.origin, url);
  return link;
}

await importDrafts(service);
const admin = await account();
const staff = await account();
const participant = await account();
let published;
let browser;
try {
  check(await service.from('roles').insert([{ user_id: staff.id, role: 'steward' }, { user_id: admin.id, role: 'admin' }]));
  const administrator = createClient(url, process.env.ANON_KEY, options);
  const adminLink = await signInLink(admin.email, app + '/account');
  check(await administrator.auth.verifyOtp({ type: 'email', token_hash: adminLink.hashed_token }));
  const staffLink = await signInLink(staff.email, app + '/account');
  check(await steward.auth.verifyOtp({ type: 'email', token_hash: staffLink.hashed_token }));
  const drafts = check(await steward.from('missions').select('id,title,version,xp,steps,evidence_requirements').eq('category', 'soil').eq('status', 'draft').order('id'));
  const mission = drafts.find(item => item.steps.length > 0 && item.evidence_requirements.length > 0);
  assert.ok(mission, 'Local soil mission fixture unavailable');
  check(await steward.from('missions').update({ status: 'published', capacity: 10, ends_at: '2099-01-01' }).eq('id', mission.id).eq('version', mission.version).select('id').single());
  published = mission;
  browser = await chromium.launch({ executablePath: process.env.PLAYGROUND_CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem('lemuria:village-stewardship:v1', '6'));
  const signIn = await signInLink(participant.email, app + '/account');
  try {
    await page.goto(signIn.action_link, { waitUntil: 'domcontentloaded' });
    await page.getByText('Signed in as ' + participant.email, { exact: true }).waitFor();
  } catch {
    throw new Error('Orchard participant sign-in failed');
  }
  await page.goto(app + '/worlds/lemurian-sanctuary?view=village');
  await page.getByText('Your orchard sapling has been planted and watered.').waitFor();
  await page.getByRole('link', { name: 'Browse soil restoration missions' }).click();
  assert.equal(await page.getByLabel('Category').inputValue(), 'soil');
  await page.getByRole('link').filter({ has: page.getByRole('heading', { name: mission.title, exact: true }) }).click();
  await page.getByRole('button', { name: 'Accept mission' }).click();
  await page.getByRole('heading', { name: 'My missions & contributions' }).waitFor();
  const instance = check(await service.from('mission_instances').select('id,state').eq('participant', participant.id).eq('mission_id', mission.id).single());
  assert.equal(instance.state, 'accepted');
  assert.deepEqual(check(await service.from('verified_contributions').select('instance_id').eq('participant', participant.id)), []);
  const screenshots = process.env.PLAYGROUND_SCREENSHOT_DIR || 'artifacts/journey';
  await mkdir(screenshots, { recursive: true });
  await page.screenshot({ path: screenshots + '/orchard-mission-accepted.png' });
  const evidence = 'Synthetic fixture for local review. Observed soil cover and recorded a baseline using the mission criteria.';
  await page.getByRole('button', { name: 'Submit private evidence' }).click();
  await page.getByLabel('Evidence for ' + mission.id).fill(evidence);
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await page.getByText('submitted · revision 1', { exact: true }).waitFor();
  assert.deepEqual(check(await service.from('verified_contributions').select('instance_id').eq('participant', participant.id)), []);
  check(await administrator.rpc('assign_review', { p_instance: instance.id, p_reviewer: staff.id }));

  const review = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await review.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  const reviewerLink = await signInLink(staff.email, app + '/account');
  try {
    await review.goto(reviewerLink.action_link, { waitUntil: 'domcontentloaded' });
    await review.getByText('Signed in as ' + staff.email, { exact: true }).waitFor();
  } catch {
    throw new Error('Independent orchard reviewer sign-in failed');
  }
  await review.goto(app + '/steward-review');
  await review.getByRole('button', { name: mission.id + ' · submitted · revision 1' }).click();
  await review.getByText(evidence, { exact: true }).waitFor();
  await review.getByLabel('Review reason').fill('Independent local fixture review. Evidence met the criteria.');
  await review.getByRole('button', { name: 'verified', exact: true }).click();
  await review.getByText('Saved.', { exact: true }).waitFor();
  const awards = check(await service.from('verified_contributions').select('instance_id,xp_award').eq('participant', participant.id));
  assert.deepEqual(awards, [{ instance_id: instance.id, xp_award: mission.xp }]);
  await page.goto(app + '/world-portal');
  await page.locator('.hub-progress').getByText(mission.xp + ' XP', { exact: true }).waitFor();
  await page.locator('.hub-profile').screenshot({ path: screenshots + '/orchard-verified-xp.png' });
  console.log('PASS orchard handoff, private evidence, independent review, and one verified XP award shown in the Portal');
} finally {
  await browser?.close();
  if (published) check(await steward.from('missions').update({ status: 'paused' }).eq('id', published.id).eq('version', published.version));
  check(await service.auth.admin.deleteUser(participant.id));
  check(await service.auth.admin.deleteUser(staff.id));
  check(await service.auth.admin.deleteUser(admin.id));
}
