/**
 * ====================================================================
 * OUTSIDE BUSINESS ROOT - LARGE ASSET SCANNER
 * ====================================================================
 *
 * PURPOSE:
 * This script scans your Business Google Drive and finds large video files
 * that are OUTSIDE your whitelist folder (BUSINESS_ROOT).
 *
 * This is a READ-ONLY script - it does NOT move, copy, or delete anything.
 * It only creates a report to help you identify files that need attention.
 *
 * BEGINNER TIP:
 * - Google Apps Script is like JavaScript that runs inside Google Drive
 * - You paste this code into script.google.com
 * - Then you can run it by clicking the "Run" button
 *
 * ====================================================================
 * STEP 1: CONFIGURE THESE SETTINGS
 * ====================================================================
 */

// PASTE YOUR BUSINESS_ROOT FOLDER ID HERE
// How to find it: Open the folder in Google Drive, the ID is in the URL:
// https://drive.google.com/drive/folders/FOLDER_ID_IS_HERE
const BUSINESS_ROOT_FOLDER_ID = "PASTE_FOLDER_ID_HERE";

// Only report files larger than this size (in megabytes)
const SIZE_THRESHOLD_MB = 500;

// File extensions to look for (video files)
const VIDEO_EXTENSIONS = ["mp4", "mov", "mkv", "avi", "webm", "m4v"];

// Name of the Google Sheet that will contain the report
const REPORT_SHEET_NAME = "OutsideBusinessRoot_LargeAssets";

// Name of the Google Sheet that will contain migration batches
const BATCH_SHEET_NAME = "OutsideBusinessRoot_MigrationBatches";

// Number of files per migration batch
const BATCH_SIZE = 5;

/**
 * ====================================================================
 * STEP 2: RUN THE SCRIPT
 * ====================================================================
 *
 * After configuring the settings above:
 * 1. Click the "Run" button (▶️) in the toolbar
 * 2. Choose the function: scanForLargeVideosOutsideBusinessRoot
 * 3. The first time, Google will ask for permissions - click "Review Permissions"
 * 4. Sign in and click "Allow" to let the script read your Drive
 * 5. Wait for the script to complete (check the Execution log)
 * 6. Find the report sheet in your Google Drive: "OutsideBusinessRoot_LargeAssets"
 *
 * ====================================================================
 */

/**
 * Main function - Run this to scan your Drive
 */
function scanForLargeVideosOutsideBusinessRoot() {
  Logger.log("=== Starting Large Asset Scan ===");
  Logger.log("Configuration:");
  Logger.log("  - Business Root Folder ID: " + BUSINESS_ROOT_FOLDER_ID);
  Logger.log("  - Size Threshold: " + SIZE_THRESHOLD_MB + " MB");
  Logger.log("  - Video Extensions: " + VIDEO_EXTENSIONS.join(", "));

  // Step 1: Validate that BUSINESS_ROOT folder exists
  if (BUSINESS_ROOT_FOLDER_ID === "PASTE_FOLDER_ID_HERE") {
    throw new Error("❌ ERROR: You need to set BUSINESS_ROOT_FOLDER_ID at the top of this script!");
  }

  let businessRootFolder;
  try {
    businessRootFolder = DriveApp.getFolderById(BUSINESS_ROOT_FOLDER_ID);
    Logger.log("✓ Business Root folder found: " + businessRootFolder.getName());
  } catch (e) {
    throw new Error("❌ ERROR: Cannot find folder with ID: " + BUSINESS_ROOT_FOLDER_ID + ". Please check the folder ID.");
  }

  // Step 2: Scan My Drive for large video files (excluding BUSINESS_ROOT)
  Logger.log("\n=== Scanning My Drive ===");
  const largeAssets = [];
  const currentUserEmail = Session.getActiveUser().getEmail();

  // Get all folders in My Drive (root level)
  const rootFolders = DriveApp.getRootFolder().getFolders();

  while (rootFolders.hasNext()) {
    const folder = rootFolders.next();

    // Skip the BUSINESS_ROOT folder entirely
    if (folder.getId() === BUSINESS_ROOT_FOLDER_ID) {
      Logger.log("⊘ Skipping BUSINESS_ROOT: " + folder.getName());
      continue;
    }

    // Recursively scan this folder
    Logger.log("→ Scanning folder: " + folder.getName());
    scanFolderRecursively(folder, largeAssets, currentUserEmail, "");
  }

  // Also scan files directly in My Drive root (not in any folder)
  Logger.log("→ Scanning root files in My Drive");
  scanFilesInFolder(DriveApp.getRootFolder(), largeAssets, currentUserEmail, "My Drive (root)");

  // Step 3: Create or update the report sheet
  Logger.log("\n=== Creating Report ===");
  Logger.log("Found " + largeAssets.length + " large video files outside BUSINESS_ROOT");

  createReportSheet(largeAssets);

  Logger.log("\n=== ✓ SCAN COMPLETE ===");
  Logger.log("Check your Google Drive for the sheet: " + REPORT_SHEET_NAME);
}

