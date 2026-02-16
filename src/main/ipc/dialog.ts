import { dialog } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';

export async function handleDialogPickFolder(_event: IpcMainInvokeEvent): Promise<{ path: string } | { error: string }> {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) {
    return { error: 'Canceled' };
  }
  return { path: result.filePaths[0] };
}
