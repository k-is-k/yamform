import * as vscode from 'vscode';
import { openFormPanel } from './panel';

export function activate(context: vscode.ExtensionContext) {

  const disposable = vscode.commands.registerCommand(
    'yamlFormEditor.openForm',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showErrorMessage("No active editor");
        return;
      }
      openFormPanel(context, editor);
    }
  );

  context.subscriptions.push(disposable);
}
