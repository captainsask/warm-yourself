import Foundation

@main
struct VisitorSchedulerTests {
    static func main() throws {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let disabled = #"{"enabled":false,"message":"","durationSeconds":4,"chance":100}"#
        let greeting = #"{"enabled":true,"message":"Rest your feet by the fire.","durationSeconds":4,"chance":100}"#
        func writeSettings(_ weights: String, travelerSpeech: String, windowMinutes: Double = 1, krampusYetiPercentage: Int = 0, scroogePercentage: Int = 0, handymanPercentage: Int = 0, childPercentage: Int = 0, nutcrackerPercentage: Int = 0) throws {
            let values = try JSONSerialization.jsonObject(with: Data("{\(weights)}".utf8))
            guard let percentages = values as? [String: Any] else {
                throw NSError(domain: "VisitorSchedulerTests", code: 1)
            }
            let disabledSpeech = try JSONSerialization.jsonObject(with: Data(disabled.utf8))
            let selectedSpeech = try JSONSerialization.jsonObject(with: Data(travelerSpeech.utf8))
            let visitors = percentages.mapValues { percentage in
                ["percentage": percentage, "speechBubble": disabledSpeech]
            }
            var settings = visitors
            settings["krampus-yeti"] = ["percentage": krampusYetiPercentage, "speechBubble": disabledSpeech]
            settings["scrooge"] = ["percentage": scroogePercentage, "speechBubble": disabledSpeech]
            settings["handyman"] = ["percentage": handymanPercentage, "speechBubble": disabledSpeech]
            settings["child"] = ["percentage": childPercentage, "speechBubble": disabledSpeech]
            settings["nutcracker"] = ["percentage": nutcrackerPercentage, "speechBubble": disabledSpeech]
            if let traveler = percentages["traveler"] {
                settings["traveler"] = ["percentage": traveler, "speechBubble": selectedSpeech]
            }
            try JSONSerialization.data(withJSONObject: ["windowMinutes": windowMinutes, "visitors": settings]).write(to: url)
        }

        try writeSettings(#""santa":4,"elf":7,"together":5,"reindeer":7,"snowman":12,"traveler":5,"krampus":5,"carolers":5,"santa-krampus":5,"yeti":5,"mrs-claus":5,"santa-mrs-claus":5,"snowman-yeti":5"#, travelerSpeech: greeting, krampusYetiPercentage: 5, scroogePercentage: 5, handymanPercentage: 5, childPercentage: 5, nutcrackerPercentage: 5)
        let settings = try VisitorSettings.load(from: url)
        let draws = (0..<100).map { settings.visitor(for: $0) }
        precondition(draws.filter { $0 == .santa }.count == 4)
        precondition(draws.filter { $0 == .elf }.count == 7)
        precondition(draws.filter { $0 == .together }.count == 5)
        precondition(draws.filter { $0 == .reindeer }.count == 7)
        precondition(draws.filter { $0 == .snowman }.count == 12)
        precondition(draws.filter { $0 == .traveler }.count == 5)
        precondition(draws.filter { $0 == .krampus }.count == 5)
        precondition(draws.filter { $0 == .carolers }.count == 5)
        precondition(draws.filter { $0 == .santaKrampus }.count == 5)
        precondition(draws.filter { $0 == .yeti }.count == 5)
        precondition(draws.filter { $0 == .mrsClaus }.count == 5)
        precondition(draws.filter { $0 == .santaMrsClaus }.count == 5)
        precondition(draws.filter { $0 == .snowmanYeti }.count == 5)
        precondition(draws.filter { $0 == .krampusYeti }.count == 5)
        precondition(draws.filter { $0 == .scrooge }.count == 5)
        precondition(draws.filter { $0 == .handyman }.count == 5)
        precondition(draws.filter { $0 == .child }.count == 5)
        precondition(draws.filter { $0 == .nutcracker }.count == 5)

        try writeSettings(#""santa":0,"elf":0,"together":0,"reindeer":100,"snowman":0,"traveler":0,"krampus":0,"carolers":0,"santa-krampus":0,"yeti":0,"mrs-claus":0,"santa-mrs-claus":0,"snowman-yeti":0"#, travelerSpeech: greeting)
        let reindeerOnly = try VisitorSettings.load(from: url)
        precondition((0..<100).allSatisfy { reindeerOnly.visitor(for: $0) == .reindeer })

        try writeSettings(#""santa":0,"elf":0,"together":0,"reindeer":0,"snowman":0,"traveler":100,"krampus":0,"carolers":0,"santa-krampus":0,"yeti":0,"mrs-claus":0,"santa-mrs-claus":0,"snowman-yeti":0"#, travelerSpeech: greeting)
        let travelerOnly = try VisitorSettings.load(from: url)
        precondition((0..<100).allSatisfy { travelerOnly.visitor(for: $0) == .traveler })

        for invalid in [
            #""santa":5,"elf":10,"together":5,"reindeer":10,"snowman":15,"traveler":5,"krampus":5,"carolers":20,"santa-krampus":5,"yeti":5,"mrs-claus":5,"santa-mrs-claus":5,"snowman-yeti":4"#,
            #""santa":0,"elf":0,"together":0,"reindeer":0,"snowman":0,"traveler":0,"krampus":0,"carolers":0,"santa-krampus":0,"yeti":0,"mrs-claus":-1,"santa-mrs-claus":101,"snowman-yeti":0"#,
            #""santa":5.5,"elf":10,"together":5,"reindeer":10,"snowman":15,"traveler":5,"krampus":5,"carolers":20,"santa-krampus":5,"yeti":5,"mrs-claus":5,"santa-mrs-claus":5,"snowman-yeti":4.5"#,
            #""santa":8,"elf":13,"together":5,"reindeer":13,"snowman":18,"traveler":5,"krampus":5,"carolers":23,"santa-krampus":5,"yeti":5"#
        ] {
            try writeSettings(invalid, travelerSpeech: greeting)
            do {
                _ = try VisitorSettings.load(from: url)
                preconditionFailure("Accepted invalid settings: \(invalid)")
            } catch {
                // Invalid input must be reported to the caller.
            }
        }

        for invalid in [0.0, -1.0, Double.greatestFiniteMagnitude] {
            try writeSettings(#""santa":5,"elf":10,"together":5,"reindeer":10,"snowman":15,"traveler":5,"krampus":5,"carolers":20,"santa-krampus":5,"yeti":5,"mrs-claus":5,"santa-mrs-claus":5,"snowman-yeti":5"#, travelerSpeech: greeting, windowMinutes: invalid)
            do {
                _ = try VisitorSettings.load(from: url)
                preconditionFailure("Accepted an invalid visitor window")
            } catch VisitorSettings.SettingsError.invalidWindow {
                // Invalid input must be reported to the caller.
            }
        }

        for invalid in [
            #"{"enabled":true,"message":"","durationSeconds":4,"chance":100}"#,
            #"{"enabled":true,"message":"Hello","durationSeconds":0,"chance":100}"#,
            #"{"enabled":true,"message":"Hello","durationSeconds":4,"chance":101}"#,
            #"{"enabled":true,"message":"1234567890123456789012345678901234567","durationSeconds":4,"chance":100}"#,
            #"{"enabled":true,"message":"Hello\nworld","durationSeconds":4,"chance":100}"#
        ] {
            try writeSettings(#""santa":5,"elf":10,"together":5,"reindeer":10,"snowman":15,"traveler":5,"krampus":5,"carolers":20,"santa-krampus":5,"yeti":5,"mrs-claus":5,"santa-mrs-claus":5,"snowman-yeti":5"#, travelerSpeech: invalid)
            do {
                _ = try VisitorSettings.load(from: url)
                preconditionFailure("Accepted invalid speech settings: \(invalid)")
            } catch {
                // Invalid input must be reported to the caller.
            }
        }

        var defaultWindow: TimeInterval?
        var defaultVisits: [Visitor] = []
        do {
            let defaultScheduler = VisitorScheduler(
                settings: reindeerOnly,
                randomOffset: { duration in
                    defaultWindow = duration
                    return 0.01
                }
            ) { defaultVisits.append($0) }
            defaultScheduler.start()
            withExtendedLifetime(defaultScheduler) {
                RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
            }
        }
        precondition(defaultWindow == 60, "Expected a one-minute window")
        precondition(defaultVisits == [.reindeer], "Expected one scheduled visit")

        try writeSettings(#""santa":0,"elf":0,"together":0,"reindeer":0,"snowman":0,"traveler":100,"krampus":0,"carolers":0,"santa-krampus":0,"yeti":0,"mrs-claus":0,"santa-mrs-claus":0,"snowman-yeti":0"#, travelerSpeech: greeting, windowMinutes: 0.25)
        let quarterMinute = try VisitorSettings.load(from: url)
        var configuredWindow: TimeInterval?
        do {
            let configuredScheduler = VisitorScheduler(
                settings: quarterMinute,
                randomOffset: { duration in
                    configuredWindow = duration
                    return 0.01
                }
            ) { _ in }
            configuredScheduler.start()
            withExtendedLifetime(configuredScheduler) {
                RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
            }
        }
        precondition(configuredWindow == 15, "Expected a 15-second window")

        try writeSettings(#""santa":0,"elf":0,"together":0,"reindeer":0,"snowman":0,"traveler":0,"krampus":0,"carolers":0,"santa-krampus":0,"yeti":0,"mrs-claus":0,"santa-mrs-claus":0,"snowman-yeti":0"#, travelerSpeech: greeting, windowMinutes: 0.1 / 60, krampusYetiPercentage: 100)
        let shortWindow = try VisitorSettings.load(from: url)
        precondition((0..<100).allSatisfy { shortWindow.visitor(for: $0) == .krampusYeti })
        var visits: [Visitor] = []
        let scheduler = VisitorScheduler(
            settings: shortWindow,
            randomOffset: { _ in 0.02 }
        ) { visits.append($0) }
        scheduler.start()
        scheduler.start()
        withExtendedLifetime(scheduler) {
            RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.27))
        }
        precondition(visits == [.krampusYeti, .krampusYeti, .krampusYeti], "Expected one visit per window, got \(visits)")
        try FileManager.default.removeItem(at: url)
        print("Visitor scheduler tests passed")
    }
}
