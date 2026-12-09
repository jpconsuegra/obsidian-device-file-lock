# Device File Lock for Obsidian

**Device File Lock** is an Obsidian plugin that lets you lock specific files on a **per-device basis** without passwords. Locked files display a `🔒` icon in the File Explorer, are hidden from the Quick Switcher (`Ctrl/Cmd + O`), and are blocked from opening on that specific device.

## Why Use This?
If you sync your vault across multiple devices (such as a PC, tablet, and phone), certain files—like complex **Excalidraw** canvases drawn with a stylus on a tablet—can break or re-render improperly if accidentally opened on a desktop screen. 

Because lock states are stored locally on each device (`app.saveLocalStorage`), locking a file on your PC keeps it completely untouched on your tablet and phone.

## Features
* **Per-Device Locking:** Lock files on your PC while keeping them unlocked on your tablet or phone (even when syncing `.obsidian`).
* **Visual Lock Indicator:** Displays a `🔒` icon and dims locked files in the File Explorer.
* **Instant Open Interception:** Prevents locked files from loading or rendering when clicked in the File Explorer or via internal `[[wiki-links]]`.
* **Quick Switcher Filtering:** Hides locked files from Quick Switcher (`Ctrl/Cmd + O`) suggestions.
* **Rename Tracking:** Automatically updates lock paths if a locked file is renamed or moved.
* **Cross-Platform:** Works on Windows, macOS, Linux, iOS, iPadOS, and Android.

## Usage
1. **Lock a file:** Right-click (or long-press on mobile/tablet) any file in the File Explorer and select **🔒 Lock on this device**.
2. **Unlock a file:** Right-click (or long-press) the locked file and select **🔓 Unlock on this device**.

## Installation

### Option 1: Using BRAT (Recommended for Auto-Updates)
1. Install the **BRAT** (Beta Reviewers Auto-update Tool) plugin from Obsidian's Community Plugins.
2. Open **Settings → BRAT → Add Beta Plugin**.
3. Paste the URL of this GitHub repository and click **Add Plugin**.
4. Enable **Device File Lock** under **Settings → Community plugins**.

### Option 2: Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](../../releases).
2. Create a folder named `device-file-lock` inside your vault's `.obsidian/plugins/` directory.
3. Place the three downloaded files inside `.obsidian/plugins/device-file-lock/`.
4. Reload plugins in Obsidian and enable **Device File Lock** under **Settings → Community plugins**.
