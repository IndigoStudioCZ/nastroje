// Časovač jako stav a akce, stejně jako public/tools/core/casovac/logic.js. Čas `now` je v ms
// od 1970 a dodá ho volající. Běžící časovač = okamžik konce (endsAt), který umí odpočítávat
// i systém sám (Text(timerInterval:) ve widgetu, Live Activity, komplikace hodinek).
public struct TimerState: Equatable, Codable, Sendable {
    public var durationMs: Int
    public var remainingMs: Int
    public var endsAt: Int?

    public init(durationMs: Int, remainingMs: Int, endsAt: Int?) {
        self.durationMs = durationMs
        self.remainingMs = remainingMs
        self.endsAt = endsAt
    }

    public static func create(_ durationMs: Int) -> TimerState {
        TimerState(durationMs: durationMs, remainingMs: durationMs, endsAt: nil)
    }

    public var isRunning: Bool { endsAt != nil }

    public func remaining(now: Int) -> Int {
        if let endsAt { return max(0, endsAt - now) }
        return remainingMs
    }

    public enum Action: Equatable, Sendable {
        case set(durationMs: Int)
        case start(now: Int)
        case pause(now: Int)
        case toggle(now: Int)
        case tick(now: Int)
        case reset
    }

    public func reduce(_ action: Action) -> TimerState {
        switch action {
        case .set(let durationMs):
            return isRunning ? self : .create(durationMs)
        case .start(let now):
            if isRunning { return self }
            let left = remainingMs > 0 ? remainingMs : durationMs
            if left <= 0 { return self }
            return TimerState(durationMs: durationMs, remainingMs: left, endsAt: now + left)
        case .pause(let now):
            return isRunning ? TimerState(durationMs: durationMs, remainingMs: remaining(now: now), endsAt: nil) : self
        case .toggle(let now):
            return reduce(isRunning ? .pause(now: now) : .start(now: now))
        case .tick(let now):
            if let endsAt, endsAt <= now { return TimerState(durationMs: durationMs, remainingMs: 0, endsAt: nil) }
            return self
        case .reset:
            return .create(durationMs)
        }
    }
}

public enum TimerTool {
    public static func durationFrom(minutes: Double, seconds: Double) -> Int {
        max(0, Int((((minutes * 60) + seconds) * 1000).rounded()))
    }

    /// mm:ss, sekundy nahoru
    public static func display(_ ms: Int) -> String {
        let s = (max(0, ms) + 999) / 1000
        let minutes = s / 60, seconds = s % 60
        return (minutes < 10 ? "0" : "") + String(minutes) + ":" + (seconds < 10 ? "0" : "") + String(seconds)
    }
}
