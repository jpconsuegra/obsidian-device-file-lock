const { Plugin, Notice, WorkspaceLeaf } = require('obsidian');

module.exports = class DeviceFileLockPlugin extends Plugin {
  async onload() {
    this.isUnloaded = false;
    this.storageKey = 'device-file-lock-paths';
    const saved = this.app.loadLocalStorage(this.storageKey);
    this.lockedPaths = new Set(
      Array.isArray(saved) ? saved.filter((path) => typeof path === 'string') : []
    );
    this.refreshQueued = false;
    this.refreshFrame = null;

    const saveLocks = () => {
      this.app.saveLocalStorage(this.storageKey, [...this.lockedPaths]);
    };

    // 1. Intercept openFile BEFORE Obsidian renders or loads the file
    const plugin = this;
    this.originalOpenFile = WorkspaceLeaf.prototype.openFile;
    this.wrappedOpenFile = async function (file, openState) {
      if (file && plugin.lockedPaths.has(file.path)) {
        new Notice(`"${file.name}" is locked on this device.`);
        return Promise.resolve();
      }
      return plugin.originalOpenFile.call(this, file, openState);
    };
    WorkspaceLeaf.prototype.openFile = this.wrappedOpenFile;

    this.register(() => {
      if (this.originalOpenFile && WorkspaceLeaf.prototype.openFile === this.wrappedOpenFile) {
        WorkspaceLeaf.prototype.openFile = this.originalOpenFile;
      }
    });

    // 2. Add Right-Click / Long-Press Context Menu option in File Explorer
    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        if (file.children) return;

        const isLocked = this.lockedPaths.has(file.path);
        menu.addItem((item) => {
          item
            .setTitle(isLocked ? 'Unlock on this device' : 'Lock on this device')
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
              this.scheduleRefresh();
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
          this.scheduleRefresh();
        }
      })
    );

    // 4. Remove stale locks when files are deleted
    this.registerEvent(
      this.app.vault.on('delete', (file) => {
        if (this.lockedPaths.delete(file.path)) {
          saveLocks();
          this.scheduleRefresh();
        }
      })
    );

    // 5. Watch for virtualized File Explorer rows and Quick Switcher modals
    this.app.workspace.onLayoutReady(() => {
      if (this.isUnloaded) return;
      this.refreshUI();
      this.observer = new MutationObserver((mutations) => {
        if (this.isUnloaded) return;
        const hasRelevantChange = mutations.some((m) =>
          Array.from(m.addedNodes).some(
            (node) =>
              node instanceof HTMLElement &&
              (node.matches('.nav-file, .nav-file-title, .prompt, .suggestion-item') ||
                node.querySelector('.nav-file-title, .suggestion-item'))
          )
        );
        if (hasRelevantChange) {
          this.scheduleRefresh();
        }
      });
      this.observer.observe(document.body, { childList: true, subtree: true });
      this.register(() => this.observer?.disconnect());
    });
  }

  scheduleRefresh() {
    if (this.isUnloaded) return;
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    this.refreshFrame = requestAnimationFrame(() => {
      this.refreshQueued = false;
      this.refreshFrame = null;
      if (this.isUnloaded) return;
      this.refreshUI();
    });
  }

  refreshUI() {
    // Update File Explorer lock icons scoped to file-explorer leaves
    this.app.workspace.getLeavesOfType('file-explorer').forEach((leaf) => {
      leaf.view.containerEl.querySelectorAll('.nav-file-title').forEach((el) => {
        const path = el.getAttribute('data-path');
        el.classList.toggle('is-device-locked', Boolean(path && this.lockedPaths.has(path)));
      });
    });

    // Hide locked files inside the Quick Switcher modal via CSS class
    document.querySelectorAll('.prompt .suggestion-item').forEach((item) => {
      const titleEl = item.querySelector('.suggestion-title');
      const noteEl = item.querySelector('.suggestion-note');
      if (!titleEl) return;

      const title = titleEl.textContent?.trim() || '';
      const folder = noteEl ? noteEl.textContent?.trim().replace(/\/+$/, '') : '';
      const basePath = folder ? `${folder}/${title}` : title;
      const flairEl = item.querySelector('.suggestion-aux > .suggestion-flair');
      const extension =
        flairEl && !flairEl.querySelector('svg')
          ? flairEl.textContent?.trim() || 'md'
          : 'md';
      const candidatePath = basePath.toLowerCase().endsWith(`.${extension.toLowerCase()}`)
        ? basePath
        : `${basePath}.${extension}`;
      const file = this.app.vault.getFileByPath(candidatePath);

      const isLocked = Boolean(file && this.lockedPaths.has(file.path));

      item.classList.toggle('is-device-locked-hidden', isLocked);
    });
  }

  onunload() {
    this.isUnloaded = true;
    if (this.refreshFrame !== null) {
      cancelAnimationFrame(this.refreshFrame);
      this.refreshFrame = null;
    }
    if (this.originalOpenFile && WorkspaceLeaf.prototype.openFile === this.wrappedOpenFile) {
      WorkspaceLeaf.prototype.openFile = this.originalOpenFile;
    }
    if (this.observer) this.observer.disconnect();
    document.querySelectorAll('.is-device-locked').forEach((el) => {
      el.classList.remove('is-device-locked');
    });
    document.querySelectorAll('.is-device-locked-hidden').forEach((el) => {
      el.classList.remove('is-device-locked-hidden');
    });
  }
};