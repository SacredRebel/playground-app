// Volatile chat state; a scope is an opaque identity/session generation, never a storage key.
export function createChatState(scope){
 return {scope,messages:[],isExpanded:false,isProcessing:false};
}
export function visibleChatState(state,scope){
 return state.scope===scope?state:createChatState(scope);
}
export function updateChatState(state,scope,action){
 if(state.scope!==scope)return state;
 switch(action.type){
  case 'message':return {...state,messages:[...state.messages,action.message]};
  case 'expanded':return {...state,isExpanded:action.value};
  case 'processing':return {...state,isProcessing:action.value};
  case 'clear':return {...state,messages:[],isProcessing:false};
  default:return state;
 }
}
