import Cocoa

#if canImport(FlutterMacOS)
import FlutterMacOS

@main
class AppDelegate: FlutterAppDelegate {
  override func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
    return true
  }

  override func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool {
    return true
  }
}
#else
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
#endif
