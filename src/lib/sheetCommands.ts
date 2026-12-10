/**
 * Bridge so the Case A handoff dropdowns can add a sheet row or column while
 * the live sheet itself lives in `SheetEditor`. The editor registers the
 * runner when it mounts and clears it when it goes away.
 */
export type SheetCommand = 'row' | 'column';

let runner: ((cmd: SheetCommand) => void) | null = null;

export const setSheetRunner = (fn: ((cmd: SheetCommand) => void) | null): void => {
  runner = fn;
};

export const addSheetRow = (): void => runner?.('row');

export const addSheetColumn = (): void => runner?.('column');