/**
 * Recursively scans a folder and its subfolders for large video files
 *
 * @param {Folder} folder - The folder to scan
 * @param {Array} results - Array to collect matching files
 * @param {String} currentUserEmail - Email of the current user
 * @param {String} parentPath - Path of parent folders
 */
function scanFolderRecursively(folder, results, currentUserEmail, parentPath) {
  const folderPath = parentPath + "/" + folder.getName();

  // Check if this folder is inside BUSINESS_ROOT
  if (isInsideBusinessRoot(folder)) {
    Logger.log("  ⊘ Skipping (inside BUSINESS_ROOT): " + folderPath);
    return;
  }

  // Scan files in this folder
  scanFilesInFolder(folder, results, currentUserEmail, folderPath);

  // Recursively scan subfolders
  const subfolders = folder.getFolders();
  while (subfolders.hasNext()) {
    const subfolder = subfolders.next();
    scanFolderRecursively(subfolder, results, currentUserEmail, folderPath);
  }
}

/**
 * Scans files in a specific folder (non-recursive)
 *
 * @param {Folder} folder - The folder to scan
 * @param {Array} results - Array to collect matching files
 * @param {String} currentUserEmail - Email of the current user
 * @param {String} folderPath - Path to this folder
 */
function scanFilesInFolder(folder, results, currentUserEmail, folderPath) {
  const files = folder.getFiles();

  while (files.hasNext()) {
    const file = files.next();
    const fileName = file.getName();
    const fileSize = file.getSize();
    const fileSizeMB = fileSize / (1024 * 1024);

    // Check if file meets our criteria
    const extension = getFileExtension(fileName);
    const isVideo = VIDEO_EXTENSIONS.includes(extension.toLowerCase());
    const isLarge = fileSizeMB >= SIZE_THRESHOLD_MB;

    if (isVideo && isLarge) {
      Logger.log("  ✓ Found: " + fileName + " (" + fileSizeMB.toFixed(2) + " MB)");

      // Gather file information
      const fileInfo = {
        fileId: file.getId(),
        fileName: fileName,
        extension: extension,
        sizeMB: fileSizeMB,
        sizeGB: fileSizeMB / 1024,
        mimeType: file.getMimeType(),
        ownerEmail: getOwnerEmail(file),
        shared: isFileShared(file),
        parentPath: folderPath,
        recommendedAction: determineRecommendedAction(file, currentUserEmail),
        notes: generateNotes(file, currentUserEmail)
      };

      results.push(fileInfo);
    }
  }
}

/**
 * Checks if a folder is inside the BUSINESS_ROOT folder
 *
 * @param {Folder} folder - The folder to check
 * @return {Boolean} - True if inside BUSINESS_ROOT
 */
function isInsideBusinessRoot(folder) {
  let currentFolder = folder;

  // Walk up the folder tree to check if we're inside BUSINESS_ROOT
  while (true) {
    const parents = currentFolder.getParents();

    if (!parents.hasNext()) {
      // Reached the root, not inside BUSINESS_ROOT
      return false;
    }

    const parent = parents.next();

    if (parent.getId() === BUSINESS_ROOT_FOLDER_ID) {
      // Found BUSINESS_ROOT in the parent chain
      return true;
    }

    currentFolder = parent;
  }
}

/**
 * Gets the file extension from a filename
 *
 * @param {String} fileName - The file name
 * @return {String} - The extension (e.g., "mp4")
 */
function getFileExtension(fileName) {
  const parts = fileName.split(".");
  if (parts.length > 1) {
    return parts[parts.length - 1];
  }
  return "";
}

