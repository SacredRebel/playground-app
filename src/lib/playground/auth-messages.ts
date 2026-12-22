// Plain words for the sign-in answers people actually meet. Account creation may be switched off on the
// project (invitation only); the app reports that and never works around it.
type AuthProblem={code?:string;message?:string}|null|undefined;
export const INVITE_ONLY='New accounts are by invitation right now. If you already have one, check the email address and try again.';
export const LINK_EXPIRED='That sign-in link has expired or was already used. Send a new one below.';
export function signInProblem(error:AuthProblem):string{
 const code=error?.code??'',message=error?.message??'';
 if(code==='otp_disabled'||code==='signup_disabled'||/signups? not allowed/i.test(message))return INVITE_ONLY;
 if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit'||/rate limit|only request this after/i.test(message))return 'Too many sign-in emails were requested. Wait a minute, then try again.';
 return message||'Sign-in is unavailable right now.';
}
// The email link returns to /account#error=…&error_code=… when it cannot be used. Never echo text from the URL.
export function linkProblem(hash:string):string{
 const p=new URLSearchParams(hash.replace(/^#/,''));
 if(!p.has('error')&&!p.has('error_code'))return '';
 return p.get('error_code')==='otp_expired'?LINK_EXPIRED:'Sign-in did not finish. Send a new link below.';
}
