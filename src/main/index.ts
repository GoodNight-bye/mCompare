import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  type MenuItemConstructorOptions
} from 'electron'
import path from 'node:path'
import { SshManager } from './ssh'
import { RecentStore } from './recent'
import { registerIpc } from './ipc'
import { isNewWindowLaunch, parseLaunch } from './launch'
import type { LaunchRequest } from '../shared/types'

interface WindowState {
  launchRequest: LaunchRequest
  rendererReady: boolean
  allowClose: boolean
  queuedLaunches: LaunchRequest[]
}

const windows = new Map<number, WindowState>()
let lastWindow: BrowserWindow | null = null
let ssh: SshManager | null = null
let pendingLaunches: LaunchRequest[] = []

function parseOptions(): { appPath: string; execPath: string } {
  return { appPath: app.getAppPath(), execPath: process.execPath }
}

function appIconPath(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'icon.png')
    : path.join(app.getAppPath(), 'build', 'icon.png')
}

function targetWindow(): BrowserWindow | null {
  const focused = BrowserWindow.getFocusedWindow()
  if (focused && !focused.isDestroyed()) return focused
  if (lastWindow && !lastWindow.isDestroyed()) return lastWindow
  return BrowserWindow.getAllWindows().find((win) => !win.isDestroyed()) ?? null
}

function sendLaunch(win: BrowserWindow, request: LaunchRequest): void {
  const state = windows.get(win.webContents.id)
  if (!state) return
  if (state.rendererReady && !win.webContents.isDestroyed()) {
    win.webContents.send('app:launch', request)
  } else {
    state.queuedLaunches.push(request)
  }
}

function createWindow(launchRequest: LaunchRequest = { kind: 'none', paths: [] }): BrowserWindow {
  const win = new BrowserWindow({
    width: 1500,
    height: 940,
    minWidth: 980,
    minHeight: 620,
    show: false,
    backgroundColor: '#111318',
    title: 'mCompare',
    icon: appIconPath(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })
  const webContentsId = win.webContents.id
  const state: WindowState = {
    launchRequest,
    rendererReady: false,
    allowClose: false,
    queuedLaunches: pendingLaunches.splice(0)
  }
  windows.set(webContentsId, state)
  lastWindow = win

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) win.show()
  })
  win.on('focus', () => {
    lastWindow = win
  })
  win.on('close', (event) => {
    if (state.allowClose || !state.rendererReady) return
    if (win.webContents.isDestroyed()) return
    event.preventDefault()
    win.webContents.send('app:close-request')
  })
  win.on('closed', () => {
    windows.delete(webContentsId)
    if (lastWindow === win) lastWindow = null
  })

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  // A crashed/hung renderer must not leave an unclosable window.
  win.webContents.on('render-process-gone', () => {
    state.rendererReady = false
    state.allowClose = true
  })
  win.webContents.on('unresponsive', () => {
    state.allowClose = true
  })
  win.on('responsive', () => {
    if (state.rendererReady) state.allowClose = false
  })

  // Native edit menu for path/filter inputs. Monaco manages its own context menu.
  win.webContents.on('context-menu', (_event, params) => {
    if (!params.isEditable) return
    void win.webContents
      .executeJavaScript(
        `(() => {
          const el = document.elementFromPoint(${params.x}, ${params.y});
          return Boolean(el && el.closest('.monaco-editor'));
        })()`
      )
      .then((isMonaco: boolean) => {
        if (isMonaco || win.isDestroyed()) return
        const flags = params.editFlags
        const template: MenuItemConstructorOptions[] = [
          { label: '撤销', role: 'undo', enabled: flags.canUndo },
          { label: '重做', role: 'redo', enabled: flags.canRedo },
          { type: 'separator' },
          { label: '剪切', role: 'cut', enabled: flags.canCut },
          { label: '复制', role: 'copy', enabled: flags.canCopy },
          { label: '粘贴', role: 'paste', enabled: flags.canPaste },
          { type: 'separator' },
          { label: '全选', role: 'selectAll' }
        ]
        Menu.buildFromTemplate(template).popup({ window: win })
      })
      .catch(() => undefined)
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
  return win
}

function setupJumpList(): void {
  if (process.platform !== 'win32') return
  // The portable bootstrapper locks its temp extraction directory, so a
  // second launch would wait instead of forwarding arguments. Jump-list tasks
  // are therefore only registered for installed/unpacked builds.
  if (!app.isPackaged || process.env['PORTABLE_EXECUTABLE_FILE']) return
  const program = process.execPath
  const args = (flags: string): string => flags
  app.setUserTasks([
    {
      program,
      arguments: args('--new-window'),
      title: '新建窗口',
      description: '打开一个新的 mCompare 窗口',
      iconPath: program,
      iconIndex: 0
    },
    {
      program,
      arguments: args('--new-window --new-file'),
      title: '新建文件对比',
      description: '在新窗口中开始文件对比',
      iconPath: program,
      iconIndex: 0
    },
    {
      program,
      arguments: args('--new-window --new-folder'),
      title: '新建文件夹对比',
      description: '在新窗口中开始文件夹对比',
      iconPath: program,
      iconIndex: 0
    }
  ])
}

const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    const request = parseLaunch(argv, parseOptions())
    const newWindow = isNewWindowLaunch(argv)

    if (!app.isReady()) {
      if (request.kind !== 'none') pendingLaunches.push(request)
      return
    }
    if (newWindow) {
      createWindow(request)
      return
    }
    const target = targetWindow()
    if (!target) {
      if (request.kind !== 'none') pendingLaunches.push(request)
      return
    }
    if (request.kind !== 'none') sendLaunch(target, request)
    if (target.isMinimized()) target.restore()
    target.show()
    target.focus()
  })

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId('com.mcompare.app')
      setupJumpList()
    }

    ssh = new SshManager()
    const recent = new RecentStore()
    registerIpc({
      ssh,
      recent,
      getWindow: (sender) => {
        const win = BrowserWindow.fromWebContents(sender)
        return win && !win.isDestroyed() ? win : null
      },
      getLaunchRequest: (sender) =>
        windows.get(sender.id)?.launchRequest ?? { kind: 'none', paths: [] }
    })

    ipcMain.on('app:renderer-ready', (event) => {
      const state = windows.get(event.sender.id)
      if (!state) return
      state.rendererReady = true
      const win = BrowserWindow.fromWebContents(event.sender)
      if (!win || win.isDestroyed() || win.webContents.isDestroyed()) return
      for (const request of state.queuedLaunches.splice(0)) {
        win.webContents.send('app:launch', request)
      }
    })

    ipcMain.on('app:close-window', (event) => {
      const state = windows.get(event.sender.id)
      const win = BrowserWindow.fromWebContents(event.sender)
      if (!state || !win || win.isDestroyed()) return
      state.allowClose = true
      win.close()
    })

    ipcMain.on('app:new-window', () => {
      if (app.isReady()) createWindow()
    })

    Menu.setApplicationMenu(null)
    createWindow(parseLaunch(process.argv, parseOptions()))

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    app.quit()
  })

  app.on('before-quit', () => {
    ssh?.disconnectAll()
  })
}