/**
 * Gets the owner email of a file (if available)
 *
 * @param {File} file - The file
 * @return {String} - Owner email or "Unknown"
 */
function getOwnerEmail(file) {
  try {
    const owner = file.getOwner();
    if (owner) {
      return owner.getEmail();
    }
  } catch (e) {
    // Owner information not available
  }
  return "Unknown";
}

/**
 * Checks if a file is shared with others
 *
 * @param {File} file - The file
 * @return {Boolean} - True if shared
 */
function isFileShared(file) {
  try {
    // A file is shared if it has viewers or editors beyond the owner
    const viewers = file.getViewers();
    const editors = file.getEditors();
    return (viewers.length > 0 || editors.length > 1); // Editors includes owner
  } catch (e) {
    return false;
  }
}

/**
 * Determines the recommended action for a file
 *
 * @param {File} file - The file
 * @param {String} currentUserEmail - Email of the current user
 * @return {String} - Recommended action
 */
function determineRecommendedAction(file, currentUserEmail) {
  const ownerEmail = getOwnerEmail(file);
  const isShared = isFileShared(file);

  // If I own the file
  if (ownerEmail === currentUserEmail || ownerEmail.includes(currentUserEmail)) {
    return "copy_to_personal_then_delete";
  }

  // If file is shared but I don't own it
  if (isShared) {
    return "copy_then_remove_access";
  }

  // For all other cases
  return "manual_download_required";
}

/**
 * Generates helpful notes for a file
 *
 * @param {File} file - The file
 * @param {String} currentUserEmail - Email of the current user
 * @return {String} - Notes
 */
function generateNotes(file, currentUserEmail) {
  const ownerEmail = getOwnerEmail(file);
  const isShared = isFileShared(file);

  const notes = [];

  if (ownerEmail === currentUserEmail || ownerEmail.includes(currentUserEmail)) {
    notes.push("You own this file");
  } else if (ownerEmail !== "Unknown") {
    notes.push("Owned by: " + ownerEmail);
  } else {
    notes.push("Owner unknown");
  }

  if (isShared) {
    notes.push("Shared with others");
  } else {
    notes.push("Not shared");
  }

  return notes.join(" | ");
}

/**
 * Creates or updates the report Google Sheet
 *
 * @param {Array} largeAssets - Array of file information objects
 */
function createReportSheet(largeAssets) {
  // Try to find existing report sheet
  const existingSheets = DriveApp.getFilesByName(REPORT_SHEET_NAME);
  let spreadsheet;

  if (existingSheets.hasNext()) {
    // Open existing sheet
    const existingFile = existingSheets.next();
    spreadsheet = SpreadsheetApp.open(existingFile);
    Logger.log("Found existing report sheet, will overwrite data");
  } else {
    // Create new sheet
    spreadsheet = SpreadsheetApp.create(REPORT_SHEET_NAME);
    Logger.log("Created new report sheet: " + REPORT_SHEET_NAME);
  }

  const sheet = spreadsheet.getActiveSheet();

  // Clear existing content
  sheet.clear();

  // Set up headers
  const headers = [
    "File ID",
    "File Name",
    "Extension",
    "Size (MB)",
    "Size (GB)",
    "MIME Type",
    "Owner Email",
    "Shared",
    "Parent Path",
    "Recommended Action",
    "Notes",
    "Migration Status"
  ];

  sheet.appendRow(headers);

  // Format header row
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight("bold");
  headerRange.setBackground("#4285f4");
  headerRange.setFontColor("#ffffff");

  // Add data rows
  largeAssets.forEach(function(asset) {
    sheet.appendRow([
      asset.fileId,
      asset.fileName,
      asset.extension,
      asset.sizeMB.toFixed(2),
      asset.sizeGB.toFixed(2),
      asset.mimeType,
      asset.ownerEmail,
      asset.shared ? "Yes" : "No",
      asset.parentPath,
      asset.recommendedAction,
      asset.notes,
      "pending"  // Default migration status
    ]);
  });

  // Auto-resize columns for better readability
  for (let i = 1; i <= headers.length; i++) {
    sheet.autoResizeColumn(i);
  }

  // Freeze header row
  sheet.setFrozenRows(1);

  // Add a summary at the top
  sheet.insertRowBefore(1);
  sheet.getRange(1, 1).setValue("SCAN SUMMARY");
  sheet.getRange(1, 2).setValue("Total large video files found: " + largeAssets.length);
  sheet.getRange(1, 1, 1, 2).setFontWeight("bold").setBackground("#fbbc04");

  // Calculate total size
  const totalGB = largeAssets.reduce(function(sum, asset) {
    return sum + asset.sizeGB;
  }, 0);

  sheet.insertRowBefore(2);
  sheet.getRange(2, 1).setValue("Total Size");
  sheet.getRange(2, 2).setValue(totalGB.toFixed(2) + " GB");
  sheet.getRange(2, 1, 1, 2).setFontWeight("bold").setBackground("#fbbc04");

  // Add timestamp
  sheet.insertRowBefore(3);
  sheet.getRange(3, 1).setValue("Scan Date");
  sheet.getRange(3, 2).setValue(new Date().toString());
  sheet.getRange(3, 1, 1, 2).setFontWeight("bold").setBackground("#fbbc04");

  // Add blank row before headers
  sheet.insertRowBefore(4);

  Logger.log("✓ Report created successfully");
  Logger.log("  Total files: " + largeAssets.length);
  Logger.log("  Total size: " + totalGB.toFixed(2) + " GB");
  Logger.log("  Sheet URL: " + spreadsheet.getUrl());
}

