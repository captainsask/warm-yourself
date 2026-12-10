import Foundation

enum Visitor: String {
    case santa
    case elf
    case together
    case reindeer
    case snowman
    case traveler
    case krampus
    case carolers
    case santaKrampus = "santa-krampus"
    case yeti
    case mrsClaus = "mrs-claus"
    case santaMrsClaus = "santa-mrs-claus"
    case snowmanYeti = "snowman-yeti"
    case krampusYeti = "krampus-yeti"
    case scrooge
    case handyman
    case child
    case nutcracker
}

struct SpeechBubbleSettings: Codable {
    let enabled: Bool
    let message: String
    let durationSeconds: Double
    let chance: Int
}

struct VisitorConfiguration: Codable {
    let percentage: Int
    let speechBubble: SpeechBubbleSettings
}

struct VisitorConfigurations: Codable {
    let santa: VisitorConfiguration
    let elf: VisitorConfiguration
    let together: VisitorConfiguration
    let reindeer: VisitorConfiguration
    let snowman: VisitorConfiguration
    let traveler: VisitorConfiguration
    let krampus: VisitorConfiguration
    let carolers: VisitorConfiguration
    let santaKrampus: VisitorConfiguration
    let yeti: VisitorConfiguration
    let mrsClaus: VisitorConfiguration
    let santaMrsClaus: VisitorConfiguration
    let snowmanYeti: VisitorConfiguration
    let krampusYeti: VisitorConfiguration
    let scrooge: VisitorConfiguration
    let handyman: VisitorConfiguration
    let child: VisitorConfiguration
    let nutcracker: VisitorConfiguration

    enum CodingKeys: String, CodingKey {
        case santa, elf, together, reindeer, snowman, traveler, krampus, carolers, yeti, scrooge, handyman, child, nutcracker
        case santaKrampus = "santa-krampus"
        case mrsClaus = "mrs-claus"
        case santaMrsClaus = "santa-mrs-claus"
        case snowmanYeti = "snowman-yeti"
        case krampusYeti = "krampus-yeti"
    }

    var all: [VisitorConfiguration] {
        [santa, elf, together, reindeer, snowman, traveler, krampus, carolers, santaKrampus, yeti, mrsClaus, santaMrsClaus, snowmanYeti, krampusYeti, scrooge, handyman, child, nutcracker]
    }
}

struct VisitorSettings: Decodable {
    let windowMinutes: Double
    let visitors: VisitorConfigurations

    static func load(from url: URL) throws -> VisitorSettings {
        let settings = try JSONDecoder().decode(VisitorSettings.self, from: Data(contentsOf: url))
        let windowSeconds = settings.windowMinutes * 60
        guard settings.windowMinutes.isFinite, windowSeconds.isFinite, windowSeconds > 0 else {
            throw SettingsError.invalidWindow
        }
        let weights = settings.visitors.all.map(\.percentage)
        guard weights.allSatisfy({ (0...100).contains($0) }), weights.reduce(0, +) == 100 else {
            throw SettingsError.invalidPercentages
        }
        guard settings.visitors.all.allSatisfy({ visitor in
            let speech = visitor.speechBubble
            return speech.durationSeconds.isFinite && speech.durationSeconds > 0 &&
            (0...100).contains(speech.chance) &&
            speech.message.unicodeScalars.count <= 36 &&
            !speech.message.unicodeScalars.contains(where: CharacterSet.controlCharacters.contains) &&
            (!speech.enabled || !speech.message.trimmingCharacters(in: .whitespaces).isEmpty)
        }) else {
            throw SettingsError.invalidSpeech
        }
        return settings
    }

    func visitor(for draw: Int) -> Visitor {
        precondition((0..<100).contains(draw))
        let weighted: [(Visitor, Int)] = [
            (.santa, visitors.santa.percentage), (.elf, visitors.elf.percentage),
            (.together, visitors.together.percentage), (.reindeer, visitors.reindeer.percentage),
            (.snowman, visitors.snowman.percentage), (.traveler, visitors.traveler.percentage),
            (.krampus, visitors.krampus.percentage), (.carolers, visitors.carolers.percentage),
            (.santaKrampus, visitors.santaKrampus.percentage), (.yeti, visitors.yeti.percentage),
            (.mrsClaus, visitors.mrsClaus.percentage),
            (.santaMrsClaus, visitors.santaMrsClaus.percentage),
            (.snowmanYeti, visitors.snowmanYeti.percentage),
            (.krampusYeti, visitors.krampusYeti.percentage),
            (.scrooge, visitors.scrooge.percentage),
            (.handyman, visitors.handyman.percentage),
            (.child, visitors.child.percentage),
        ]
        var total = 0
        for (visitor, percentage) in weighted {
            total += percentage
            if draw < total { return visitor }
        }
        return .nutcracker
    }

    enum SettingsError: LocalizedError {
        case invalidWindow
        case invalidPercentages
        case invalidSpeech

        var errorDescription: String? {
            switch self {
            case .invalidWindow:
                return "The visitor window must be a positive, finite number of minutes."
            case .invalidPercentages:
                return "Visitor percentages must be whole numbers from 0 to 100 and add up to 100."
            case .invalidSpeech:
                return "Speech bubbles need a positive duration, a whole-number chance from 0 to 100, and a message of at most 36 characters without line breaks. Enabled bubbles require a message."
            }
        }
    }
}

final class VisitorScheduler {
    private let settings: VisitorSettings
    private let windowDuration: TimeInterval
    private let randomOffset: (TimeInterval) -> TimeInterval
    private let onVisit: (Visitor) -> Void
    private var windowTimer: Timer?
    private var visitTimer: Timer?

    init(
        settings: VisitorSettings,
        randomOffset: @escaping (TimeInterval) -> TimeInterval = { Double.random(in: 0..<$0) },
        onVisit: @escaping (Visitor) -> Void
    ) {
        self.settings = settings
        self.windowDuration = settings.windowMinutes * 60
        self.randomOffset = randomOffset
        self.onVisit = onVisit
    }

    func start() {
        guard windowTimer == nil else { return }
        scheduleVisit()
        let timer = Timer(timeInterval: windowDuration, repeats: true) { [weak self] _ in
            self?.scheduleVisit()
        }
        windowTimer = timer
        RunLoop.main.add(timer, forMode: .common)
    }

    private func scheduleVisit() {
        visitTimer?.invalidate()
        let offset = randomOffset(windowDuration)
        precondition((0..<windowDuration).contains(offset))
        let visitor = settings.visitor(for: Int.random(in: 0..<100))
        let timer = Timer(timeInterval: offset, repeats: false) { [weak self] _ in
            self?.onVisit(visitor)
        }
        visitTimer = timer
        RunLoop.main.add(timer, forMode: .common)
    }

    deinit {
        windowTimer?.invalidate()
        visitTimer?.invalidate()
    }
}
