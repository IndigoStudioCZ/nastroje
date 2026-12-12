import XCTest
@testable import IndigoTools

// Data z webu, která aplikace přibaluje (registry, texty, sazby, barvy), a pravidla jazyka.
final class AppDataTests: XCTestCase {
    func testRegistryLoads() {
        XCTAssertGreaterThanOrEqual(Registry.tools.count, 30)
        XCTAssertFalse(Registry.tools.contains { $0.slug == "bluetooth" }, "Bluetooth na iPhonu nefunguje")
        for slug in Tool.native { XCTAssertTrue(Registry.tools.contains { $0.slug == slug }, slug) }
    }

    func testNativeToolsHaveTextsInAllLanguages() {
        let keys = ["dph": ["amount", "rate", "add", "remove", "base", "vat", "total", "note", "source"],
                    "casovac": ["minutes", "seconds", "start", "pause", "reset", "done"],
                    "prevody-men": ["amount", "from", "to", "rateDate", "rateDateOffline", "stale", "differs", "currency.CZK"]]
        for (tool, keys) in keys {
            for lang in Lang.allCases {
                let texts = Texts(tool, lang: lang)
                for key in keys { XCTAssertNotNil(texts.map[key], "\(tool) \(lang) \(key)") }
            }
        }
    }

    func testVATData() {
        let data = VATData.load()
        XCTAssertTrue(data.rates.contains { $0.value == 21 })
        XCTAssertFalse(data.validFrom.isEmpty)
    }

    func testEveryToolHasSymbolAndPalette() {
        for tool in Registry.tools {
            XCTAssertNotEqual(tool.symbol, "wrench.and.screwdriver", tool.slug)
            XCTAssertNotNil(UIImage(systemName: tool.symbol), "\(tool.slug): \(tool.symbol)")
        }
    }

    func testLanguageRule() {
        XCTAssertEqual(Lang.from("cs-CZ"), .cs)
        XCTAssertEqual(Lang.from("sk-SK"), .cs)
        XCTAssertEqual(Lang.from("vi-VN"), .vi)
        XCTAssertEqual(Lang.from("de-DE"), .en)
        XCTAssertEqual(Lang.from("en-US"), .en)
    }

    func testParse() {
        XCTAssertEqual(Format.parse("1 210,50"), 1210.5)
        XCTAssertEqual(Format.parse("1210.5"), 1210.5)
        XCTAssertEqual(Format.parse(""), 0)
        XCTAssertEqual(Format.parse("1\u{00a0}000"), 1000)
    }
}