/**
 * ====================================================================
 * MIGRATION BATCH GENERATOR
 * ====================================================================
 *
 * Run this AFTER you've run the initial scan to create organized batches
 * of files to migrate. This makes the migration process more manageable.
 *
 * ====================================================================
 */

/**
 * Generates migration batches from the scan results
 *
 * This function:
 * 1. Reads the scan results from "OutsideBusinessRoot_LargeAssets"
 * 2. Filters for files that can be migrated (not manual_download_required)
 * 3. Sorts by size (largest first) to free up space quickly
 * 4. Groups files into batches of 5
 * 5. Creates a new sheet "OutsideBusinessRoot_MigrationBatches"
 *
 * IMPORTANT: This is READ-ONLY - it does NOT move, copy, or delete files
 */
function generateMigrationBatches() {
  Logger.log("=== Starting Migration Batch Generation ===");

  // Step 1: Find the scan results sheet
  Logger.log("Looking for scan results sheet: " + REPORT_SHEET_NAME);
  const scanSheetFiles = DriveApp.getFilesByName(REPORT_SHEET_NAME);

  if (!scanSheetFiles.hasNext()) {
    throw new Error("❌ ERROR: Cannot find sheet '" + REPORT_SHEET_NAME + "'. Please run scanForLargeVideosOutsideBusinessRoot() first!");
  }

  const scanSheetFile = scanSheetFiles.next();
  const scanSpreadsheet = SpreadsheetApp.open(scanSheetFile);
  const scanSheet = scanSpreadsheet.getActiveSheet();

  Logger.log("✓ Found scan results sheet");

  // Step 2: Read all data from the scan sheet
  const dataRange = scanSheet.getDataRange();
  const allData = dataRange.getValues();

  // Find header row (skip summary rows)
  let headerRowIndex = -1;
  for (let i = 0; i < allData.length; i++) {
    if (allData[i][0] === "File ID") {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    throw new Error("❌ ERROR: Cannot find header row in scan results sheet");
  }

  const headers = allData[headerRowIndex];
  Logger.log("✓ Found headers at row " + (headerRowIndex + 1));

  // Find column indices
  const fileIdCol = headers.indexOf("File ID");
  const fileNameCol = headers.indexOf("File Name");
  const sizeGBCol = headers.indexOf("Size (GB)");
  const recommendedActionCol = headers.indexOf("Recommended Action");
  const migrationStatusCol = headers.indexOf("Migration Status");

  if (fileIdCol === -1 || fileNameCol === -1 || sizeGBCol === -1 || recommendedActionCol === -1) {
    throw new Error("❌ ERROR: Missing required columns in scan results sheet");
  }

  // Step 3: Filter and collect eligible files
  Logger.log("\n=== Filtering Files for Migration ===");
  const eligibleFiles = [];

  for (let i = headerRowIndex + 1; i < allData.length; i++) {
    const row = allData[i];

    // Skip empty rows
    if (!row[fileIdCol]) {
      continue;
    }

    const recommendedAction = row[recommendedActionCol];
    const migrationStatus = migrationStatusCol !== -1 ? row[migrationStatusCol] : "";

    // Filter criteria:
    // 1. NOT manual_download_required
    // 2. Migration status is empty or "pending"
    if (recommendedAction !== "manual_download_required" &&
        (migrationStatus === "" || migrationStatus === "pending")) {
      eligibleFiles.push({
        fileId: row[fileIdCol],
        fileName: row[fileNameCol],
        sizeGB: parseFloat(row[sizeGBCol]),
        recommendedAction: recommendedAction,
        migrationStatus: migrationStatus || "pending"
      });
    }
  }

  Logger.log("✓ Found " + eligibleFiles.length + " eligible files for migration");

  if (eligibleFiles.length === 0) {
    Logger.log("⚠ No files to migrate. Either all files require manual download or all are already migrated.");
    return;
  }

  // Step 4: Sort by size (largest first)
  Logger.log("Sorting files by size (largest first)...");
  eligibleFiles.sort(function(a, b) {
    return b.sizeGB - a.sizeGB;  // Descending order
  });

  // Step 5: Create batches
  Logger.log("\n=== Creating Batches ===");
  const batches = [];
  let currentBatchId = 1;

  for (let i = 0; i < eligibleFiles.length; i += BATCH_SIZE) {
    const batchFiles = eligibleFiles.slice(i, i + BATCH_SIZE);
    batchFiles.forEach(function(file) {
      batches.push({
        batchId: currentBatchId,
        fileName: file.fileName,
        sizeGB: file.sizeGB,
        recommendedAction: file.recommendedAction,
        fileLink: "https://drive.google.com/file/d/" + file.fileId + "/view",
        migrationStatus: file.migrationStatus
      });
    });
    currentBatchId++;
  }

  Logger.log("✓ Created " + (currentBatchId - 1) + " batches with " + BATCH_SIZE + " files each (last batch may have fewer)");

  // Step 6: Create or update the batch sheet
  Logger.log("\n=== Creating Batch Sheet ===");
  createBatchSheet(batches);

  Logger.log("\n=== ✓ BATCH GENERATION COMPLETE ===");
  Logger.log("Check your Google Drive for the sheet: " + BATCH_SHEET_NAME);
  Logger.log("Total files in batches: " + eligibleFiles.length);
  Logger.log("Total batches: " + (currentBatchId - 1));
}

/**
 * Creates or updates the migration batch Google Sheet
 *
 * @param {Array} batches - Array of batch objects
 */
function createBatchSheet(batches) {
  // Try to find existing batch sheet
  const existingSheets = DriveApp.getFilesByName(BATCH_SHEET_NAME);
  let spreadsheet;

  if (existingSheets.hasNext()) {
    // Open existing sheet
    const existingFile = existingSheets.next();
    spreadsheet = SpreadsheetApp.open(existingFile);
    Logger.log("Found existing batch sheet, will overwrite data");
  } else {
    // Create new sheet
    spreadsheet = SpreadsheetApp.create(BATCH_SHEET_NAME);
    Logger.log("Created new batch sheet: " + BATCH_SHEET_NAME);
  }

  const sheet = spreadsheet.getActiveSheet();

  // Clear existing content
  sheet.clear();

  // Set up headers
  const headers = [
    "Batch ID",
    "File Name",
    "Size (GB)",
    "Recommended Action",
    "File Link",
    "Migration Status"
  ];

  sheet.appendRow(headers);

  // Format header row
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight("bold");
  headerRange.setBackground("#34a853");  // Green color for batch sheet
  headerRange.setFontColor("#ffffff");

  // Add data rows
  let currentBatchId = null;
  batches.forEach(function(batch) {
    const row = [
      batch.batchId,
      batch.fileName,
      batch.sizeGB.toFixed(2),
      batch.recommendedAction,
      batch.fileLink,
      batch.migrationStatus
    ];

    sheet.appendRow(row);

    // Highlight the start of each new batch
    if (currentBatchId !== batch.batchId) {
      const rowIndex = sheet.getLastRow();
      const batchIdCell = sheet.getRange(rowIndex, 1);
      batchIdCell.setBackground("#d9ead3");  // Light green for batch start
      batchIdCell.setFontWeight("bold");
      currentBatchId = batch.batchId;
    }
  });

  // Auto-resize columns for better readability
  for (let i = 1; i <= headers.length; i++) {
    sheet.autoResizeColumn(i);
  }

  // Freeze header row
  sheet.setFrozenRows(1);

  // Add a summary at the top
  sheet.insertRowBefore(1);
  sheet.getRange(1, 1).setValue("MIGRATION BATCHES");
  const totalBatches = batches.length > 0 ? batches[batches.length - 1].batchId : 0;
  sheet.getRange(1, 2).setValue("Total batches: " + totalBatches + " | Files per batch: " + BATCH_SIZE);
  sheet.getRange(1, 1, 1, 2).setFontWeight("bold").setBackground("#34a853").setFontColor("#ffffff");

  // Calculate total size in batches
  const totalGB = batches.reduce(function(sum, batch) {
    return sum + batch.sizeGB;
  }, 0);

  sheet.insertRowBefore(2);
  sheet.getRange(2, 1).setValue("Total Size to Migrate");
  sheet.getRange(2, 2).setValue(totalGB.toFixed(2) + " GB");
  sheet.getRange(2, 1, 1, 2).setFontWeight("bold").setBackground("#34a853").setFontColor("#ffffff");

  // Add timestamp
  sheet.insertRowBefore(3);
  sheet.getRange(3, 1).setValue("Generated");
  sheet.getRange(3, 2).setValue(new Date().toString());
  sheet.getRange(3, 1, 1, 2).setFontWeight("bold").setBackground("#34a853").setFontColor("#ffffff");

  // Add blank row before headers
  sheet.insertRowBefore(4);

  // Add instructions row
  sheet.insertRowBefore(5);
  sheet.getRange(5, 1).setValue("INSTRUCTIONS");
  sheet.getRange(5, 2).setValue("Work through batches one at a time. Update Migration Status to 'completed' when done. Click File Link to open each file.");
  sheet.getRange(5, 1, 1, 6).setBackground("#fff2cc").setFontStyle("italic");

  Logger.log("✓ Batch sheet created successfully");
  Logger.log("  Total batches: " + totalBatches);
  Logger.log("  Total files: " + batches.length);
  Logger.log("  Total size: " + totalGB.toFixed(2) + " GB");
  Logger.log("  Sheet URL: " + spreadsheet.getUrl());
}

/**
 * ====================================================================
 * BEGINNER TIPS FOR UNDERSTANDING THE CODE
 * ====================================================================
 *
 * 1. Functions: Reusable blocks of code that do specific tasks
 *    - scanForLargeVideosOutsideBusinessRoot() is the main function
 *    - Other functions are helpers that do smaller tasks
 *
 * 2. Logger.log(): Prints messages to the Execution log
 *    - View → Execution log to see what the script is doing
 *
 * 3. DriveApp: Google's built-in tool to work with Google Drive
 *    - DriveApp.getRootFolder() gets your "My Drive"
 *    - DriveApp.getFolderById() gets a specific folder
 *
 * 4. While loops: Repeat actions until there are no more items
 *    - Used to go through all files and folders
 *
 * 5. Arrays []: Lists that store multiple items
 *    - We use largeAssets[] to collect all the files we find
 *
 * ====================================================================
 * TROUBLESHOOTING
 * ====================================================================
 *
 * Problem: "Cannot find folder with ID..."
 * Solution: Double-check your BUSINESS_ROOT_FOLDER_ID at the top
 *
 * Problem: "You need to set BUSINESS_ROOT_FOLDER_ID..."
 * Solution: Replace "PASTE_FOLDER_ID_HERE" with your actual folder ID
 *
 * Problem: Script runs but finds 0 files
 * Solution: Check that:
 *   - Your video files are actually OUTSIDE BUSINESS_ROOT
 *   - Files are larger than SIZE_THRESHOLD_MB
 *   - Extensions match VIDEO_EXTENSIONS list
 *
 * Problem: Script times out
 * Solution: Google Apps Script has a 6-minute time limit. If you have
 *   many files, you may need to run multiple scans or increase the
 *   SIZE_THRESHOLD_MB to reduce the number of files checked.
 *
 * ====================================================================
 */
