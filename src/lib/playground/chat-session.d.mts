export type ChatMessage={id:string;text:string;isUser:boolean;timestamp:Date};
export type ChatState={scope:object;messages:ChatMessage[];isExpanded:boolean;isProcessing:boolean};
export type ChatAction={type:'message';message:ChatMessage}|{type:'expanded'|'processing';value:boolean}|{type:'clear'};
export function createChatState(scope:object):ChatState;
export function visibleChatState(state:ChatState,scope:object):ChatState;
export function updateChatState(state:ChatState,scope:object,action:ChatAction):ChatState;
