import {it,expect} from 'vitest';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';
import ts from 'typescript';

// The development-only lovable-tagger plugin inserts attributes directly after each JSX tag name.
// A JSX element with explicit type arguments (<Comp<T> ...>) then becomes invalid source and the
// dev server answers 500 for the route, while `vite build` (tagger disabled) still succeeds.
// Regression for /projects (PrivateProjectWorkspace.tsx, "Unexpected token `section`").
const root=join(__dirname,'..','src');
function tsxFiles(dir:string):string[]{return readdirSync(dir).flatMap(n=>{const p=join(dir,n);return statSync(p).isDirectory()?tsxFiles(p):p.endsWith('.tsx')?[p]:[]})}
function typedJsx(file:string){const sf=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const hits:string[]=[];
 (function walk(n:ts.Node){if((ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n))&&n.typeArguments?.length)hits.push(`${relative(root,file)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line+1}`);ts.forEachChild(n,walk)})(sf);return hits}

it('no JSX element passes explicit type arguments (dev tagger cannot transform them)',()=>{
 expect(tsxFiles(root).flatMap(typedJsx)).toEqual([]);
});

it('the detector itself recognises the failing pattern',()=>{
 const sf=ts.createSourceFile('x.tsx','const a=<C<T> p={1}/>;',ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let found=false;
 (function walk(n:ts.Node){if(ts.isJsxSelfClosingElement(n)&&n.typeArguments?.length)found=true;ts.forEachChild(n,walk)})(sf);
 expect(found).toBe(true);
});

it('/projects keeps the unauthenticated sign-in prompt',()=>{
 const src=readFileSync(join(root,'components','playground','PrivateProjectWorkspace.tsx'),'utf8');
 expect(src).toMatch(/if\(!session\)return <section[^]*Sign in to create and reopen private projects[^]*to="\/account">Sign in<\/Link>/);
});
