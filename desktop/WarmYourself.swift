import AppKit
import WebKit

final class FireView: WKWebView {
    private var audioEnabled = false
    private var audioChanging = false
    private var audioVolume = 50

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool {
        true
    }

    override func mouseDown(with event: NSEvent) {
        guard let window else { return }
        let start = window.convertPoint(toScreen: event.locationInWindow)
        let origin = window.frame.origin
        var dragging = false

        while let nextEvent = NSApp.nextEvent(
            matching: [.leftMouseDragged, .leftMouseUp],
            until: .distantFuture,
            inMode: .eventTracking,
            dequeue: true
        ) {
            if nextEvent.type == .leftMouseUp {
                if !dragging {
                    trigger("add-log")
                }
                break
            }

            let location = NSEvent.mouseLocation
            let dx = location.x - start.x
            let dy = location.y - start.y
            if dragging || hypot(dx, dy) >= 3 {
                dragging = true
                window.setFrameOrigin(NSPoint(x: origin.x + dx, y: origin.y + dy))
            }
        }
    }

    override func rightMouseDown(with event: NSEvent) {
        let menu = NSMenu()
        menu.autoenablesItems = false
        let sound = menu.addItem(withTitle: audioEnabled ? "Mute Fire Sounds" : "Enable Fire Sounds", action: #selector(toggleFireAudio(_:)), keyEquivalent: "")
        sound.target = self
        sound.state = audioEnabled ? .on : .off
        sound.isEnabled = !audioChanging
        let volumeMenu = NSMenu(title: "Fire Volume")
        for level in [0, 25, 50, 75, 100] {
            let item = volumeMenu.addItem(withTitle: "\(level)%", action: #selector(changeFireVolume(_:)), keyEquivalent: "")
            item.target = self
            item.tag = level
            item.state = audioVolume == level ? .on : .off
        }
        let volumeItem = menu.addItem(withTitle: "Fire Volume", action: nil, keyEquivalent: "")
        volumeItem.submenu = volumeMenu
        menu.addItem(.separator())
        let invite = menu.addItem(withTitle: "Invite Santa", action: #selector(inviteSanta(_:)), keyEquivalent: "")
        invite.target = self
        let inviteElf = menu.addItem(withTitle: "Invite Elf", action: #selector(inviteElf(_:)), keyEquivalent: "")
        inviteElf.target = self
        let inviteTogether = menu.addItem(withTitle: "Invite Santa & Elf", action: #selector(inviteTogether(_:)), keyEquivalent: "")
        inviteTogether.target = self
        let inviteReindeer = menu.addItem(withTitle: "Invite Rudolph", action: #selector(inviteReindeer(_:)), keyEquivalent: "")
        inviteReindeer.target = self
        let inviteSnowman = menu.addItem(withTitle: "Invite Snowman", action: #selector(inviteSnowman(_:)), keyEquivalent: "")
        inviteSnowman.target = self
        let inviteTraveler = menu.addItem(withTitle: "Invite Traveler", action: #selector(inviteTraveler(_:)), keyEquivalent: "")
        inviteTraveler.target = self
        let inviteKrampus = menu.addItem(withTitle: "Invite Krampus", action: #selector(inviteKrampus(_:)), keyEquivalent: "")
        inviteKrampus.target = self
        let inviteCarolers = menu.addItem(withTitle: "Invite Carolers", action: #selector(inviteCarolers(_:)), keyEquivalent: "")
        inviteCarolers.target = self
        let inviteSantaKrampus = menu.addItem(withTitle: "Invite Santa & Krampus", action: #selector(inviteSantaKrampus(_:)), keyEquivalent: "")
        inviteSantaKrampus.target = self
        let inviteYeti = menu.addItem(withTitle: "Invite Abominable Snowman", action: #selector(inviteYeti(_:)), keyEquivalent: "")
        inviteYeti.target = self
        let inviteMrsClaus = menu.addItem(withTitle: "Invite Mrs. Claus", action: #selector(inviteMrsClaus(_:)), keyEquivalent: "")
        inviteMrsClaus.target = self
        let inviteSantaMrsClaus = menu.addItem(withTitle: "Invite Santa & Mrs. Claus", action: #selector(inviteSantaMrsClaus(_:)), keyEquivalent: "")
        inviteSantaMrsClaus.target = self
        let inviteSnowmanYeti = menu.addItem(withTitle: "Invite Snowman & Abominable Snowman", action: #selector(inviteSnowmanYeti(_:)), keyEquivalent: "")
        inviteSnowmanYeti.target = self
        let inviteKrampusYeti = menu.addItem(withTitle: "Invite Krampus & Abominable Snowman", action: #selector(inviteKrampusYeti(_:)), keyEquivalent: "")
        inviteKrampusYeti.target = self
        let inviteScrooge = menu.addItem(withTitle: "Invite Scrooge", action: #selector(inviteScrooge(_:)), keyEquivalent: "")
        inviteScrooge.target = self
        let inviteHandyman = menu.addItem(withTitle: "Invite Handyman", action: #selector(inviteHandyman(_:)), keyEquivalent: "")
        inviteHandyman.target = self
        let inviteChild = menu.addItem(withTitle: "Invite Child", action: #selector(inviteChild(_:)), keyEquivalent: "")
        inviteChild.target = self
        let inviteNutcracker = menu.addItem(withTitle: "Invite Nutcracker", action: #selector(inviteNutcracker(_:)), keyEquivalent: "")
        inviteNutcracker.target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "Quit Warm Yourself", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
        NSMenu.popUpContextMenu(menu, with: event, for: self)
    }

    @objc private func inviteSanta(_ sender: Any?) {
        visit(.santa)
    }

    @objc private func inviteElf(_ sender: Any?) {
        visit(.elf)
    }

    @objc private func inviteTogether(_ sender: Any?) {
        visit(.together)
    }

    @objc private func inviteReindeer(_ sender: Any?) {
        visit(.reindeer)
    }

    @objc private func inviteSnowman(_ sender: Any?) {
        visit(.snowman)
    }

    @objc private func inviteTraveler(_ sender: Any?) {
        visit(.traveler)
    }

    @objc private func inviteKrampus(_ sender: Any?) {
        visit(.krampus)
    }

    @objc private func inviteCarolers(_ sender: Any?) {
        visit(.carolers)
    }

    @objc private func inviteSantaKrampus(_ sender: Any?) {
        visit(.santaKrampus)
    }

    @objc private func inviteYeti(_ sender: Any?) {
        visit(.yeti)
    }

    @objc private func inviteMrsClaus(_ sender: Any?) {
        visit(.mrsClaus)
    }

    @objc private func inviteSantaMrsClaus(_ sender: Any?) {
        visit(.santaMrsClaus)
    }

    @objc private func inviteSnowmanYeti(_ sender: Any?) {
        visit(.snowmanYeti)
    }

    @objc private func inviteKrampusYeti(_ sender: Any?) {
        visit(.krampusYeti)
    }

    @objc private func inviteScrooge(_ sender: Any?) {
        visit(.scrooge)
    }

    @objc private func inviteHandyman(_ sender: Any?) {
        visit(.handyman)
    }

    @objc private func inviteChild(_ sender: Any?) {
        visit(.child)
    }

    @objc private func inviteNutcracker(_ sender: Any?) {
        visit(.nutcracker)
    }

    func visit(_ visitor: Visitor) {
        trigger("visit-\(visitor.rawValue)")
    }

    @objc private func toggleFireAudio(_ sender: Any?) {
        setFireAudioEnabled(!audioEnabled)
    }

    @objc private func changeFireVolume(_ sender: NSMenuItem) {
        let level = sender.tag
        evaluateJavaScript("window.campfireAudio.setVolume(\(Double(level) / 100));") { [weak self] _, error in
            if let error {
                self?.reportAudioError(error)
            } else {
                self?.audioVolume = level
            }
        }
    }

    func setFireAudioEnabled(_ enabled: Bool) {
        audioChanging = true
        callAsyncJavaScript(
            "await window.campfireAudio.setEnabled(enabled);",
            arguments: ["enabled": enabled],
            in: nil,
            in: .page
        ) { [weak self] result in
            guard let self else { return }
            self.audioChanging = false
            switch result {
            case .success:
                self.audioEnabled = enabled
            case .failure(let error):
                self.audioEnabled = false
                self.reportAudioError(error)
            }
        }
    }

    private func reportAudioError(_ error: Error) {
        NSLog("Could not play fire sounds: %@", error.localizedDescription)
        let alert = NSAlert()
        alert.messageText = "Fire sounds could not be changed"
        alert.informativeText = error.localizedDescription
        alert.runModal()
    }

    private func trigger(_ event: String) {
        evaluateJavaScript("""
            (() => {
                const fire = document.querySelector("[data-campfire]");
                if (!fire) throw new Error("The campfire artwork is not ready.");
                fire.dispatchEvent(new Event("\(event)", { bubbles: true }));
            })();
            """) { _, error in
                if let error {
                    NSLog("Could not trigger %@: %@", event, error.localizedDescription)
                }
            }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private var window: NSWindow?
    private var visitorScheduler: VisitorScheduler?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let pageURL: URL
        if CommandLine.arguments.count == 2 {
            pageURL = URL(fileURLWithPath: CommandLine.arguments[1])
        } else if CommandLine.arguments.count == 1,
                  let bundledPage = Bundle.main.url(forResource: "fire", withExtension: "html", subdirectory: "desktop") {
            pageURL = bundledPage
        } else {
            fail("The desktop fire page was not provided and could not be found in the app bundle.")
            return
        }
        guard FileManager.default.fileExists(atPath: pageURL.path) else {
            fail("The desktop fire page could not be found at \(pageURL.path).")
            return
        }
        let projectURL = pageURL.deletingLastPathComponent().deletingLastPathComponent()
        let artworkURL = projectURL.appendingPathComponent("public/campfire.svg")
        let interactionURL = projectURL.appendingPathComponent("public/campfire-interaction.js")
        let audioURL = projectURL.appendingPathComponent("public/campfire-audio.js")
        let settingsURL = projectURL.appendingPathComponent("desktop/visitor-settings.json")
        let settings: VisitorSettings
        let visitorSettingsJSON: String
        do {
            settings = try VisitorSettings.load(from: settingsURL)
            let encoded = try JSONEncoder().encode(settings.visitors)
            visitorSettingsJSON = String(decoding: encoded, as: UTF8.self)
                .replacingOccurrences(of: "<", with: "\\u003c")
                .replacingOccurrences(of: "\u{2028}", with: "\\u2028")
                .replacingOccurrences(of: "\u{2029}", with: "\\u2029")
        } catch {
            fail("Could not load visitor settings at \(settingsURL.path): \(error.localizedDescription)")
            return
        }
        let html: String
        do {
            let template = try String(contentsOf: pageURL, encoding: .utf8)
            let artwork = try String(contentsOf: artworkURL, encoding: .utf8)
            let interaction = try String(contentsOf: interactionURL, encoding: .utf8)
            let audio = try String(contentsOf: audioURL, encoding: .utf8)
            guard template.contains("{{CAMPFIRE}}"), template.contains("{{INTERACTION}}"),
                  template.contains("{{VISITOR_SETTINGS}}"), template.contains("{{AUDIO}}") else {
                fail("The desktop fire page is missing a required placeholder.")
                return
            }
            html = template.replacingOccurrences(of: "{{CAMPFIRE}}", with: artwork)
                .replacingOccurrences(of: "{{INTERACTION}}", with: interaction)
                .replacingOccurrences(of: "{{VISITOR_SETTINGS}}", with: visitorSettingsJSON)
                .replacingOccurrences(of: "{{AUDIO}}", with: audio)
        } catch {
            fail("Could not load the desktop fire: \(error.localizedDescription)")
            return
        }

        let menu = NSMenu()
        let appMenuItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Quit Warm Yourself", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appMenuItem.submenu = appMenu
        menu.addItem(appMenuItem)
        NSApp.mainMenu = menu

        let frame = NSRect(x: 0, y: 0, width: 302.34375, height: 276.5625)
        let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.title = "Warm Yourself"
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        window.isMovableByWindowBackground = true

        if let screen = NSScreen.main {
            let visible = screen.visibleFrame
            window.setFrameOrigin(NSPoint(x: visible.maxX - frame.width - 30, y: visible.minY + 30))
        }

        let configuration = WKWebViewConfiguration()
        configuration.mediaTypesRequiringUserActionForPlayback = []
        let view = FireView(frame: frame, configuration: configuration)
        visitorScheduler = VisitorScheduler(settings: settings) { [weak view] visitor in
            view?.visit(visitor)
        }
        view.setValue(false, forKey: "drawsBackground")
        view.navigationDelegate = self
        window.contentView = view
        self.window = window
        view.loadHTMLString(html, baseURL: nil)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        visitorScheduler?.start()
        if let view = webView as? FireView {
            view.setFireAudioEnabled(true)
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fail("Could not display the desktop fire: \(error.localizedDescription)")
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        fail("Could not load the desktop fire: \(error.localizedDescription)")
    }

    private func fail(_ message: String) {
        let alert = NSAlert()
        alert.messageText = "Warm Yourself could not start"
        alert.informativeText = message
        alert.runModal()
        NSApp.terminate(nil)
    }
}

@main
struct WarmYourself {
    static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.regular)
        withExtendedLifetime(delegate) {
            app.run()
        }
    }
}
