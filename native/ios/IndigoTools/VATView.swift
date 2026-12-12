import IndigoToolsCore
import SwiftUI

// DPH: výpočet v IndigoToolsCore (VAT), sazby v data/cz-dph.json, texty v core/dph/texts.json.
struct VATView: View {
    let tool: Tool
    private let t = Texts("dph")
    private let palette = Palette("dph")
    private let data = VATData.load()

    // stav se ukládá jako na webu (výchozí hodnoty z manifestu)
    @AppStorage("dph.amount") private var amountText = "1000"
    @AppStorage("dph.rate") private var rate = 21.0
    @AppStorage("dph.mode") private var mode = VAT.Mode.add.rawValue

    private var result: VAT.Result {
        VAT.calculate(amount: Format.parse(amountText), rate: rate, mode: VAT.Mode(rawValue: mode) ?? .add)
    }

    var body: some View {
        ToolPage(palette: palette) {
            Panel(palette: palette) {
                FieldLabel(title: t("amount"), palette: palette) {
                    TextField(t("amount"), text: $amountText)
                        .keyboardType(.decimalPad)
                        .font(.title3.monospacedDigit())
                        .accessibilityLabel(t("amount"))
                }
                FieldLabel(title: t("rate"), palette: palette) {
                    Picker(t("rate"), selection: $rate) {
                        ForEach(data.rates, id: \.value) { Text($0.label).tag($0.value) }
                    }
                    .pickerStyle(.segmented)
                }
                Picker("", selection: $mode) {
                    Text(t("add")).tag(VAT.Mode.add.rawValue)
                    Text(t("remove")).tag(VAT.Mode.remove.rawValue)
                }
                .pickerStyle(.segmented)

                Divider().overlay(palette.line)
                BigResult(value: Format.money(mode == VAT.Mode.add.rawValue ? result.total : result.base))
                ResultRows(rows: [
                    (t("base"), Format.money(result.base)),
                    (t("vat"), Format.money(result.vat)),
                    (t("total"), Format.money(result.total)),
                ], palette: palette)
            }
            Text(Format.markdown("\(t("note", ["date": Format.longDate(data.validFrom)])) [\(t("source"))](\(data.source))."))
            .font(.footnote)
            .foregroundStyle(palette.muted)
        }
        .onAppear {
            if !data.rates.contains(where: { $0.value == rate }) { rate = data.rates.first?.value ?? 21 }
        }
    }
}

struct VATData: Decodable {
    struct Rate: Decodable { let value: Double; let label: String }
    let validFrom: String
    let source: String
    let rates: [Rate]

    static func load() -> VATData {
        if let url = Bundle.main.url(forResource: "cz-dph", withExtension: "json", subdirectory: "data"),
           let data = try? Data(contentsOf: url),
           let file = try? JSONDecoder().decode(VATData.self, from: data) { return file }
        return VATData(validFrom: "2024-01-01", source: "https://financnisprava.gov.cz",
                       rates: [.init(value: 21, label: "21 %"), .init(value: 12, label: "12 %"), .init(value: 0, label: "0 %")])
    }
}
