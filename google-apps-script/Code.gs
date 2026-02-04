/*
 * ========================================
 * TODO APP - Google Apps Script Backend
 * ========================================
 * Deploy this as a Web App in Google Apps Script.
 * It provides a REST API for the Todo frontend.
 *
 * SETUP:
 * 1. Create a new Google Sheet
 * 2. Open Extensions > Apps Script
 * 3. Paste this code into Code.gs
 * 4. Run setupSheets() once to create all tabs
 * 5. Deploy > New Deployment > Web App
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Copy the web app URL and paste it into the Todo app settings
 */

// ============ CONFIGURATION ============

const SHEET_NAMES = {
  CLIENTS: 'Clients',
  TASKS: 'Tasks',
  STATUS: 'Status',
  TODOS: 'Todos'
};

const TODO_HEADERS = [
  'id', 'client', 'task', 'status', 'dueDate', 'notes',
  'assignedTo', 'delegatedTo', 'recurring', 'recurringInterval',
  'infoNeeded', 'plannedDate', 'createdDate', 'modifiedDate'
];

const CLIENT_HEADERS = ['id', 'name', 'active'];
const TASK_HEADERS = ['id', 'name', 'active'];
const STATUS_HEADERS = ['id', 'name', 'color', 'sortOrder'];

// ============ SETUP ============

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Create Clients sheet
  let clientSheet = ss.getSheetByName(SHEET_NAMES.CLIENTS);
  if (!clientSheet) {
    clientSheet = ss.insertSheet(SHEET_NAMES.CLIENTS);
  }
  clientSheet.getRange(1, 1, 1, CLIENT_HEADERS.length).setValues([CLIENT_HEADERS]);
  clientSheet.getRange(1, 1, 1, CLIENT_HEADERS.length).setFontWeight('bold');

  // Add sample clients
  const sampleClients = [
    [generateId(), 'Client A', 'Yes'],
    [generateId(), 'Client B', 'Yes'],
    [generateId(), 'Client C', 'Yes']
  ];
  if (clientSheet.getLastRow() < 2) {
    clientSheet.getRange(2, 1, sampleClients.length, CLIENT_HEADERS.length).setValues(sampleClients);
  }

  // Create Tasks sheet
  let taskSheet = ss.getSheetByName(SHEET_NAMES.TASKS);
  if (!taskSheet) {
    taskSheet = ss.insertSheet(SHEET_NAMES.TASKS);
  }
  taskSheet.getRange(1, 1, 1, TASK_HEADERS.length).setValues([TASK_HEADERS]);
  taskSheet.getRange(1, 1, 1, TASK_HEADERS.length).setFontWeight('bold');

  // Add sample tasks
  const sampleTasks = [
    [generateId(), 'Filing', 'Yes'],
    [generateId(), 'Audit', 'Yes'],
    [generateId(), 'Review', 'Yes'],
    [generateId(), 'Meeting', 'Yes'],
    [generateId(), 'Compliance', 'Yes'],
    [generateId(), 'Documentation', 'Yes']
  ];
  if (taskSheet.getLastRow() < 2) {
    taskSheet.getRange(2, 1, sampleTasks.length, TASK_HEADERS.length).setValues(sampleTasks);
  }

  // Create Status sheet
  let statusSheet = ss.getSheetByName(SHEET_NAMES.STATUS);
  if (!statusSheet) {
    statusSheet = ss.insertSheet(SHEET_NAMES.STATUS);
  }
  statusSheet.getRange(1, 1, 1, STATUS_HEADERS.length).setValues([STATUS_HEADERS]);
  statusSheet.getRange(1, 1, 1, STATUS_HEADERS.length).setFontWeight('bold');

  // Add default statuses
  const defaultStatuses = [
    [generateId(), 'To Do', '#95A5A6', 1],
    [generateId(), 'Priority', '#FF6B6B', 2],
    [generateId(), 'Follow Up', '#4ECDC4', 3],
    [generateId(), 'Hold', '#F39C12', 4],
    [generateId(), 'Cancel', '#7F8C8D', 5],
    [generateId(), 'Complete', '#2ECC71', 6]
  ];
  if (statusSheet.getLastRow() < 2) {
    statusSheet.getRange(2, 1, defaultStatuses.length, STATUS_HEADERS.length).setValues(defaultStatuses);
  }

  // Create Todos sheet
  let todoSheet = ss.getSheetByName(SHEET_NAMES.TODOS);
  if (!todoSheet) {
    todoSheet = ss.insertSheet(SHEET_NAMES.TODOS);
  }
  todoSheet.getRange(1, 1, 1, TODO_HEADERS.length).setValues([TODO_HEADERS]);
  todoSheet.getRange(1, 1, 1, TODO_HEADERS.length).setFontWeight('bold');

  // Format columns
  todoSheet.setColumnWidth(1, 120);  // id
  todoSheet.setColumnWidth(2, 150);  // client
  todoSheet.setColumnWidth(3, 150);  // task
  todoSheet.setColumnWidth(4, 100);  // status
  todoSheet.setColumnWidth(5, 110);  // dueDate
  todoSheet.setColumnWidth(6, 250);  // notes
  todoSheet.setColumnWidth(7, 120);  // assignedTo
  todoSheet.setColumnWidth(8, 120);  // delegatedTo

  SpreadsheetApp.getUi().alert('Setup complete! All sheets have been created.');
}

// ============ WEB API ============

