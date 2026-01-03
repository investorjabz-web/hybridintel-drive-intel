# SOP: Scanning for Large Assets Outside BUSINESS_ROOT

## What This Tool Does

This Google Apps Script helps you find large video files in your Business Google Drive that are **outside** your BUSINESS_ROOT folder. It creates a detailed report in a Google Sheet, making it easy to identify files that need to be migrated to your personal Drive.

**Important:** This is a READ-ONLY tool. It will NOT move, copy, or delete anything. It only creates a report.

---

## Prerequisites

Before you start, you need:

1. **Access to your Business Google Drive** - You must be logged in to your business Google account
2. **Your BUSINESS_ROOT folder ID** - See instructions below on how to find this
3. **Basic familiarity with Google Drive** - You should know how to open folders and files

---

## Part 1: Finding Your BUSINESS_ROOT Folder ID

The folder ID is a unique identifier for your BUSINESS_ROOT folder. Here's how to find it:

### Step-by-Step:

1. **Open Google Drive** in your web browser
2. **Navigate to your BUSINESS_ROOT folder** (the folder that contains all your business files you want to keep)
3. **Look at the URL** in your browser's address bar. It will look something like this:
   ```
   https://drive.google.com/drive/folders/1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P
   ```
4. **Copy the folder ID** - It's the long string of letters and numbers after `/folders/`
   - In the example above, the ID is: `1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P`
5. **Save this ID** - You'll need to paste it into the script

### Visual Guide:

```
URL: https://drive.google.com/drive/folders/[THIS_IS_THE_FOLDER_ID]
                                            ↑
                                     Copy this part
```

---

## Part 2: Setting Up the Google Apps Script

### Step 1: Access Google Apps Script

