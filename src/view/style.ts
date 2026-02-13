export const styles = `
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
    position: relative;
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
  .col-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .delete-col-btn {
    background: none;
    border: none;
    color: var(--vscode-errorForeground);
    cursor: pointer;
    font-size: 1.2em;
    margin-left: 5px;
    padding: 0;
  }
`;
