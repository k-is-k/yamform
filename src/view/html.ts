import * as vscode from 'vscode';
import { styles } from './style';
import { getScript } from './script';

export function getWebviewContent(
  webview: vscode.Webview,
  doc: any
): string {
  // Extract the 'data' object. Handles case where file is empty or structure is different.
  const data = doc?.data || {};

  // Extract initial columns from data
  const initialColumns: string[] = [];
  if (Object.keys(data).length > 0) {
    // Collect all unique keys from all rows (excluding the primary key itself which is handled separately)
    const allKeys = new Set<string>();
    Object.values(data).forEach((row: any) => {
      if (typeof row === 'object' && row !== null) {
        Object.keys(row).forEach(k => allKeys.add(k));
      }
    });
    initialColumns.push(...Array.from(allKeys));
  } else {
    // Default columns if empty
    initialColumns.push('japanese', 'english');
  }

  const cspSource = webview.cspSource;

  // Pass data and columns to the webview
  const initialDataJson = JSON.stringify(data);
  const initialColumnsJson = JSON.stringify(initialColumns);

  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${cspSource} 'unsafe-inline'; style-src ${cspSource} 'unsafe-inline';">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>YAML Form Editor</title>
    <style>
      ${styles}
    </style>
  </head>
  <body>
    <h2>YAML Data Editor</h2>
    <div id="app">
      <!-- Table will be rendered here -->
    </div>

    <div class="actions">
      <button onclick="addRow()">+ Add Row</button>
      <button onclick="saveData()">Save Changes</button>
    </div>

    <script>
      ${getScript(initialDataJson, initialColumnsJson)}
    </script>
  </body>
  </html>
  `;
}
