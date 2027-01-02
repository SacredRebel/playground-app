// Shared local browser acceptance for the actual Account settings UI.
// Scoped identity/role values must not be satisfied by an unrelated profile or tooltip.
import assert from 'node:assert/strict';
export const accountRow=(page,label)=>page.getByRole('region',{name:'Account',exact:true}).getByRole('listitem').filter({has:page.getByText(label,{exact:true})});
export async function signedIn(page,email){
 const row=accountRow(page,'Signed in as');
 await row.getByText(email,{exact:true}).waitFor({timeout:30000});
 assert.equal(await row.count(),1,'exactly one account identity row');
 await page.getByRole('button',{name:'Sign out',exact:true}).waitFor();
}
