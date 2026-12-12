import Foundation
import SwiftUI

// Jazyk aplikace podle stejného pravidla jako web: cs a sk česky, vi vietnamsky, ostatní anglicky.
enum Lang: String, CaseIterable {
    case cs, en, vi

    static let current: Lang = from(Locale.preferredLanguages.first ?? "cs")

    static func from(_ identifier: String) -> Lang {
        switch identifier.prefix(2).lowercased() {
        case "cs", "sk": return .cs
        case "vi": return .vi
        default: return .en
        }
    }

    var locale: Locale { Locale(identifier: ["cs": "cs_CZ", "en": "en_US", "vi": "vi_VN"][rawValue]!) }

    /// předpona adres na webu: čeština na kořeni, ostatní pod /en/ a /vi/
    var webPrefix: String { self == .cs ? "" : "/\(rawValue)" }
}

// Texty samotné aplikace (texty nástrojů jsou v core/<nástroj>/texts.json, sdílené s webem).
enum L {
    private static let strings: [String: [Lang: String]] = [
        "title": [.cs: "Nástroje", .en: "Tools", .vi: "Công cụ"],
        "search": [.cs: "Hledat nástroj", .en: "Search tools", .vi: "Tìm công cụ"],
        "web": [.cs: "Otevřít na webu", .en: "Open on the web", .vi: "Mở trên web"],
        "share": [.cs: "Sdílet odkaz", .en: "Share link", .vi: "Chia sẻ liên kết"],
        "footer": [.cs: "Nástroje od Indigo Studia, zdarma a bez reklam. Fungují i bez připojení.",
                   .en: "Tools by Indigo Studio, free and without ads. They also work offline.",
                   .vi: "Công cụ của Indigo Studio, miễn phí và không quảng cáo. Hoạt động cả khi không có kết nối."],
        "loadFailed": [.cs: "Nástroj se nepodařilo načíst. Zkontrolujte připojení k internetu.",
                       .en: "The tool could not be loaded. Check your internet connection.",
                       .vi: "Không tải được công cụ. Quý khách vui lòng kiểm tra kết nối internet."],
        "retry": [.cs: "Zkusit znovu", .en: "Try again", .vi: "Thử lại"],
        "done": [.cs: "Hotovo", .en: "Done", .vi: "Xong"],
        "swap": [.cs: "Prohodit měny", .en: "Swap currencies", .vi: "Đổi chiều tiền tệ"],
        "timerHint": [.cs: "Po uplynutí času přijde upozornění, i když aplikaci zavřete.",
                      .en: "When the time is up, you get a notification, even if the app is closed.",
                      .vi: "Khi hết giờ, Quý khách sẽ nhận được thông báo, kể cả khi đã đóng ứng dụng."],
        "notificationsOff": [.cs: "Upozornění jsou vypnutá. Zapnete je v Nastavení.",
                             .en: "Notifications are off. You can turn them on in Settings.",
                             .vi: "Thông báo đang tắt. Quý khách có thể bật trong Cài đặt."],
    ]

    static func t(_ key: String) -> String { strings[key]?[Lang.current] ?? key }
}

// Texty nástroje ze sdíleného core/<nástroj>/texts.json, zástupné znaky {name} jako na webu.
struct Texts {
    let map: [String: String]

    init(_ tool: String, lang: Lang = .current) {
        guard let url = Bundle.main.url(forResource: "texts", withExtension: "json", subdirectory: "core/\(tool)"),
              let data = try? Data(contentsOf: url),
              let all = try? JSONDecoder().decode([String: [String: String]].self, from: data)
        else { map = [:]; return }
        map = all[lang.rawValue] ?? all["cs"] ?? [:]
    }

    func callAsFunction(_ key: String, _ values: [String: String] = [:]) -> String {
        values.reduce(map[key] ?? key) { $0.replacingOccurrences(of: "{\($1.key)}", with: $1.value) }
    }
}

// Seznam nástrojů z public/tools/registry.json.
struct Tool: Decodable, Identifiable, Hashable {
    let slug: String
    let group: [String: String]
    let title: [String: String]
    let description: [String: String]
    let permissions: [String]

    var id: String { slug }
    var name: String { title[Lang.current.rawValue] ?? title["cs"] ?? slug }
    var summary: String { description[Lang.current.rawValue] ?? description["cs"] ?? "" }
    var groupName: String { group[Lang.current.rawValue] ?? group["cs"] ?? "" }

    /// nástroj v přehledu na webu: jedna doména pro všechny nástroje (úložiště a offline)
    var webURL: URL { URL(string: "https://nastroje.indigostudio.cz\(Lang.current.webPrefix)/\(slug)")! }
    /// veřejná adresa nástroje na vlastní subdoméně (sdílení)
    var publicURL: URL { URL(string: "https://\(slug).indigostudio.cz\(Lang.current.webPrefix)/")! }

    static let native: Set<String> = ["dph", "casovac", "prevody-men"]
    var isNative: Bool { Self.native.contains(slug) }

    /// Web Bluetooth ve WKWebView (ani v Safari) není, nástroj by na iPhonu nefungoval.
    var isAvailable: Bool { !permissions.contains("bluetooth") }

    var symbol: String { Self.symbols[slug] ?? "wrench.and.screwdriver" }

