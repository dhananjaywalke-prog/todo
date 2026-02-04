# TodoFlow — Setup Guide

## Quick Start (Offline / Demo Mode)

1. Open `index.html` in any browser
2. The app loads with demo data — explore the Dashboard, Todos, Daily Planner, and Calendar
3. Add/edit/delete todos right away (data saved in browser localStorage)

---

## Connect to Google Sheets (Full Setup)

### Step 1: Create Your Google Sheet

1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet
2. Name it something like "TodoFlow Data"

### Step 2: Add the Apps Script Backend

1. In your Google Sheet, go to **Extensions > Apps Script**
2. Delete any existing code in `Code.gs`
3. Copy the entire contents of `google-apps-script/Code.gs` from this project and paste it in
4. Click **Save** (Ctrl+S)

### Step 3: Initialize the Sheets

1. In Apps Script, select the function **`setupSheets`** from the dropdown at the top
2. Click **Run**
3. Authorize the script when prompted (it only accesses your own spreadsheet)
4. You should see 4 tabs created: Clients, Tasks, Status, Todos

### Step 4: Deploy as Web App

1. Click **Deploy > New deployment**
2. Click the gear icon and select **Web app**
3. Settings:
   - **Description:** TodoFlow API
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**
5. Copy the **Web app URL** (looks like `https://script.google.com/macros/s/.../exec`)

### Step 5: Connect the App

1. Open `index.html` in your browser
2. Click **Settings** in the sidebar
3. Paste the Web app URL
4. Click **Test Connection** to verify
5. Click **Save**
6. The app will sync all data from your Google Sheet

---

## How It Works

### Sheets Structure

| Sheet Tab | Purpose |
|-----------|---------|
| **Clients** | Master list of your clients |
| **Tasks** | Master list of task types |
| **Status** | Status categories (To Do, Priority, Follow Up, Hold, Cancel, Complete) |
| **Todos** | All your todo items |

### Data Flow

- All data lives in Google Sheets — you can view/edit it there too
- The web app syncs with the sheet every time you click **Sync**
- Changes made in the app are pushed to the sheet instantly
- Local browser cache keeps the app working if you're offline temporarily

### Managing Master Lists

- **In the app:** Go to "Manage Lists" to add/remove clients and task types
- **In the sheet:** Edit the Clients or Tasks tabs directly, then Sync in the app

---

## Daily Planner (Productivity Funnel)

The Daily Planner is a 4-step workflow to plan your next day:

1. **Delegate** — Which tasks can you hand off? Assign them and track follow-ups
2. **Plan Tomorrow** — From remaining tasks, pick what you'll tackle tomorrow
3. **Ready Check** — For each planned task, confirm you have all the info you need
4. **Final Plan** — See your prioritized plan: ready tasks, items needing info, and delegated follow-ups

When you save the plan:
- Delegated tasks → status changes to "Follow Up"
- Ready tasks → status changes to "Priority"
- Tasks needing info → stay as "To Do" with a note on what's missing

---

## Tips

- **Keyboard shortcut:** Press Enter in the Manage Lists input fields to quickly add items
- **Quick status change:** Click the circle icon (●) in the Actions column to cycle through statuses
- **Sort columns:** Click any column header in the All Todos view to sort
- **Filter + Search:** Combine dropdown filters with the search box for precise filtering
- **Calendar:** Switch between Weekly, Monthly, and Yearly views to plan ahead
