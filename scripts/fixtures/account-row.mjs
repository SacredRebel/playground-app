// Account's RowGroup renders the label and value as separate spans. Scope both to the actual account row, not the rail or profile.
import assert from 'node:assert/strict';

export function accountValue(page, label, value) {
  const account = page.getByRole('region', {name: 'Account', exact: true});
  const row = account.getByRole('listitem').filter({has: page.getByText(label, {exact: true})});
  return {row, value: row.getByText(value, {exact: true})};
}

export async function waitAccountValue(page, label, value) {
  const target = accountValue(page, label, value);
  await target.value.waitFor({state: 'visible', timeout: 30000});
  assert.equal(await target.row.count(), 1, 'exactly one account row for '+label);
  assert.equal(await target.value.count(), 1, 'exactly one exact account value for '+label);
}
