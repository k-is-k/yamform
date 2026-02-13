import * as vscode from 'vscode';
import * as yaml from 'js-yaml';
import { getWebviewContent } from './view/html';

export class YamlFormPanel {
  public static currentPanel: YamlFormPanel | undefined;
  public static readonly viewType = 'yamlFormEditor';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _disposables: vscode.Disposable[] = [];

  public static createOrShow(extensionUri: vscode.Uri, editor: vscode.TextEditor, context: vscode.ExtensionContext) {
    const column = vscode.window.activeTextEditor
      ? vscode.ViewColumn.Beside
      : undefined;

    // If we already have a panel, show it.
    if (YamlFormPanel.currentPanel) {
      YamlFormPanel.currentPanel._panel.reveal(column);
      YamlFormPanel.currentPanel._update(editor);
      return;
    }

    // Otherwise, create a new panel.
    const panel = vscode.window.createWebviewPanel(
      YamlFormPanel.viewType,
      'YAML Form Editor',
      column || vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [extensionUri]
      }
    );

    YamlFormPanel.currentPanel = new YamlFormPanel(panel, extensionUri, editor, context);
  }

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, editor: vscode.TextEditor, context: vscode.ExtensionContext) {
    this._panel = panel;
    this._extensionUri = extensionUri;

    // Set the webview's initial html content
    this._update(editor);

    // Listen for when the panel is disposed
    // This happens when the user closes the panel or when the panel is closed programmatically
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

    // Handle messages from the webview
    this._panel.webview.onDidReceiveMessage(
      async (message) => {
        switch (message.type) {
          case 'updateYaml':
            await this._updateYamlFile(editor, message.payload);
            return;
        }
      },
      null,
      this._disposables
    );
  }

  public dispose() {
    YamlFormPanel.currentPanel = undefined;

    // Clean up our resources
    this._panel.dispose();

    while (this._disposables.length) {
      const x = this._disposables.pop();
      if (x) {
        x.dispose();
      }
    }
  }

  private _update(editor: vscode.TextEditor) {
    const webview = this._panel.webview;
    const yamlText = editor.document.getText();
    let data: any = {};
    try {
      data = yaml.load(yamlText) || {};
    } catch (e) {
      console.error('Error parsing YAML:', e);
    }
    webview.html = getWebviewContent(webview, data);
  }

  private async _updateYamlFile(editor: vscode.TextEditor, payload: any) {
    try {
      const currentText = editor.document.getText();
      let currentDoc: any = {};
      try {
        currentDoc = yaml.load(currentText) || {};
      } catch (e) {
        // ignore
      }

      // Update the 'data' property
      if (typeof currentDoc === 'object' && currentDoc !== null) {
        currentDoc.data = payload;
      } else {
        // Fallback if the file was empty or not an object
        currentDoc = { data: payload };
      }

      const newYaml = yaml.dump(currentDoc, {
        indent: 2,
        lineWidth: -1, // Don't verify line width
        noRefs: true
      });

      const edit = new vscode.WorkspaceEdit();
      edit.replace(
        editor.document.uri,
        new vscode.Range(
          editor.document.positionAt(0),
          editor.document.positionAt(currentText.length)
        ),
        newYaml
      );

      await vscode.workspace.applyEdit(edit);
    } catch (e) {
      vscode.window.showErrorMessage('Failed to save YAML: ' + e);
    }
  }
}

// Keep the original function for backward compatibility or ease of use from extension.ts
export function openFormPanel(
  context: vscode.ExtensionContext,
  editor: vscode.TextEditor
) {
  YamlFormPanel.createOrShow(context.extensionUri, editor, context);
}