1. Go to [script.google.com](https://script.google.com) in your browser
2. Make sure you're logged in to your **business Google account**
3. Click **"New Project"** (blue button in the top-left)
4. A new script editor will open with a blank project

### Step 2: Paste the Script Code

1. **Delete any default code** in the editor (usually there's a function `myFunction()`)
2. **Open the script file** from this repository:
   - File: `scripts/outside_business_root_large_asset_scan.gs`
3. **Copy all the code** from that file
4. **Paste it** into the Google Apps Script editor

### Step 3: Configure the Script

At the top of the script, you'll see configuration variables. You need to update these:

```javascript
// PASTE YOUR BUSINESS_ROOT FOLDER ID HERE
const BUSINESS_ROOT_FOLDER_ID = "PASTE_FOLDER_ID_HERE";

// Only report files larger than this size (in megabytes)
const SIZE_THRESHOLD_MB = 500;

// File extensions to look for (video files)
const VIDEO_EXTENSIONS = ["mp4", "mov", "mkv", "avi", "webm", "m4v"];
```

**What to do:**

1. **Replace `"PASTE_FOLDER_ID_HERE"`** with your actual BUSINESS_ROOT folder ID (from Part 1)
   - Example: `const BUSINESS_ROOT_FOLDER_ID = "1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P";`
2. **Adjust SIZE_THRESHOLD_MB** if needed (default is 500 MB)
   - If you want to find smaller files, use a lower number like `100`
   - If you only want very large files, use a higher number like `1000`
3. **Adjust VIDEO_EXTENSIONS** if needed (default includes common video formats)
   - You can add more formats like `"flv"`, `"wmv"`, etc.

### Step 4: Save the Project

1. Click **File → Save** (or press `Ctrl+S` / `Cmd+S`)
2. Give your project a name like: `"Large Asset Scanner"`
3. Click **OK**

---

## Part 3: Running the Script

### Step 1: Grant Permissions (First Time Only)

The first time you run the script, Google will ask for permissions:

1. Click the **Run button (▶️)** in the toolbar
2. Make sure `scanForLargeVideosOutsideBusinessRoot` is selected in the dropdown next to the Run button
3. A dialog will appear: **"Authorization required"**
4. Click **"Review Permissions"**
5. Select your **business Google account**
6. You'll see a warning: **"Google hasn't verified this app"**
   - This is normal! You wrote the script yourself.
   - Click **"Advanced"** at the bottom
   - Click **"Go to [Your Project Name] (unsafe)"**
7. Click **"Allow"** to grant the following permissions:
   - See and download all your Google Drive files
   - See, edit, create, and delete your spreadsheets in Google Drive

**Why these permissions?**
- The script needs to **read your Drive files** to scan for large videos
- It needs **spreadsheet access** to create the report

### Step 2: Run the Scan

1. After granting permissions, click the **Run button (▶️)** again
2. The script will start running
3. You can monitor progress in the **Execution log**:
   - Click **View → Execution log** (or `Ctrl+Enter`)
   - You'll see messages like:
     ```
     === Starting Large Asset Scan ===
     → Scanning folder: Projects
     ✓ Found: large_video.mp4 (1250.45 MB)
     ```

### Step 3: Wait for Completion

- The script may take several minutes depending on how many files you have
- Google Apps Script has a **6-minute timeout limit**
- If the script times out, you can:
  - Increase `SIZE_THRESHOLD_MB` to scan fewer files
  - Scan smaller portions of your Drive separately

### Step 4: Script Completes

When done, you'll see:
```
=== ✓ SCAN COMPLETE ===
Check your Google Drive for the sheet: OutsideBusinessRoot_LargeAssets
```

---

## Part 4: Reading the Report

### Finding the Report

1. Go to **Google Drive** in your browser
2. Look for a spreadsheet named: **"OutsideBusinessRoot_LargeAssets"**
3. Open the spreadsheet

### Understanding the Report

The report has a summary section at the top:

| Field | Value |
|-------|-------|
| **SCAN SUMMARY** | Total large video files found: 42 |
| **Total Size** | 125.67 GB |
| **Scan Date** | Thu Jan 02 2026 10:30:45 GMT-0800 (PST) |

Below that, you'll see a table with these columns:

#### Column Descriptions:

| Column | Description | Example |
|--------|-------------|---------|
| **File ID** | Unique Google Drive ID for the file | `1a2B3c4D5e6F7g8H9i0J` |
| **File Name** | Name of the file | `vacation_2024.mp4` |
| **Extension** | File type extension | `mp4` |
| **Size (MB)** | File size in megabytes | `1250.45` |
| **Size (GB)** | File size in gigabytes | `1.22` |
| **MIME Type** | Technical file type | `video/mp4` |
| **Owner Email** | Who owns the file | `you@company.com` or `someone@company.com` |
| **Shared** | Whether the file is shared with others | `Yes` or `No` |
| **Parent Path** | Where the file is located in Drive | `/Projects/Videos` |
| **Recommended Action** | What you should do with this file | See below |
| **Notes** | Additional information | `You own this file \| Not shared` |
| **Migration Status** | Track migration progress | `pending` (default) |

#### Recommended Actions Explained:

| Action | Meaning | What to Do |
|--------|---------|------------|
| **copy_to_personal_then_delete** | You own this file | 1. Copy to your personal Google Drive<br>2. Delete from business Drive |
| **copy_then_remove_access** | Shared file, you can probably copy it | 1. Try to make a copy<br>2. Remove yourself from the shared file |
| **manual_download_required** | You don't own it, or copying might not work | 1. Download the file to your computer<br>2. Upload to personal Drive<br>3. Remove access from business Drive |

---

## Part 5: Creating Migration Batches (RECOMMENDED)

**Why Use Batches?**

Instead of manually going through a long list of files, the batch generator organizes your migration work into **manageable chunks of 5 files** each. This:
- Prevents overwhelm when you have many files to migrate
- Helps you track progress systematically
- Prioritizes the largest files first to free up space quickly
- Provides direct links to files for quick access
- Excludes files that require manual download (those are handled separately)

### Step 1: Run the Batch Generator

After you've run the initial scan:

1. Go back to **script.google.com**
2. Open your project
3. In the function dropdown (next to the Run button), select: **`generateMigrationBatches`**
4. Click the **Run button (▶️)**
5. Wait for the script to complete (this is much faster than the scan)

### Step 2: Find the Batch Sheet

1. Go to **Google Drive** in your browser
2. Look for a spreadsheet named: **"OutsideBusinessRoot_MigrationBatches"**
3. Open the spreadsheet

### Understanding the Batch Sheet

The batch sheet has a green header and shows:

**Summary Section:**

| Field | Value |
|-------|-------|
| **MIGRATION BATCHES** | Total batches: 8 \| Files per batch: 5 |
| **Total Size to Migrate** | 42.5 GB |
| **Generated** | Thu Jan 02 2026 11:15:30 GMT-0800 (PST) |
| **INSTRUCTIONS** | Work through batches one at a time. Update Migration Status to 'completed' when done. Click File Link to open each file. |

**Batch Table:**

| Column | Description | Example |
|--------|-------------|---------|
| **Batch ID** | Which batch this file belongs to | `1`, `2`, `3`... |
| **File Name** | Name of the file | `vacation_2024.mp4` |
| **Size (GB)** | File size in gigabytes | `2.45` |
| **Recommended Action** | What to do with this file | `copy_to_personal_then_delete` |
| **File Link** | Direct link to open the file | Click to open in Drive |
| **Migration Status** | Your progress tracker | `pending` or `completed` |

### How Batches Are Organized

- **Batch ID 1** contains the 5 LARGEST files (saves the most space)
- **Batch ID 2** contains the next 5 largest files
- And so on...
- The last batch may have fewer than 5 files

**Visual Example:**

```
Batch ID 1 (Light green background):
  - huge_video.mp4 (5.2 GB)
  - conference_2024.mov (4.8 GB)
  - training.mp4 (3.9 GB)
  - demo.mkv (3.1 GB)
  - project_final.mp4 (2.7 GB)

Batch ID 2:
  - presentation.mov (2.4 GB)
  - ...
```

### Working Through Batches

**Best Practice Workflow:**

1. **Start with Batch 1** (the largest files)
2. **For each file in the batch:**
   - Click the **File Link** to open it in Google Drive
   - Follow the migration steps (see Part 6 below)
   - When done, change **Migration Status** to `completed`
3. **Complete all files in Batch 1** before moving to Batch 2
4. **Take breaks between batches** - no need to rush!
5. **Re-run the batch generator** if you want to see updated batches (it will exclude completed files if you've updated the status in the original scan sheet)

### What's NOT in the Batches?

Files requiring `manual_download_required` are **excluded** from batches because they need special handling. You'll find these in the original scan report and handle them separately.

### Tracking Your Progress

**In the Batch Sheet:**
- Update **Migration Status** from `pending` to `completed` for each file

**In the Original Scan Sheet:**
- You can also update the **Migration Status** column there
- This helps if you re-run the batch generator (it won't include completed files)

### Re-generating Batches

You can re-run `generateMigrationBatches()` anytime:
- After completing some batches (update status in scan sheet first)
- If you've run a new scan and want fresh batches
- The script will overwrite the old batch sheet with new data

---

## Part 6: Acting on the Results

### Important Safety Reminders:

1. **Double-check before deleting anything** - Make sure you have a copy in your personal Drive
2. **Test with one file first** - Don't bulk-delete until you've verified your process
3. **Check with IT if unsure** - Some business files may have retention policies

### Workflow for Each File:

#### For Files You Own (`copy_to_personal_then_delete`):

1. **Open your Personal Google Drive** in a separate browser tab
2. **In Business Drive**, right-click the file → **Make a copy**
3. **Move the copy** to your Personal Drive:
   - Right-click the copy → **Move to**
   - Choose **My Drive** (personal account)
4. **Verify the file** is in your Personal Drive and opens correctly
5. **Delete from Business Drive**:
   - Right-click the original → **Remove**
   - Empty your Business Drive trash if needed

#### For Shared Files (`copy_then_remove_access`):

1. **Open the file** in Business Drive
2. **File → Make a copy** (the copy will be in your Business Drive)
3. **Download the copy** to your computer
4. **Upload to Personal Drive** from your computer
5. **Verify** the file works in Personal Drive
6. **Remove yourself** from the original shared file:
   - Right-click → **Share**
   - Find your name → Click **X** to remove access
7. **Delete the copy** from Business Drive

#### For Files Requiring Manual Download (`manual_download_required`):

1. **Right-click the file** → **Download**
2. **Wait for download** to complete
3. **Upload to Personal Drive**:
   - Go to Personal Drive
   - Click **New → File upload**
   - Select the downloaded file
4. **Verify** the file works
5. **Remove access** from Business Drive (if you have permission)
6. **Delete the downloaded file** from your computer (if desired)

---

## Part 7: Troubleshooting

### Common Issues:

#### "Cannot find folder with ID..."

**Problem:** The folder ID you entered is incorrect or you don't have access to it.

**Solution:**
1. Go back to Part 1 and re-copy the folder ID
2. Make sure you're copying from the correct folder (BUSINESS_ROOT)
3. Ensure you have access to that folder in your Business Drive

#### "You need to set BUSINESS_ROOT_FOLDER_ID..."

**Problem:** You forgot to replace `"PASTE_FOLDER_ID_HERE"` with your actual folder ID.

**Solution:**
1. Go back to Part 2, Step 3
2. Replace the placeholder with your real folder ID
3. Make sure it's in quotes: `"1a2B3c4D5e6F7g8H9i0J"`

#### Script finds 0 files

**Problem:** No files match your criteria.

**Possible reasons:**
1. All your video files are inside BUSINESS_ROOT (which is good!)
2. No files are larger than SIZE_THRESHOLD_MB
3. File extensions don't match VIDEO_EXTENSIONS

**Solution:**
1. Double-check that you expected to find files outside BUSINESS_ROOT
2. Try lowering SIZE_THRESHOLD_MB (e.g., to 100 MB)
3. Check if your videos have different extensions and add them to VIDEO_EXTENSIONS

#### Script times out (runs for 6 minutes and stops)

**Problem:** Google Apps Script has a 6-minute execution limit.

**Solution:**
1. Increase SIZE_THRESHOLD_MB to scan fewer files (e.g., from 500 to 1000)
2. Consider scanning specific folders instead of all of My Drive
3. Run the script multiple times, manually excluding folders you've already processed

#### Permission denied errors

**Problem:** The script doesn't have the right permissions.

**Solution:**
1. Go to **script.google.com**
2. Click on your project
3. Click **Run → Run function → scanForLargeVideosOutsideBusinessRoot**
4. Follow the permission prompts again
5. Make sure you're logged in to your **business account**

---

## Part 8: Best Practices

### Before Running:

1. **Test with a small SIZE_THRESHOLD_MB first** (e.g., 2000 MB) to see if it works
2. **Check that BUSINESS_ROOT_FOLDER_ID is correct** by opening the folder in Drive
3. **Make sure you're logged into your business account** in the browser

### After Running:

1. **Review the report carefully** before taking any action
2. **Sort by Size (GB)** to tackle the largest files first (saves the most space)
3. **Start with files you own** (easier to migrate)
4. **Keep a backup** of the report spreadsheet for your records

### During Migration:

1. **Work in batches** - Don't try to migrate everything at once
2. **Verify each copy** before deleting the original
3. **Document your progress** - Maybe add a column to the sheet to track what you've done
4. **Keep the script** - You can re-run it periodically to check for new files

---

## Part 9: Frequently Asked Questions

### Q: Will this script delete or move any files?

**A:** No! This script is READ-ONLY. It only creates a report. You must manually act on the results.

### Q: Can I run this script on my personal Google Drive?

**A:** Yes, but you'd need to adjust the BUSINESS_ROOT_FOLDER_ID to a folder in your personal Drive (or set it to exclude a different folder).

### Q: How often should I run this?

**A:** It depends on your workflow. Monthly or quarterly scans are common to catch new files.

### Q: What if I want to find other file types (not just videos)?

**A:** Edit the VIDEO_EXTENSIONS array to include other extensions like `"pdf"`, `"zip"`, `"psd"`, etc.

### Q: Can I share this report with my team?

**A:** Yes! The report is a Google Sheet, so you can share it like any other spreadsheet. Click **Share** in the top-right.

### Q: What if a file appears in the report but I want to keep it in Business Drive?

**A:** Just ignore that row in the report. The script doesn't force you to act on every file.

### Q: Can I customize the report columns?

**A:** Yes! If you know JavaScript, you can edit the `createReportSheet()` function to add or remove columns.

---

## Part 10: Support and Resources

### If You Need Help:

1. **Re-read this SOP** - Most issues are covered in Part 7 (Troubleshooting)
2. **Check the Execution Log** - It shows exactly what the script is doing
3. **Ask your IT department** - They may have specific policies about file migration
4. **Search Google Apps Script documentation** - [developers.google.com/apps-script](https://developers.google.com/apps-script)

### Related Tools:

- **Google Drive's built-in search** - You can search for large files manually: `size:500m`
- **Google Takeout** - For downloading all your data: [takeout.google.com](https://takeout.google.com)

---

## Part 11: Quick Reference

### Running the Script (After Initial Setup):

**For Initial Scan:**
1. Go to [script.google.com](https://script.google.com)
2. Open your project
3. Select function: `scanForLargeVideosOutsideBusinessRoot`
4. Click **Run (▶️)** button
5. Wait for completion
6. Open the report in Google Drive

**For Creating Batches:**
1. Go to [script.google.com](https://script.google.com)
2. Open your project
3. Select function: `generateMigrationBatches`
4. Click **Run (▶️)** button
5. Wait for completion
6. Open the batch sheet in Google Drive

### Key Configuration:

```javascript
BUSINESS_ROOT_FOLDER_ID = "YOUR_FOLDER_ID"  // Required
SIZE_THRESHOLD_MB = 500                      // Default: 500 MB
VIDEO_EXTENSIONS = ["mp4","mov",...]         // Default: 6 formats
BATCH_SIZE = 5                               // Default: 5 files per batch
```

### Sheet Locations:

**Scan Results Sheet:**
- **Name:** `OutsideBusinessRoot_LargeAssets`
- **Contains:** All large video files found outside BUSINESS_ROOT
- **Location:** Your Google Drive (Business account)

**Migration Batches Sheet:**
- **Name:** `OutsideBusinessRoot_MigrationBatches`
- **Contains:** Organized batches of files to migrate
- **Location:** Your Google Drive (Business account)

---

## Glossary

- **Google Apps Script** - A scripting language built into Google Workspace that automates tasks
- **Folder ID** - A unique identifier for a folder in Google Drive
- **MIME Type** - Technical format of a file (e.g., `video/mp4`)
- **READ-ONLY** - The script can view data but cannot modify or delete it
- **Execution Log** - A record of what the script did while running
- **My Drive** - The main folder in Google Drive where your files live
- **Migration Batch** - A group of files (default 5) organized together for systematic migration
- **Batch ID** - A number identifying which batch a file belongs to (e.g., Batch 1, Batch 2)

---

**Last Updated:** January 3, 2026
**Script Version:** 2.0 (Added Migration Batch Generator)
**Author:** Created for Business Google Drive migration project
