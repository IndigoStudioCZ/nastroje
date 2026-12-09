import Foundation

// Převody měn podle referenčních kurzů ECB, stejně jako public/tools/core/prevody-men/logic.js.
// Kurz = kolik jednotek měny za 1 EUR.
public enum Currency {
    public struct Conversion: Equatable, Codable, Sendable {
        public let value: Double
        public let rate: Double
    }

    /// nil, když kurz jedné z měn chybí
    public static func convert(amount: Double, from: String, to: String, rates: [String: Double]) -> Conversion? {
        guard let a = rates[from], let b = rates[to], a > 0, b > 0 else { return nil }
        return Conversion(value: amount / a * b, rate: b / a)
    }

    /// Stáří kurzů ve dnech, data jako YYYY-MM-DD.
    public static func ratesAge(date: String, today: String) -> Int? {
        guard let start = dayNumber(date), let end = dayNumber(today) else { return nil }
        return end - start
    }

    public static let maxAgeDays = 5

    public static func isStale(date: String, today: String, maxDays: Int = maxAgeDays) -> Bool {
        guard let age = ratesAge(date: date, today: today) else { return true }
        return age > maxDays
    }

    private static func dayNumber(_ iso: String) -> Int? {
        let parts = iso.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "UTC")!
        guard let date = calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 12)) else { return nil }
        return Int((date.timeIntervalSince1970 / 86400).rounded())
    }
}
