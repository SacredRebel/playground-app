import {describe,expect,it} from 'vitest';
import {INVITE_ONLY,LINK_EXPIRED,linkProblem,signInProblem} from '../src/lib/playground/auth-messages';
describe('sign-in messages',()=>{
 it('reports disabled account creation as invitation only',()=>{
  expect(signInProblem({code:'otp_disabled',message:'Signups not allowed for otp'})).toBe(INVITE_ONLY);
  expect(signInProblem({code:'signup_disabled'})).toBe(INVITE_ONLY);
  expect(signInProblem({message:'Signups not allowed for this instance'})).toBe(INVITE_ONLY);
 });
 it('explains rate limits and keeps other messages',()=>{
  expect(signInProblem({code:'over_email_send_rate_limit'})).toMatch(/Wait a minute/);
  expect(signInProblem({message:'Email address is invalid'})).toBe('Email address is invalid');
  expect(signInProblem(null)).toMatch(/unavailable/);
 });
 it('explains a used link without repeating text from the address',()=>{
  expect(linkProblem('#error=access_denied&error_code=otp_expired&error_description=x')).toBe(LINK_EXPIRED);
  expect(linkProblem('#error=server_error&error_description=%3Cb%3Eevil')).not.toMatch(/evil/);
  expect(linkProblem('#join')).toBe('');expect(linkProblem('')).toBe('');
 });
});
