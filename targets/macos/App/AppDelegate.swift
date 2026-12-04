import Cocoa

@main
class AppDelegate: NSObject, NSApplicationDelegate {
  override init() {
    super.init()
  }

  func applicationDidFinishLaunching(_ notification: Notification) {
    if let icon = NSImage(named: "AppIcon") ?? NSImage(named: NSImage.applicationIconName) {
      NSApp.applicationIconImage = icon
    }
    NSApp.activate(ignoringOtherApps: true)
    NSApp.windows.forEach { window in
      window.makeKeyAndOrderFront(nil)
      if let vc = window.contentViewController as? MacGameViewController {
        vc.startBootIfNeeded()
      }
    }
  }

  @IBAction func reloadSimulation(_ sender: Any?) {
    activeGameViewController()?.reloadSimulationFromMenu()
  }

  @IBAction func exportRunHistory(_ sender: Any?) {
    activeGameViewController()?.exportScoreHistoryFromMenu()
  }

  private func activeGameViewController() -> MacGameViewController? {
    if let vc = NSApp.mainWindow?.contentViewController as? MacGameViewController {
      return vc
    }
    return NSApp.windows.compactMap { $0.contentViewController as? MacGameViewController }.first
  }

  func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
    if !flag {
      NSApp.windows.forEach { $0.makeKeyAndOrderFront(nil) }
    }
    return true
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
    return true
  }

  func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool {
    return true
  }
}
