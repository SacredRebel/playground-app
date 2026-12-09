import React, {createContext,useContext,useState,useMemo,useRef,useLayoutEffect,useCallback} from 'react';
import {useIdentity} from './IdentityContext';
import {createChatState,visibleChatState,updateChatState,type ChatAction,type ChatMessage} from '../lib/playground/chat-session.mjs';

interface ChatContextType {
 messages:ChatMessage[];
 isExpanded:boolean;
 isProcessing:boolean;
 addMessage:(text:string,isUser:boolean)=>void;
 setIsExpanded:(expanded:boolean)=>void;
 setIsProcessing:(processing:boolean)=>void;
 clearMessages:()=>void;
}
const ChatContext=createContext<ChatContextType|undefined>(undefined);

export const ChatProvider:React.FC<{children:React.ReactNode}>=({children})=>{
 const {session,loading}=useIdentity();
 const userId=session?.user.id??null,token=session?.access_token??null;
 // New object for every committed identity/session transition, even A -> B -> A.
 // Do not persist tokens, account IDs or transcripts. Do not import ambiguous legacy chat.
 const scope=useMemo(()=>({userId,authenticated:Boolean(token),loading}),[userId,token,loading]);
 const active=useRef(scope);
 const [state,setState]=useState(()=>createChatState(scope));
 useLayoutEffect(()=>{
  active.current=scope;
  setState(previous=>previous.scope===scope?previous:createChatState(scope));
 },[scope]);
 const commit=useCallback((action:ChatAction)=>{
  if(active.current!==scope||scope.loading)return;
  setState(previous=>updateChatState(previous,scope,action));
 },[scope]);
 const view=visibleChatState(state,scope);
 const addMessage=(text:string,isUser:boolean)=>commit({type:'message',message:{id:Date.now().toString()+Math.random(),text,isUser,timestamp:new Date()}});
 return <ChatContext.Provider value={{
  messages:view.messages,isExpanded:view.isExpanded,isProcessing:view.isProcessing,
  addMessage,setIsExpanded:value=>commit({type:'expanded',value}),
  setIsProcessing:value=>commit({type:'processing',value}),clearMessages:()=>commit({type:'clear'})
 }}>{children}</ChatContext.Provider>;
};

export const useChat=()=>{
 const context=useContext(ChatContext);
 if(context===undefined)throw new Error('useChat must be used within a ChatProvider');
 return context;
};
