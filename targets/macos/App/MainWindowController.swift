import Cocoa
import UniformTypeIdentifiers
import WebKit

final class MacGameViewController: NSViewController, WKNavigationDelegate, WKUIDelegate {
  private var webView: WKWebView?
  private let schemeHandler = BundleSchemeHandler()
  private var localServer: LocalBundleHTTPServer?
  private var watchdogWorkItem: DispatchWorkItem?
  private var didUseInlinedFallback = false
  private var hasStartedInitialLoad = false
  private var webContentTerminationCount = 0
  private var activeObserver: NSObjectProtocol?

  private let loadingContainer = NSView()
  private let loadingSpinner = NSProgressIndicator()
  private let loadingTitleLabel = NSTextField(labelWithString: "Generation Zukunft")
  private let loadingStatusLabel = NSTextField(wrappingLabelWithString: "Simulation wird vorbereitet...")
  private let retryButton = NSButton(title: "Erneut laden", target: nil, action: nil)

  deinit {
    watchdogWorkItem?.cancel()
    if let observer = activeObserver {
      NotificationCenter.default.removeObserver(observer)
    }
    webView?.configuration.userContentController.removeScriptMessageHandler(forName: HapticBridge.handlerName)
    localServer?.stop()
  }

  override func loadView() {
    let rootView = NSView(frame: NSRect(x: 0, y: 0, width: 1280, height: 820))
    rootView.wantsLayer = true
    rootView.layer?.backgroundColor = NSColor.black.cgColor
    rootView.autoresizingMask = [.width, .height]
    self.view = rootView
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    setupNativeOverlayUI()

    activeObserver = NotificationCenter.default.addObserver(
      forName: NSApplication.didBecomeActiveNotification,
      object: nil,
      queue: .main
    ) { [weak self] _ in
      self?.handleDidBecomeActive()
    }
  }

  override func viewDidAppear() {
    super.viewDidAppear()
    startBootIfNeeded()
  }

  func startBootIfNeeded() {
    guard !hasStartedInitialLoad else { return }
    hasStartedInitialLoad = true
    DispatchQueue.main.async { [weak self] in
      self?.initializeWebViewAndLoad()
    }
  }

  @objc func reloadSimulationFromMenu() {
    webContentTerminationCount = 0
    showNativeStatus(message: "Simulation wird neu geladen...", showRetry: false)
    loadApp()
  }

  @objc func exportScoreHistoryFromMenu() {
    guard let webView else {
      presentInfoAlert(
        title: "Export nicht verfuegbar",
        message: "Die Simulation ist noch nicht initialisiert."
      )
      return
    }

    webView.evaluateJavaScript("window.localStorage.getItem('gz_score_history_v1') || '[]'") { [weak self] result, error in
      guard let self else { return }
      if let error {
        self.presentInfoAlert(
          title: "Export fehlgeschlagen",
          message: "Verlauf konnte nicht gelesen werden: \(error.localizedDescription)"
        )
        return
      }

      let rawJson = (result as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "[]"
      guard rawJson != "[]" && !rawJson.isEmpty else {
        self.presentInfoAlert(
          title: "Noch keine Spielstaende",
          message: "Schliesse zuerst mindestens ein Simulationsjahr ab, um Ergebnisse exportieren zu koennen."
        )
        return
      }

      let panel = NSSavePanel()
      panel.title = "Simulations-Verlauf exportieren"
      panel.nameFieldStringValue = "GenerationZukunft_Verlauf.json"
      if #available(macOS 11.0, *) {
        panel.allowedContentTypes = [.json]
      } else {
        panel.allowedFileTypes = ["json"]
      }

      let completion: (NSApplication.ModalResponse) -> Void = { response in
        guard response == .OK, let url = panel.url else { return }
        do {
          try rawJson.write(to: url, atomically: true, encoding: .utf8)
        } catch {
          self.presentInfoAlert(
            title: "Speichern fehlgeschlagen",
            message: error.localizedDescription
          )
        }
      }

      if let window = self.view.window {
        panel.beginSheetModal(for: window, completionHandler: completion)
      } else {
        completion(panel.runModal())
      }
    }
  }

