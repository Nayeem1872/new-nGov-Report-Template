import { useEffect, useState, type InputHTMLAttributes } from 'react';

interface NumberInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | string;
  onCommit: (n: number) => void;
}

/**
 * Numeric cell that keeps what the user typed while focused, so clearing a
 * number does not snap to "0" mid-edit.
 */
export function NumberInput({ value, onCommit, className, onFocus, onBlur, ...rest }: NumberInputProps) {
  const [draft, setDraft] = useState<string>(() => String(value ?? ''));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(String(value ?? ''));
  }, [value, editing]);

  return (
    <input
      {...rest}
      type="number"
      className={className}
      value={draft}
      onFocus={(e) => {
        setEditing(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setEditing(false);
        setDraft(String(value ?? ''));
        onBlur?.(e);
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(e.target.value === '' ? 0 : Number(e.target.value));
      }}
    />
  );
}

interface CommitInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur'> {
  value: string;
  onCommit: (next: string) => void;
}

/** Text input that renames on blur, so a half-typed section name is not applied. */
export function CommitInput({ value, onCommit, className, onFocus, ...rest }: CommitInputProps) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  return (
    <input
      {...rest}
      className={className}
      value={draft}
      onFocus={(e) => {
        setEditing(true);
        onFocus?.(e);
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setEditing(false);
        const next = draft.trim();
        if (!next || next === value) setDraft(value);
        else onCommit(next);
      }}
    />
  );
}
