import type {ReactNode} from 'react';

// The house look for a text box, dropdown or long text box: 44 px tall, in the theme's colours.
// Use it on raw <select>/<textarea>/<input>, or pass it to the shared <Input className={CONTROL}/>.
export const CONTROL = 'block min-h-11 w-full min-w-0 rounded-[calc(var(--pg-radius)*.66)] border border-input bg-background px-3 py-2 text-base text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 md:text-sm';

// One form field: a label, the control (which carries the same `id`), an optional hint and an error.
export function Field({id, label, hint, error, children}: {id: string; label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p id={id + '-hint'} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={id + '-error'} role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