  private func presentInfoAlert(title: String, message: String) {
    let alert = NSAlert()
    alert.messageText = title
    alert.informativeText = message
    alert.alertStyle = .informational
    alert.addButton(withTitle: "OK")
    if let window = view.window {
      alert.beginSheetModal(for: window)
    } else {
      alert.runModal()
    }
  }

  private func setupNativeOverlayUI() {
    loadingContainer.translatesAutoresizingMaskIntoConstraints = false
    loadingContainer.wantsLayer = true
    loadingContainer.layer?.backgroundColor = NSColor.black.cgColor

    let card = NSView()
    card.translatesAutoresizingMaskIntoConstraints = false
    card.wantsLayer = true
    card.layer?.backgroundColor = NSColor(srgbRed: 0.086, green: 0.086, blue: 0.09, alpha: 1.0).cgColor
    card.layer?.cornerRadius = 16
    card.layer?.borderWidth = 1
    card.layer?.borderColor = NSColor(white: 1.0, alpha: 0.12).cgColor

    let stack = NSStackView()
    stack.translatesAutoresizingMaskIntoConstraints = false
    stack.orientation = .vertical
    stack.alignment = .centerX
    stack.spacing = 12

    loadingSpinner.style = .spinning
    loadingSpinner.controlSize = .regular
    loadingSpinner.isDisplayedWhenStopped = false
    loadingSpinner.appearance = NSAppearance(named: .darkAqua)
    loadingSpinner.startAnimation(nil)

    loadingTitleLabel.font = NSFont.systemFont(ofSize: 22, weight: .bold)
    loadingTitleLabel.textColor = NSColor(srgbRed: 0.96, green: 0.96, blue: 0.97, alpha: 1.0)
    loadingTitleLabel.alignment = .center

    loadingStatusLabel.font = NSFont.systemFont(ofSize: 14, weight: .regular)
    loadingStatusLabel.textColor = NSColor(srgbRed: 0.63, green: 0.63, blue: 0.66, alpha: 1.0)
    loadingStatusLabel.alignment = .center
    loadingStatusLabel.maximumNumberOfLines = 4
    loadingStatusLabel.preferredMaxLayoutWidth = 440

    retryButton.bezelStyle = .rounded
    retryButton.controlSize = .large
    retryButton.font = NSFont.systemFont(ofSize: 14, weight: .semibold)
    retryButton.contentTintColor = NSColor(srgbRed: 0.96, green: 0.62, blue: 0.04, alpha: 1.0)
    retryButton.target = self
    retryButton.action = #selector(handleRetryTapped)
    retryButton.isHidden = true

    stack.addArrangedSubview(loadingSpinner)
    stack.addArrangedSubview(loadingTitleLabel)
    stack.addArrangedSubview(loadingStatusLabel)
    stack.addArrangedSubview(retryButton)

    card.addSubview(stack)
    loadingContainer.addSubview(card)
    view.addSubview(loadingContainer)

    NSLayoutConstraint.activate([
      loadingContainer.topAnchor.constraint(equalTo: view.topAnchor),
      loadingContainer.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      loadingContainer.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      loadingContainer.trailingAnchor.constraint(equalTo: view.trailingAnchor),

      card.centerXAnchor.constraint(equalTo: loadingContainer.centerXAnchor),
      card.centerYAnchor.constraint(equalTo: loadingContainer.centerYAnchor),
      card.widthAnchor.constraint(lessThanOrEqualToConstant: 520),
      card.leadingAnchor.constraint(greaterThanOrEqualTo: loadingContainer.leadingAnchor, constant: 24),
      card.trailingAnchor.constraint(lessThanOrEqualTo: loadingContainer.trailingAnchor, constant: -24),

      stack.topAnchor.constraint(equalTo: card.topAnchor, constant: 28),
      stack.bottomAnchor.constraint(equalTo: card.bottomAnchor, constant: -28),
      stack.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 32),
      stack.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -32),
    ])
  }

  private func showNativeStatus(message: String, showRetry: Bool) {
    loadingSpinner.isHidden = showRetry
    if showRetry {
      loadingSpinner.stopAnimation(nil)
    } else {
      loadingSpinner.startAnimation(nil)
    }
    loadingStatusLabel.stringValue = message
    retryButton.isHidden = !showRetry
    loadingContainer.alphaValue = 1.0
    loadingContainer.isHidden = false
  }

  private func hideNativeOverlay() {
    guard !loadingContainer.isHidden else { return }
    NSAnimationContext.runAnimationGroup({ context in
      context.duration = 0.2
      loadingContainer.animator().alphaValue = 0.0
    }) { [weak self] in
      guard let self, self.loadingContainer.alphaValue == 0.0 else { return }
      self.loadingContainer.isHidden = true
      self.loadingSpinner.stopAnimation(nil)
    }
  }

  @objc private func handleRetryTapped() {
    reloadSimulationFromMenu()
  }

  private func initializeWebViewAndLoad() {
    if webView == nil {
      let config = BundleSchemeHandler.makeConfiguration(schemeHandler: schemeHandler)
      #if DEBUG
      config.preferences.setValue(true, forKey: "developerExtrasEnabled")
      #endif

      let wv = WKWebView(frame: view.bounds, configuration: config)
      wv.translatesAutoresizingMaskIntoConstraints = false
      wv.navigationDelegate = self
      wv.uiDelegate = self
      if #available(macOS 12.0, *) {
        wv.underPageBackgroundColor = NSColor.black
      }
      #if DEBUG
      if #available(macOS 13.3, *) {
        wv.isInspectable = true
      }
      #endif

      view.addSubview(wv, positioned: .below, relativeTo: loadingContainer)
      NSLayoutConstraint.activate([
        wv.topAnchor.constraint(equalTo: view.topAnchor),
        wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
        wv.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      ])
      self.webView = wv
    }

    loadApp()
  }

  private func handleDidBecomeActive() {
    guard webView != nil, !didUseInlinedFallback, let server = localServer else { return }
    if server.isHealthy {
      return
    }
    let previousPort = server.port
    DispatchQueue.global(qos: .userInitiated).async { [weak self] in
      let url = server.restartIfNeeded()
      DispatchQueue.main.async {
        guard let self, let webView = self.webView else { return }
        if let url, server.port != previousPort {
          webView.load(URLRequest(url: url))
          self.scheduleReadinessWatchdog(delaySeconds: 3.5)
        } else {
          self.verifyRootMounted(allowFallbackRetry: true, reportFailureIfEmpty: false)
        }
      }
    }
  }

  private func loadApp() {
    didUseInlinedFallback = false
    watchdogWorkItem?.cancel()

    guard let webRoot = schemeHandler.webRootURL, schemeHandler.hasBundledApp else {
      NSLog("[GenerationZukunft] macOS WebBundle fehlt im App-Bundle.")
      showNativeStatus(
        message: "Das lokale Spielpaket (WebBundle) wurde im macOS App-Bundle nicht gefunden.",
        showRetry: true
      )
      return
    }
    NSLog("[GenerationZukunft] macOS WebRoot gefunden: %@", webRoot.path)

    if localServer == nil {
      localServer = LocalBundleHTTPServer(rootURL: webRoot)
    }

    let server = localServer
    DispatchQueue.global(qos: .userInitiated).async { [weak self] in
      let url = server?.restartIfNeeded()
      DispatchQueue.main.async {
        guard let self, let webView = self.webView else { return }
        if let url {
          NSLog("[GenerationZukunft] Lade URL ueber lokalen Server: %@", url.absoluteString)
          webView.load(URLRequest(url: url))
          self.scheduleReadinessWatchdog(delaySeconds: 3.5)
        } else {
          NSLog("[GenerationZukunft] Lokaler HTTP-Server konnte nicht gestartet werden -> Inline-Fallback.")
          self.loadInlinedFallback(reasonPrefix: "Lokaler HTTP-Server konnte nicht gestartet werden")
        }
      }
    }
  }

  private func loadInlinedFallback(reasonPrefix: String? = nil) {
    watchdogWorkItem?.cancel()
    guard let webView else { return }
    guard !didUseInlinedFallback else {
      let msg = reasonPrefix ?? "Die Simulation konnte auf diesem Mac nicht initialisiert werden."
      showNativeStatus(message: msg, showRetry: true)
      return
    }
    didUseInlinedFallback = true
    showNativeStatus(message: "Offline-Modus wird aktiviert...", showRetry: false)

    if let webRoot = schemeHandler.webRootURL,
       let inlinedHTML = BundleSchemeHandler.buildInlinedAppHTML(webRoot: webRoot) {
      webView.loadHTMLString(inlinedHTML, baseURL: BundleSchemeHandler.entryURL)
      scheduleReadinessWatchdog(delaySeconds: 3.0)
    } else {
      webView.load(URLRequest(url: BundleSchemeHandler.entryURL))
      scheduleReadinessWatchdog(delaySeconds: 3.0)
    }
  }

  private func scheduleReadinessWatchdog(delaySeconds: TimeInterval) {
    watchdogWorkItem?.cancel()
    let item = DispatchWorkItem { [weak self] in
      self?.verifyRootMounted(allowFallbackRetry: true, reportFailureIfEmpty: true)
    }
    watchdogWorkItem = item
    DispatchQueue.main.asyncAfter(deadline: .now() + delaySeconds, execute: item)
  }

  private func verifyRootMounted(allowFallbackRetry: Bool, reportFailureIfEmpty: Bool) {
    guard let webView else { return }
    let probeJS = """
    (function() {
      var r = document.getElementById('root');
      var count = r ? r.childElementCount : -1;
      var logs = (window.__EARLY_LOGS__ || []).map(function(l) { return l.level + ': ' + l.message; }).join(' | ');
      return count + '::' + window.location.href + '::' + logs;
    })()
    """
    webView.evaluateJavaScript(probeJS) { [weak self] result, error in
      guard let self else { return }

      if let error {
        if allowFallbackRetry && !self.didUseInlinedFallback {
          self.loadInlinedFallback(reasonPrefix: "WebView-Pruefung fehlgeschlagen: \(error.localizedDescription)")
        } else if reportFailureIfEmpty {
          self.showNativeStatus(
            message: "WebView-Initialisierung fehlgeschlagen: \(error.localizedDescription)",
            showRetry: true
          )
        }
        return
      }

      guard let text = result as? String else {
        if allowFallbackRetry && !self.didUseInlinedFallback {
          self.loadInlinedFallback()
        }
        return
      }

      let parts = text.components(separatedBy: "::")
      let count = Int(parts.first ?? "-1") ?? -1
      let details = parts.count >= 3 ? parts.dropFirst(2).joined(separator: "::") : ""

      if count > 0 {
        NSLog("[GenerationZukunft] macOS Root gemountet (childElementCount=%d).", count)
        self.watchdogWorkItem?.cancel()
        self.hideNativeOverlay()
      } else {
        if allowFallbackRetry && !self.didUseInlinedFallback {
          self.loadInlinedFallback(reasonPrefix: details)
        } else if reportFailureIfEmpty {
          let msg = details.isEmpty
            ? "Die Simulation konnte nicht initialisiert werden (leerer Root-Container)."
            : "Startfehler: \(details)"
          NSLog("[GenerationZukunft] macOS Root leer: %@", msg)
          self.showNativeStatus(message: msg, showRetry: true)
        }
      }
    }
  }

  func webView(
    _ webView: WKWebView,
    createWebViewWith configuration: WKWebViewConfiguration,
    for navigationAction: WKNavigationAction,
    windowFeatures: WKWindowFeatures
  ) -> WKWebView? {
    if navigationAction.targetFrame == nil, let url = navigationAction.request.url {
      if url.scheme == "http" || url.scheme == "https",
         url.host != "127.0.0.1",
         url.host != "localhost" {
        NSWorkspace.shared.open(url)
      } else {
        webView.load(URLRequest(url: url))
      }
    }
    return nil
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak self] in
      self?.verifyRootMounted(allowFallbackRetry: false, reportFailureIfEmpty: false)
    }
    scheduleReadinessWatchdog(delaySeconds: 2.5)
  }

  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
    handleNavigationFailure(error)
  }

  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
    handleNavigationFailure(error)
  }

  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    webContentTerminationCount += 1
    if webContentTerminationCount == 1 {
      loadInlinedFallback(reasonPrefix: "WebKit-Prozess wurde vom System neu gestartet")
    } else if webContentTerminationCount == 2 {
      webView.reload()
    } else {
      showNativeStatus(
        message: "Der macOS WebKit-Prozess wurde wiederholt beendet. Klicke auf 'Erneut laden'.",
        showRetry: true
      )
    }
  }

  private func handleNavigationFailure(_ error: Error) {
    let nsError = error as NSError
    if nsError.domain == NSURLErrorDomain && nsError.code == NSURLErrorCancelled {
      return
    }
    NSLog("[GenerationZukunft] macOS Navigationsfehler (%@ %ld): %@", nsError.domain, nsError.code, error.localizedDescription)
    if !didUseInlinedFallback {
      loadInlinedFallback(reasonPrefix: "Ladefehler: \(error.localizedDescription)")
    } else {
      showNativeStatus(message: "Ladefehler: \(error.localizedDescription)", showRetry: true)
    }
  }
}

