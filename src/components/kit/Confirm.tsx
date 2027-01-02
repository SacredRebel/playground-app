import {createContext, useCallback, useContext, useRef, useState, type ReactNode} from 'react';
import {AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle} from '../ui/alert-dialog';
import {buttonVariants} from '../ui/button';
import {useBackClose} from '../../hooks/useBackClose';

// "Are you sure?" in the house look, in place of the browser's own pop-up:
//   const confirm = useConfirm();  if (await confirm({title: 'Delete this map?', confirm: 'Delete', danger: true})) …
export type ConfirmAsk = {title: string; body?: ReactNode; confirm?: string; cancel?: string; danger?: boolean};
type Confirm = (ask: ConfirmAsk) => Promise<boolean>;

// Outside the provider (tests, embeds) it falls back to the browser's dialog rather than failing.
const Ctx = createContext<Confirm>(async ask => window.confirm(ask.title));
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({children}: {children: ReactNode}) {
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const answer = useRef<((yes: boolean) => void) | undefined>();
  const finish = (yes: boolean) => { answer.current?.(yes); answer.current = undefined; setAsk(null); };
  const confirm = useCallback<Confirm>(next => new Promise(resolve => { answer.current?.(false); answer.current = resolve; setAsk(next); }), []);
  // On a phone the question stands in a strip along the bottom, where the thumb is, not in a box in the middle; Back means no.
  useBackClose(!!ask, () => finish(false));
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <AlertDialog open={!!ask} onOpenChange={open => { if (!open) finish(false); }}>
        <AlertDialogContent className="pg-hairline w-[calc(100%-2rem)] rounded-[2rem] bg-card text-card-foreground max-sm:bottom-0 max-sm:left-0 max-sm:top-auto max-sm:w-full max-sm:max-w-none max-sm:!translate-x-0 max-sm:!translate-y-0 max-sm:rounded-none max-sm:p-4 max-sm:pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <AlertDialogHeader>
            <AlertDialogTitle className="pg-heading text-xl">{ask?.title}</AlertDialogTitle>
            {ask?.body && <AlertDialogDescription>{ask.body}</AlertDialogDescription>}
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 max-sm:flex-row max-sm:[&>*]:mt-0 max-sm:[&>*]:min-h-11 max-sm:[&>*]:flex-1">
            <AlertDialogCancel onClick={() => finish(false)}>{ask?.cancel ?? 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction className={ask?.danger ? buttonVariants({variant: 'destructive'}) : undefined} onClick={() => finish(true)}>{ask?.confirm ?? 'Yes'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Ctx.Provider>
  );
}
