import {describe,it,expect} from 'vitest';
import {createChatState,visibleChatState,updateChatState} from '../src/lib/playground/chat-session.mjs';
const message={id:'a',text:'private concept',isUser:true,timestamp:new Date(0)};
describe('volatile identity-scoped chat',()=>{
 it('current scope can read its own messages',()=>{const a={};const s=updateChatState(createChatState(a),a,{type:'message',message});expect(visibleChatState(s,a).messages).toEqual([message])});
 it('never renders previous account messages or processing on a scope change',()=>{const a={},b={};let s=updateChatState(createChatState(a),a,{type:'message',message});s=updateChatState(s,a,{type:'processing',value:true});s=updateChatState(s,a,{type:'expanded',value:true});expect(visibleChatState(s,b)).toEqual(createChatState(b))});
 it('rejects stale messages and state changes after session change',()=>{const a={},b={},s=createChatState(b);for(const action of [{type:'message',message},{type:'processing',value:true},{type:'expanded',value:true},{type:'clear'}] as const)expect(updateChatState(s,a,action)).toBe(s)});
 it('a second session for the same account cannot see the old session',()=>{const a={userId:'a'},next={userId:'a'};const s=updateChatState(createChatState(a),a,{type:'message',message});expect(visibleChatState(s,next).messages).toEqual([])});
 it('explicit clear removes only this session messages',()=>{const a={};let s=updateChatState(createChatState(a),a,{type:'message',message});s=updateChatState(s,a,{type:'processing',value:true});expect(updateChatState(s,a,{type:'clear'})).toEqual(createChatState(a))});
});