final class MainWindow: NSWindow, NSToolbarDelegate {
  private enum ToolbarItemID {
    static let reload = NSToolbarItem.Identifier("reloadSimulation")
    static let exportHistory = NSToolbarItem.Identifier("exportScoreHistory")
  }

  override func awakeFromNib() {
    super.awakeFromNib()

    let windowFrame = (self.frame.width >= 400 && self.frame.height >= 300)
      ? self.frame
      : NSRect(x: 0, y: 0, width: 1280, height: 820)

    self.title = "Generation Zukunft - Renten-Simulation (econo=me)"
    self.styleMask.insert([.titled, .closable, .miniaturizable, .resizable])
    self.titlebarAppearsTransparent = true
    self.appearance = NSAppearance(named: .darkAqua)
    self.backgroundColor = NSColor.black
    self.isOpaque = true
    self.minSize = NSSize(width: 960, height: 640)

    let toolbar = NSToolbar(identifier: "GenerationZukunftMainToolbar")
    toolbar.delegate = self
    toolbar.displayMode = .iconOnly
    toolbar.allowsUserCustomization = false
    self.toolbar = toolbar
    if #available(macOS 11.0, *) {
      self.toolbarStyle = .unifiedCompact
    }

    let gameViewController = MacGameViewController()
    self.contentViewController = gameViewController
    self.setFrame(windowFrame, display: true)
    self.center()
  }

  func toolbarAllowedItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
    return [.flexibleSpace, ToolbarItemID.reload, ToolbarItemID.exportHistory]
  }

  func toolbarDefaultItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
    return [.flexibleSpace, ToolbarItemID.reload, ToolbarItemID.exportHistory]
  }

  func toolbar(
    _ toolbar: NSToolbar,
    itemForItemIdentifier itemIdentifier: NSToolbarItem.Identifier,
    willBeInsertedIntoToolbar flag: Bool
  ) -> NSToolbarItem? {
    let item = NSToolbarItem(itemIdentifier: itemIdentifier)
    if itemIdentifier == ToolbarItemID.reload {
      item.label = "Neu laden"
      item.toolTip = "Simulation neu laden (Cmd+R)"
      if #available(macOS 11.0, *) {
        item.image = NSImage(systemSymbolName: "arrow.clockwise", accessibilityDescription: "Neu laden")
      }
      item.target = nil
      item.action = #selector(AppDelegate.reloadSimulation(_:))
    } else if itemIdentifier == ToolbarItemID.exportHistory {
      item.label = "Verlauf exportieren"
      item.toolTip = "Spielstaende als JSON exportieren (Cmd+E)"
      if #available(macOS 11.0, *) {
        item.image = NSImage(systemSymbolName: "square.and.arrow.up", accessibilityDescription: "Verlauf exportieren")
      }
      item.target = nil
      item.action = #selector(AppDelegate.exportRunHistory(_:))
    } else {
      return nil
    }
    return item
  }
}
