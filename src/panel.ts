import * as vscode from 'vscode';
import * as yaml from 'js-yaml';

let currentPanel: vscode.WebviewPanel | undefined = undefined;

export function openFormPanel(
  context: vscode.ExtensionContext,
  editor: vscode.TextEditor
) {
  const column = vscode.window.activeTextEditor
    ? vscode.ViewColumn.Beside
    : undefined;

  // If we already have a panel, show it.
  if (currentPanel) {
    currentPanel.reveal(column);
    updateWebview(currentPanel, editor, context);
    return;
  }

  const panel = vscode.window.createWebviewPanel(
    'yamlFormEditor',
    'YAML Form Editor',
    column || vscode.ViewColumn.One,
    {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [vscode.Uri.file(context.extensionPath)]
    }
  );

  currentPanel = panel;

  // Initial update
  updateWebview(panel, editor, context);

  // Clean up our resources when the panel is disposed
  panel.onDidDispose(
    () => {
      currentPanel = undefined;
    },
    null,
    context.subscriptions
  );

  panel.webview.onDidReceiveMessage(async (message) => {
    if (message.type === 'updateYaml') {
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
          currentDoc.data = message.payload;
        } else {
          // Fallback if the file was empty or not an object
          currentDoc = { data: message.payload };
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
  });
}

function updateWebview(panel: vscode.WebviewPanel, editor: vscode.TextEditor, context: vscode.ExtensionContext) {
  const yamlText = editor.document.getText();
  let data: any = {};
  try {
    data = yaml.load(yamlText) || {};
  } catch (e) {
    console.error('Error parsing YAML:', e);
  }
  panel.webview.html = getHtml(panel.webview, context, data);
}

function getHtml(
  webview: vscode.Webview,
  context: vscode.ExtensionContext,
  doc: any
): string {
  // Extract the 'data' object. Handles case where file is empty or structure is different.
  const data = doc?.data || {};

  // Generate rows
  // We expect data to be a map of docKey -> { japanese, english, chinese, korean }
  const rows = Object.entries(data).map(([key, value]: [string, any]) => {
    const jp = value?.japanese || '';
    const en = value?.english || '';
    const cn = value?.chinese || '';
    const ko = value?.korean || '';

    // Escaping simple quotes for HTML attribute
    const escape = (str: string) => str ? str.replace(/"/g, '&quot;') : '';

    return `
      <tr>
        <td><input type="text" class="key-input" value="${escape(key)}" placeholder="Unique Key" /></td>
        <td><input type="text" class="data-input" data-field="japanese" value="${escape(jp)}" /></td>
        <td><input type="text" class="data-input" data-field="english" value="${escape(en)}" /></td>
        <td><input type="text" class="data-input" data-field="chinese" value="${escape(cn)}" /></td>
        <td><input type="text" class="data-input" data-field="korean" value="${escape(ko)}" /></td>
        <td><button class="delete-btn" onclick="deleteRow(this)">Delete</button></td>
      </tr>
    `;
  }).join('');

  const cspSource = webview.cspSource;

  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${cspSource} 'unsafe-inline'; style-src ${cspSource} 'unsafe-inline';">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>YAML Form Editor</title>
    <style>
      body {
        font-family: var(--vscode-font-family);
        padding: 10px;
        color: var(--vscode-editor-foreground);
        background-color: var(--vscode-editor-background);
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
      }
      th, td {
        border: 1px solid var(--vscode-panel-border);
        padding: 8px;
        text-align: left;
      }
      th {
        background-color: var(--vscode-editor-inactiveSelectionBackground);
      }
      input {
        width: 100%;
        box-sizing: border-box;
        padding: 4px;
        background-color: var(--vscode-input-background);
        color: var(--vscode-input-foreground);
        border: 1px solid var(--vscode-input-border);
      }
      button {
        padding: 6px 12px;
        background-color: var(--vscode-button-background);
        color: var(--vscode-button-foreground);
        border: none;
        cursor: pointer;
      }
      button:hover {
        background-color: var(--vscode-button-hoverBackground);
      }
      .delete-btn {
        background-color: var(--vscode-errorForeground);
        color: white;
      }
      .delete-btn:hover {
        opacity: 0.8;
      }
      .actions {
        margin-top: 10px;
        display: flex;
        gap: 10px;
      }
    </style>
  </head>
  <body>
    <h2>YAML Data Editor</h2>
    <table id="data-table">
      <thead>
        <tr>
          <th>Key</th>
          <th>Japanese</th>
          <th>English</th>
          <th>Chinese</th>
          <th>Korean</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody id="table-body">
        ${rows}
      </tbody>
    </table>

    <div class="actions">
      <button onclick="addRow()">+ Add Row</button>
      <button onclick="saveData()">Save Changes</button>
    </div>

    <script>
      const vscode = acquireVsCodeApi();

      function deleteRow(btn) {
        const row = btn.closest('tr');
        row.remove();
      }

      function addRow() {
        const tbody = document.getElementById('table-body');
        const tr = document.createElement('tr');
        tr.innerHTML = \`
          <td><input type="text" class="key-input" placeholder="Unique Key" /></td>
          <td><input type="text" class="data-input" data-field="japanese" /></td>
          <td><input type="text" class="data-input" data-field="english" /></td>
          <td><input type="text" class="data-input" data-field="chinese" /></td>
          <td><input type="text" class="data-input" data-field="korean" /></td>
          <td><button class="delete-btn" onclick="deleteRow(this)">Delete</button></td>
        \`;
        tbody.appendChild(tr);
      }

      function saveData() {
        const rows = document.querySelectorAll('#table-body tr');
        const newData = {};

        rows.forEach(row => {
          const keyInput = row.querySelector('.key-input');
          const key = keyInput ? keyInput.value.trim() : '';
          
          if (!key) return; // Skip rows without keys

          newData[key] = {};
          
          const inputs = row.querySelectorAll('.data-input');
          inputs.forEach(input => {
             const field = input.getAttribute('data-field');
             newData[key][field] = input.value;
          });
        });

        vscode.postMessage({
          type: 'updateYaml',
          payload: newData
        });
      }
    </script>
  </body>
  </html>
  `;
}
