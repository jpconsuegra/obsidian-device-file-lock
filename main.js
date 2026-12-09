const { Plugin, Notice, WorkspaceLeaf } = require('obsidian');

module.exports = class DeviceFileLockPlugin extends Plugin {
  async onload() {
    this.storageKey = 'device-file-lock-paths';
    const saved = this.app.loadLocalStorage(this.storageKey);
    this.lockedPaths = new Set(Array.isArray(saved) ? saved : []);

    const saveLocks = () => {
      this.app.saveLocalStorage(this.storageKey, [...this.lockedPaths]);
    };

    // 1. Intercept openFile BEFORE Obsidian renders or loads the file
    const plugin = this;
    this.originalOpenFile = WorkspaceLeaf.prototype.openFile;
    WorkspaceLeaf.prototype.openFile = async function (file, openState) {
      if (file && plugin.lockedPaths.has(file.path)) {
        new Notice(`🔒 "${file.name}" is locked on this device.`);
        return; // Aborts immediately — file never loads or renders
      }
      return plugin.originalOpenFile.call(this, file, openState);
    };

    // 2. Add Right-Click / Long-Press Context Menu option in File Explorer
    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        if (file.children) return;

        const isLocked = this.lockedPaths.has(file.path);
        menu.addItem((item) => {
          item
            .setTitle(isLocked ? '🔓 Unlock on this device' : '🔒 Lock on this device')
            .setIcon(isLocked ? 'unlock' : 'lock')
            .onClick(() => {
              if (isLocked) {
                this.lockedPaths.delete(file.path);
                new Notice(`Unlocked: ${file.name}`);
              } else {
                this.lockedPaths.add(file.path);
                new Notice(`Locked on this device: ${file.name}`);
              }
              saveLocks();
              this.refreshUI();
            });
        });
      })
    );

    // 3. Keep lock icons updated when files are renamed
    this.registerEvent(
      this.app.vault.on('rename', (file, oldPath) => {
        if (this.lockedPaths.has(oldPath)) {
          this.lockedPaths.delete(oldPath);
          this.lockedPaths.add(file.path);
          saveLocks();
          this.refreshUI();
        }
      })
    );

    // 4. Watch both the File Explorer and Quick Switcher modals
    this.app.workspace.onLayoutReady(() => {
      this.refreshUI();
      this.observer = new MutationObserver(() => this.refreshUI());
      this.observer.observe(document.body, { childList: true, subtree: true });
    });
  }

  refreshUI() {
    // Update File Explorer lock icons
    document.querySelectorAll('.nav-file-title').forEach((el) => {
      const path = el.getAttribute('data-path');
      if (path && this.lockedPaths.has(path)) {
        el.classList.add('is-device-locked');
      } else {
        el.classList.remove('is-device-locked');
      }
    });

    // Hide locked files inside the Quick Switcher modal
    document.querySelectorAll('.prompt .suggestion-item').forEach((item) => {
      const titleEl = item.querySelector('.suggestion-title');
      const noteEl = item.querySelector('.suggestion-note');
      if (!titleEl) return;

      const title = titleEl.textContent?.trim() || '';
      const folder = noteEl ? noteEl.textContent?.trim() : '';

      const isLocked = [...this.lockedPaths].some((lockedPath) => {
        const cleanPath = lockedPath.replace(/\.md$/, '');
        const expectedDisplay = folder ? `${folder}/${title}` : title;
        return cleanPath === expectedDisplay || lockedPath === expectedDisplay;
      });

      if (isLocked) {
        item.style.display = 'none';
      }
    });
  }

  onunload() {
    // Restore default openFile behavior when plugin is disabled
    if (this.originalOpenFile) {
      WorkspaceLeaf.prototype.openFile = this.originalOpenFile;
    }
    if (this.observer) this.observer.disconnect();
    document.querySelectorAll('.is-device-locked').forEach((el) => {
      el.classList.remove('is-device-locked');
    });
  }
};
