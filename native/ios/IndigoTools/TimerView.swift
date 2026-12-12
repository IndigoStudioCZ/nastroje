import Combine
import IndigoToolsCore
import SwiftUI
import UserNotifications

// Časovač: stav a akce v IndigoToolsCore (TimerState). Běžící časovač je jen okamžik konce,
// takže vydrží zavření aplikace; konec ohlásí místní upozornění naplánované systémem.
struct TimerView: View {
    let tool: Tool
    private let t = Texts("casovac")
    private let palette = Palette("casovac")
    private static let notificationID = "casovac"

    @AppStorage("casovac.minutes") private var minutes = 5
    @AppStorage("casovac.seconds") private var seconds = 0
    @AppStorage("casovac.run") private var savedRun = ""
    @State private var run = TimerState.create(5 * 60_000)
    @State private var now = TimerView.nowMs()
    @State private var finished = false
    @State private var notificationsOff = false
    private let ticker = Timer.publish(every: 0.25, on: .main, in: .common).autoconnect()

    private static func nowMs() -> Int { Int((Date().timeIntervalSince1970 * 1000).rounded()) }

    var body: some View {
        ToolPage(palette: palette) {
            Panel(palette: palette) {
                HStack(spacing: 12) {
                    FieldLabel(title: t("minutes"), palette: palette) {
                        Picker(t("minutes"), selection: $minutes) {
                            ForEach(0...999, id: \.self) { Text(String($0)).tag($0) }
                        }
                        .pickerStyle(.menu)
                    }
                    FieldLabel(title: t("seconds"), palette: palette) {
                        Picker(t("seconds"), selection: $seconds) {
                            ForEach(0...59, id: \.self) { Text(String($0)).tag($0) }
                        }
                        .pickerStyle(.menu)
                    }
                }
                .disabled(run.isRunning)

                Text(TimerTool.display(run.remaining(now: now)))
                    .font(.system(size: 72, weight: .semibold, design: .serif))
                    .monospacedDigit()
                    .frame(maxWidth: .infinity)
                    .minimumScaleFactor(0.5)
                    .lineLimit(1)
                    .accessibilityLabel(spoken(run.remaining(now: now)))

                HStack(spacing: 12) {
                    Button { toggle() } label: {
                        Text(run.isRunning ? t("pause") : t("start")).frame(maxWidth: .infinity, minHeight: 48)
                    }
                    .buttonStyle(.borderedProminent)
                    .foregroundStyle(palette.onAccent)
                    .disabled(run.durationMs <= 0)
                    Button { reset() } label: {
                        Text(t("reset")).frame(maxWidth: .infinity, minHeight: 48)
                    }
                    .buttonStyle(.bordered)
                }
                .font(.headline)

                if finished {
                    Text(t("done")).font(.headline).foregroundStyle(palette.accent)
                }
            }
            Text(notificationsOff ? L.t("notificationsOff") : L.t("timerHint"))
                .font(.footnote)
                .foregroundStyle(palette.muted)
        }
        .sensoryFeedback(.success, trigger: finished) { _, new in new }
        .onAppear(perform: restore)
        .onReceive(ticker) { _ in tick() }
        .onChange(of: minutes) { configure() }
        .onChange(of: seconds) { configure() }
    }

    private func restore() {
        let configured = TimerTool.durationFrom(minutes: Double(minutes), seconds: Double(seconds))
        if let data = savedRun.data(using: .utf8), let saved = try? JSONDecoder().decode(TimerState.self, from: data),
           saved.isRunning || saved.durationMs == configured {
            run = saved
        } else {
            run = .create(configured)
        }
        tick()
    }

    private func apply(_ next: TimerState) {
        guard next != run else { return }
        run = next
        savedRun = (try? JSONEncoder().encode(next)).flatMap { String(data: $0, encoding: .utf8) } ?? ""
    }

    private func configure() {
        finished = false
        apply(run.reduce(.set(durationMs: TimerTool.durationFrom(minutes: Double(minutes), seconds: Double(seconds)))))
    }

    private func tick() {
        now = Self.nowMs()
        let wasRunning = run.isRunning
        apply(run.reduce(.tick(now: now)))
        if wasRunning && !run.isRunning { finished = true }
    }

    private func toggle() {
        finished = false
        now = Self.nowMs()
        apply(run.reduce(.toggle(now: now)))
        if let endsAt = run.endsAt { schedule(at: endsAt) } else { cancel() }
    }

    private func reset() {
        finished = false
        cancel()
        apply(run.reduce(.reset))
    }

    private func schedule(at endsAt: Int) {
        let seconds = max(1, Double(endsAt - Self.nowMs()) / 1000)
        let title = tool.name, body = t("done")
        Task {
            let center = UNUserNotificationCenter.current()
            let granted = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
            await MainActor.run { notificationsOff = !granted }
            guard granted else { return }
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = body
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: Self.notificationID, content: content, trigger: trigger))
        }
    }

    private func cancel() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [Self.notificationID])
    }

    private func spoken(_ ms: Int) -> String {
        let total = (max(0, ms) + 999) / 1000
        let duration = Duration.seconds(total)
        return duration.formatted(.units(allowed: [.minutes, .seconds], width: .wide).locale(Lang.current.locale))
    }
}
