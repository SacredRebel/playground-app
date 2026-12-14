export type IntentOperation = 'listProjects'|'getProject'|'listTasks'|'listLogs'|'getTaskLink'|'getProgress'|'createProject'|'editProject'|'createTask'|'editTask'|'appendLog';
export type IntentProposal = Readonly<{kind:'proposal';operation:IntentOperation;args:Readonly<Record<string,string|number|null>>;requiresUserConfirmation:boolean;requiresAcceptedRecoveryReads:boolean}>;
/** JSON-only proposal validation. Does not authenticate, authorize, execute, or confirm. */
export function parsePrivateProjectIntent(input:unknown):IntentProposal|{kind:'invalid'};