    private static let symbols: [String: String] = [
        "kalkulacka": "plus.forwardslash.minus", "procenta": "percent", "trojclenka": "divide",
        "dph": "doc.text", "spropitne": "fork.knife", "prevody-jednotek": "ruler",
        "prevody-men": "eurosign.circle", "casova-pasma": "globe", "velikosti-obleceni": "tshirt",
        "cista-mzda": "banknote", "hodinova-sazba": "hourglass", "fakturace": "doc.richtext",
        "uroky": "chart.line.uptrend.xyaxis", "splatky": "creditcard", "kalendar": "calendar",
        "datum": "calendar.badge.clock", "pracovni-dny": "briefcase", "odpocet": "flag.checkered",
        "stopky": "stopwatch", "casovac": "timer", "pocitadlo-slov": "number",
        "formatovani-textu": "textformat", "qr-kod": "qrcode", "generator-hesel": "key",
        "barvy": "paintpalette", "kontrast": "circle.lefthalf.filled", "rozmery-obrazku": "aspectratio",
        "komprese-obrazku": "arrow.down.right.and.arrow.up.left", "metadata": "info.circle",
        "exif": "camera", "upravy-obrazku": "slider.horizontal.3",
        "prevod-formatu": "arrow.triangle.2.circlepath", "prohlizec": "safari", "klakson": "speaker.wave.3",
    ]
}

enum Registry {
    static let tools: [Tool] = {
        struct File: Decodable { let tools: [Tool] }
        guard let url = Bundle.main.url(forResource: "registry", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let file = try? JSONDecoder().decode(File.self, from: data)
        else { return [] }
        return file.tools.filter(\.isAvailable)
    }()

    /// skupiny v pořadí registry
    static var groups: [(name: String, tools: [Tool])] {
        var order: [String] = []
        var byGroup: [String: [Tool]] = [:]
        for tool in tools {
            if byGroup[tool.groupName] == nil { order.append(tool.groupName) }
            byGroup[tool.groupName, default: []].append(tool)
        }
        return order.map { ($0, byGroup[$0]!) }
    }
}

// Barvy nástroje z public/tools/design/tokens.json (vzniká ze style.css webu).
struct Palette {
    let dark: Bool
    let ink, muted, paper, surface, line, accent, onAccent, wash: Color

    init(_ tool: String) {
        let tokens = Self.tokens[tool] ?? Self.tokens["nastroje"] ?? [:]
        func color(_ key: String, _ fallback: String) -> Color { Color(hex: tokens[key] ?? fallback) }
        dark = tokens["scheme"] == "dark"
        ink = color("ink", "#192331")
        muted = color("muted", "#5c6670")
        paper = color("paper", "#f6f2eb")
        surface = color("surface", "#fffdfa")
        line = color("line", "#d9d6d0")
        accent = color("accent", "#2a018a")
        onAccent = color("onAccent", "#ffffff")
        wash = color("wash", "#ebe6f8")
    }

    private static let tokens: [String: [String: String]] = {
        struct File: Decodable { let tools: [String: [String: String]] }
        guard let url = Bundle.main.url(forResource: "tokens", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let file = try? JSONDecoder().decode(File.self, from: data)
        else { return [:] }
        return file.tools
    }()
}

extension Color {
    /// #rgb nebo #rrggbb
    init(hex: String) {
        var value = hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))
        if value.count == 3 { value = value.map { "\($0)\($0)" }.joined() }
        let number = UInt64(value, radix: 16) ?? 0
        self.init(.sRGB,
                  red: Double((number >> 16) & 0xff) / 255,
                  green: Double((number >> 8) & 0xff) / 255,
                  blue: Double(number & 0xff) / 255)
    }
}

// Čísla a peníze stejně jako kit.js na webu.
enum Format {
    static func number(_ value: Double, digits: Int = 2) -> String {
        value.formatted(.number.precision(.fractionLength(0...digits)).locale(Lang.current.locale))
    }

    /// koruny: česky „1 210 Kč“, v ostatních jazycích podle zvyklostí jazyka (CZK 1,210 / 1.210 CZK)
    static func money(_ value: Double) -> String {
        if Lang.current == .cs { return "\(number(value)) Kč" }
        return value.formatted(.currency(code: "CZK").presentation(.isoCode)
            .precision(.fractionLength(0...2)).locale(Lang.current.locale))
    }

    static func longDate(_ iso: String) -> String {
        let parser = DateFormatter()
        parser.locale = Locale(identifier: "en_US_POSIX")
        parser.dateFormat = "yyyy-MM-dd'T'HH:mm"
        guard let date = parser.date(from: "\(iso)T12:00") else { return iso }
        return date.formatted(.dateTime.day().month(.wide).year().locale(Lang.current.locale))
    }

    /// Částka z pole: mezery pryč, desetinná čárka i tečka, prázdné = 0.
    static func parse(_ text: String) -> Double {
        let cleaned = text.filter { !$0.isWhitespace && $0 != "\u{00a0}" && $0 != "\u{202f}" }
            .replacingOccurrences(of: ",", with: ".")
        return Double(cleaned) ?? 0
    }

    /// Číslo zpátky do pole (bez oddělovačů tisíců, aby šlo dál psát).
    static func field(_ value: Double) -> String {
        let text = value.formatted(.number.grouping(.never).precision(.fractionLength(0...4)).locale(Lang.current.locale))
        return text
    }

    /// Text s odkazy v Markdownu (poznámky se zdrojem).
    static func markdown(_ text: String) -> AttributedString {
        (try? AttributedString(markdown: text)) ?? AttributedString(text)
    }

    static func today() -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: Date())
    }
}
