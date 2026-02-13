export const getScript = (initialDataJson: string, initialColumnsJson: string) => `
      const vscode = acquireVsCodeApi();
      
      let data = ${initialDataJson};
      let columns = ${initialColumnsJson};

      // Ensure data is an object
      if (typeof data !== 'object' || data === null) {
        data = {};
      }

      function render() {
        const container = document.getElementById('app');
        let html = '<table id="data-table"><thead><tr>';
        
        // Header
        html += '<th>Key</th>';
        columns.forEach(col => {
          // Escape single quotes for the onclick string to prevent breaking the JS syntax
          const safeCol = col.replace(/'/g, "\\\\'");
          html += \`
            <th>
              <div class="col-header">
                <span onclick="renameColumn('\${safeCol}')" title="Click to Rename" style="cursor: pointer; font-weight: bold;">\${escape(col)}</span>
              </div>
            </th>\`;
        });
        html += '<th>Action</th></tr></thead><tbody id="table-body">';

        // Rows
        Object.keys(data).forEach(key => {
          const rowData = data[key] || {};
          // Use encodeURIComponent to safely pass the key
          const safeKey = encodeURIComponent(key);
          
          html += \`<tr>
            <td><input type="text" class="key-input" value="\${escape(key)}" onchange="updateKey(this, '\${safeKey}')" placeholder="Unique Key" /></td>\`;
          
          columns.forEach(col => {
            const val = rowData[col] || '';
            const safeCol = encodeURIComponent(col);
            html += \`<td><input type="text" class="data-input" value="\${escape(val)}" onchange="updateValue('\${safeKey}', '\${safeCol}', this.value)" /></td>\`;
          });

          html += \`<td><button class="delete-btn" onclick="deleteRow('\${safeKey}')">Delete</button></td></tr>\`;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
      }

      function escape(str) {
        if (!str) return '';
        return String(str).replace(/"/g, '&quot;');
      }

      // State updates
      function updateValue(encodedKey, encodedField, value) {
        const key = decodeURIComponent(encodedKey);
        const field = decodeURIComponent(encodedField);
        if (!data[key]) data[key] = {};
        data[key][field] = value;
      }

      function updateKey(input, encodedOldKey) {
        const oldKey = decodeURIComponent(encodedOldKey);
        const newKey = input.value.trim();
        if (newKey === oldKey) return;
        
        if (!newKey) {
          alert('Key cannot be empty');
          input.value = oldKey;
          return;
        }

        if (data[newKey]) {
           alert('Key already exists');
           input.value = oldKey;
           return;
        }

        // Rename key in data object
        const rowData = data[oldKey] || {};
        data[newKey] = rowData;
        delete data[oldKey];
        
        // Re-render to update all event handlers with new key
        render();
      }

      function addRow() {
        let newKey = 'new_key_' + Date.now();
        while(data[newKey]) {
            newKey = 'new_key_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
        }
        data[newKey] = {};
        render();
      }

      function deleteRow(encodedKey) {
        const key = decodeURIComponent(encodedKey);
        // Removed confirm dialog to fix deletion issue
        delete data[key];
        render();
      }

      function addColumn() {
        const name = prompt('Enter new column name:');
        if (name) {
            const trimmedName = name.trim();
            if (!trimmedName) return;
            
            if (columns.includes(trimmedName)) {
                alert('Column already exists');
                return;
            }
            columns.push(trimmedName);
            render();
        }
      }

      function renameColumn(oldName) {
        const newName = prompt('Enter new column name:', oldName);
        if (newName) {
            const trimmedName = newName.trim();
            if (!trimmedName || trimmedName === oldName) return;

            if (columns.includes(trimmedName)) {
                alert('Column name already exists');
                return;
            }

            // Update columns list
            const idx = columns.indexOf(oldName);
            if (idx !== -1) {
                columns[idx] = trimmedName;
            }

            // Update all data rows
            Object.keys(data).forEach(key => {
                if (data[key][oldName] !== undefined) {
                    data[key][trimmedName] = data[key][oldName];
                    delete data[key][oldName];
                }
            });

            render();
        }
      }

      function deleteColumn(colName) {
        if (confirm('Delete column "' + colName + '"? Data in this column will be lost.')) {
            columns = columns.filter(c => c !== colName);
            
            // Remove data for this column from all rows
            Object.keys(data).forEach(key => {
                if (data[key][colName] !== undefined) {
                    delete data[key][colName];
                }
            });
            render();
        }
      }

      function saveData() {
        // Construct the final object based on current state
        const finalData = {};
        
        Object.keys(data).forEach(key => {
            finalData[key] = {};
            columns.forEach(col => {
                finalData[key][col] = data[key][col] || '';
            });
        });

        vscode.postMessage({
          type: 'updateYaml',
          payload: finalData
        });
      }

      // Initial render
      render();
`;