function doGet(e) {
  const params = e.parameter;
  const action = params.action || 'getAll';

  let result;
  try {
    switch (action) {
      case 'getAll':
        result = getAllData();
        break;
      case 'getTodos':
        result = getSheetData(SHEET_NAMES.TODOS, TODO_HEADERS);
        break;
      case 'getClients':
        result = getSheetData(SHEET_NAMES.CLIENTS, CLIENT_HEADERS);
        break;
      case 'getTasks':
        result = getSheetData(SHEET_NAMES.TASKS, TASK_HEADERS);
        break;
      case 'getStatuses':
        result = getSheetData(SHEET_NAMES.STATUS, STATUS_HEADERS);
        break;
      default:
        result = { error: 'Unknown action: ' + action };
    }
  } catch (err) {
    result = { error: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let params;
  try {
    params = JSON.parse(e.postData.contents);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: 'Invalid JSON' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const action = params.action;
  let result;

  try {
    switch (action) {
      case 'addTodo':
        result = addTodo(params.data);
        break;
      case 'updateTodo':
        result = updateTodo(params.id, params.data);
        break;
      case 'deleteTodo':
        result = deleteTodo(params.id);
        break;
      case 'batchUpdateTodos':
        result = batchUpdateTodos(params.updates);
        break;
      case 'addClient':
        result = addRow(SHEET_NAMES.CLIENTS, CLIENT_HEADERS, params.data);
        break;
      case 'updateClient':
        result = updateRow(SHEET_NAMES.CLIENTS, CLIENT_HEADERS, params.id, params.data);
        break;
      case 'deleteClient':
        result = deleteRow(SHEET_NAMES.CLIENTS, params.id);
        break;
      case 'addTask':
        result = addRow(SHEET_NAMES.TASKS, TASK_HEADERS, params.data);
        break;
      case 'updateTask':
        result = updateRow(SHEET_NAMES.TASKS, TASK_HEADERS, params.id, params.data);
        break;
      case 'deleteTask':
        result = deleteRow(SHEET_NAMES.TASKS, params.id);
        break;
      default:
        result = { error: 'Unknown action: ' + action };
    }
  } catch (err) {
    result = { error: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============ DATA OPERATIONS ============

function getAllData() {
  return {
    todos: getSheetData(SHEET_NAMES.TODOS, TODO_HEADERS),
    clients: getSheetData(SHEET_NAMES.CLIENTS, CLIENT_HEADERS),
    tasks: getSheetData(SHEET_NAMES.TASKS, TASK_HEADERS),
    statuses: getSheetData(SHEET_NAMES.STATUS, STATUS_HEADERS)
  };
}

function getSheetData(sheetName, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet || sheet.getLastRow() < 2) {
    return [];
  }

  const dataRange = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length);
  const data = dataRange.getValues();

  return data.map(row => {
    const obj = {};
    headers.forEach((header, i) => {
      if (row[i] instanceof Date) {
        obj[header] = Utilities.formatDate(row[i], Session.getScriptTimeZone(), 'yyyy-MM-dd');
      } else {
        obj[header] = row[i] !== undefined && row[i] !== null ? String(row[i]) : '';
      }
    });
    return obj;
  }).filter(obj => obj.id && obj.id.trim() !== '');
}

function addTodo(data) {
  const now = new Date().toISOString().split('T')[0];
  data.id = data.id || generateId();
  data.status = data.status || 'To Do';
  data.createdDate = now;
  data.modifiedDate = now;
  data.recurring = data.recurring || 'No';
  data.recurringInterval = data.recurringInterval || '';
  data.infoNeeded = data.infoNeeded || '';
  data.plannedDate = data.plannedDate || '';
  data.delegatedTo = data.delegatedTo || '';

  return addRow(SHEET_NAMES.TODOS, TODO_HEADERS, data);
}

function updateTodo(id, data) {
  data.modifiedDate = new Date().toISOString().split('T')[0];
  return updateRow(SHEET_NAMES.TODOS, TODO_HEADERS, id, data);
}

function deleteTodo(id) {
  return deleteRow(SHEET_NAMES.TODOS, id);
}

function batchUpdateTodos(updates) {
  const results = [];
  for (const update of updates) {
    results.push(updateTodo(update.id, update.data));
  }
  return { success: true, results: results };
}

function addRow(sheetName, headers, data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);

  if (!data.id) {
    data.id = generateId();
  }

  const row = headers.map(h => data[h] !== undefined ? data[h] : '');
  sheet.appendRow(row);

  return { success: true, id: data.id };
}

function updateRow(sheetName, headers, id, data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);

  if (sheet.getLastRow() < 2) {
    return { error: 'No data found' };
  }

  const dataRange = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length);
  const allData = dataRange.getValues();

  for (let i = 0; i < allData.length; i++) {
    if (String(allData[i][0]) === String(id)) {
      const rowNum = i + 2;
      headers.forEach((header, colIndex) => {
        if (data[header] !== undefined) {
          sheet.getRange(rowNum, colIndex + 1).setValue(data[header]);
        }
      });
      return { success: true, id: id };
    }
  }

  return { error: 'Row not found with id: ' + id };
}

function deleteRow(sheetName, id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);

  if (sheet.getLastRow() < 2) {
    return { error: 'No data found' };
  }

  const dataRange = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1);
  const ids = dataRange.getValues();

  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
      return { success: true };
    }
  }

  return { error: 'Row not found with id: ' + id };
}

// ============ UTILITIES ============

function generateId() {
  return Utilities.getUuid().replace(/-/g, '').substring(0, 12);
}
