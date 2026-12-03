import {describe,it,expect} from 'vitest';
import {readRuntimeConfig} from '../src/lib/runtime-config';
describe('founder demo finance visibility and public configuration',()=>{
  it('never exposes finance routes in staging or production, even with the old opt-in flag',()=>{
    for(const mode of ['staging','production'])for(const flag of [undefined,'true','false']){
      expect(readRuntimeConfig({VITE_APP_ENV:mode,VITE_ENABLE_FINANCE_PAGES:flag}).financePages).toBe(false);
    }
  });
  it('preserves simulator-only QA in preview and development and respects the off flag',()=>{
    for(const mode of ['preview','development'])for(const flag of [undefined,'true','false']){
      expect(readRuntimeConfig({VITE_APP_ENV:mode,VITE_ENABLE_FINANCE_PAGES:flag}).financePages).toBe(flag!=='false');
    }
  });
  it('still rejects invalid modes, incomplete backend settings, secret keys and insecure remote URLs',()=>{
    for(const env of [
      {VITE_APP_ENV:'unknown'},
      {VITE_SUPABASE_URL:'https://example.invalid'},
      {VITE_SUPABASE_URL:'https://example.invalid',VITE_SUPABASE_ANON_KEY:'sb_secret_example'},
      {VITE_SUPABASE_URL:'http://example.invalid',VITE_SUPABASE_ANON_KEY:'sb_publishable_example'}
    ])expect(()=>readRuntimeConfig(env)).toThrow();
    expect(readRuntimeConfig({VITE_SUPABASE_URL:'https://example.invalid',VITE_SUPABASE_ANON_KEY:'sb_publishable_example'}).backend?.url).toBe('https://example.invalid');
  });
});
