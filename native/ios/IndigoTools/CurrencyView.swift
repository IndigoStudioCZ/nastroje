import IndigoToolsCore
import SwiftUI

// Převody měn: výpočet a stáří kurzů v IndigoToolsCore (Currency), kurzy ECB z /api/kurzy
// na nastroje.indigostudio.cz. Bez připojení počítá s posledními uloženými kurzy a řekne to.
struct CurrencyView: View {
    let tool: Tool
    private let t = Texts("prevody-men")
    private let palette = Palette("prevody-men")
    // stejné pořadí jako CURRENCIES v core/prevody-men/logic.js
    private static let currencies = ["CZK", "EUR", "USD", "GBP", "PLN", "CHF", "HUF", "JPY", "SEK", "NOK", "DKK"]
    private static let ratesURL = URL(string: "https://nastroje.indigostudio.cz/api/kurzy")!
    private static let ecbSource = "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"

    @AppStorage("prevody-men.amount") private var amountText = "1000"
    @AppStorage("prevody-men.from") private var from = "CZK"
    @AppStorage("prevody-men.to") private var to = "EUR"
    @AppStorage("prevody-men.rates") private var savedRates = ""
    @State private var rates: Rates?
    @State private var offline = false
    @State private var loading = true

    struct Rates: Codable {
        let date: String
        let rates: [String: Double]
    }

    private var offered: [String] { Self.currencies.filter { rates?.rates[$0] != nil } }

    var body: some View {
        ToolPage(palette: palette) {
            Panel(palette: palette) {
                FieldLabel(title: t("amount"), palette: palette) {
                    TextField(t("amount"), text: $amountText)
                        .keyboardType(.decimalPad)
                        .font(.title3.monospacedDigit())
                        .accessibilityLabel(t("amount"))
                }
                HStack(alignment: .bottom, spacing: 8) {
                    currencyPicker(t("from"), selection: $from)
                    Button {
                        (from, to) = (to, from)
                    } label: {
                        Image(systemName: "arrow.left.arrow.right").frame(width: 44, height: 48)
                    }
                    .accessibilityLabel(L.t("swap"))
                    currencyPicker(t("to"), selection: $to)
                }
                Divider().overlay(palette.line)
                BigResult(value: resultText)
                if let rates, let conversion = Currency.convert(amount: 1, from: from, to: to, rates: rates.rates) {
                    Text("1 \(from) = \(Format.number(conversion.rate, digits: 4)) \(to)")
                        .font(.subheadline.monospacedDigit())
                        .foregroundStyle(palette.muted)
                }
            }
            Text(Format.markdown(note))
                .font(.footnote)
                .foregroundStyle(palette.muted)
        }
        .task { await load() }
        .refreshable { await load() }
    }

    private var resultText: String {
        guard let rates else { return loading ? "…" : t("unavailable") }
        guard let conversion = Currency.convert(amount: Format.parse(amountText), from: from, to: to, rates: rates.rates) else {
            return t("unavailable")
        }
        return "\(Format.number(conversion.value)) \(to)"
    }

    private var note: String {
        guard let rates else { return loading ? t("loading") : t("failed") }
        let when = Format.longDate(rates.date)
        var text = t(offline ? "rateDateOffline" : "rateDate", ["date": when])
        if Currency.isStale(date: rates.date, today: Format.today()) {
            text += " " + t("stale", ["days": String(Currency.maxAgeDays)])
        }
        return text + " " + t("differs") + " [\(t("source"))](\(Self.ecbSource))."
    }

    private func currencyPicker(_ title: String, selection: Binding<String>) -> some View {
        FieldLabel(title: title, palette: palette) {
            Picker(title, selection: selection) {
                ForEach(offered.isEmpty ? [selection.wrappedValue] : offered, id: \.self) { code in
                    Text("\(code) · \(t("currency.\(code)"))").tag(code)
                }
            }
            .pickerStyle(.menu)
            .labelsHidden()
            .lineLimit(1)
        }
    }

    private func load() async {
        if rates == nil, let data = savedRates.data(using: .utf8), let cached = try? JSONDecoder().decode(Rates.self, from: data) {
            rates = cached
            offline = true
        }
        do {
            let (data, response) = try await URLSession.shared.data(from: Self.ratesURL)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
            let fresh = try JSONDecoder().decode(Rates.self, from: data)
            rates = fresh
            offline = false
            savedRates = String(data: data, encoding: .utf8) ?? ""
        } catch {
            offline = rates != nil
        }
        loading = false
        if !offered.contains(from) { from = "CZK" }
        if !offered.contains(to) { to = "EUR" }
    }
}
