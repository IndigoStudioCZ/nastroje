import Foundation
import XCTest
@testable import IndigoToolsCore

// Stejné testovací příklady jako web (tests/core.test.js): public/tools/core/<nástroj>/vectors.json.
// Každý příklad, který Swift implementace nezná, test shodí — nativní a webová logika se nesmí rozejít.
final class VectorsTests: XCTestCase {
    private static let core = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().deletingLastPathComponent()
        .appendingPathComponent("public/tools/core")

    private func vectors(_ tool: String) throws -> (tolerance: Double, cases: [[String: Any]]) {
        let data = try Data(contentsOf: Self.core.appendingPathComponent("\(tool)/vectors.json"))
        let json = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
        return (json["tolerance"] as? Double ?? 0, try XCTUnwrap(json["cases"] as? [[String: Any]]))
    }

    func testDPH() throws {
        let (tolerance, cases) = try vectors("dph")
        for c in cases {
            let name = c["name"] as! String
            let input = (c["args"] as! [[String: Any]])[0]
            XCTAssertEqual(c["fn"] as? String, "calculate", name)
            let result = VAT.calculate(amount: number(input["amount"]), rate: number(input["rate"]), mode: VAT.Mode(rawValue: input["mode"] as! String)!)
            assertClose(["base": result.base, "vat": result.vat, "total": result.total], c["expect"], tolerance, name)
        }
    }

    func testCurrency() throws {
        let (tolerance, cases) = try vectors("prevody-men")
        for c in cases {
            let name = c["name"] as! String
            let input = (c["args"] as! [[String: Any]])[0]
            switch c["fn"] as! String {
            case "convert":
                let rates = (input["rates"] as! [String: Any]).mapValues { number($0) }
                let result = Currency.convert(amount: number(input["amount"]), from: input["from"] as! String, to: input["to"] as! String, rates: rates)
                assertClose(result.map { ["value": $0.value, "rate": $0.rate] as [String: Any] } ?? NSNull(), c["expect"], tolerance, name)
            case "ratesAge":
                XCTAssertEqual(Currency.ratesAge(date: input["date"] as! String, today: input["today"] as! String), (c["expect"] as! NSNumber).intValue, name)
            case "isStale":
                XCTAssertEqual(Currency.isStale(date: input["date"] as! String, today: input["today"] as! String), c["expect"] as? Bool, name)
            case let fn:
                XCTFail("\(name): neznámá funkce \(fn)")
            }
        }
    }

    func testTimer() throws {
        let (tolerance, cases) = try vectors("casovac")
        for c in cases {
            let name = c["name"] as! String
            let args = c["args"] as! [Any]
            switch c["fn"] as! String {
            case "durationFrom":
                let input = args[0] as! [String: Any]
                XCTAssertEqual(TimerTool.durationFrom(minutes: number(input["minutes"]), seconds: number(input["seconds"])), (c["expect"] as! NSNumber).intValue, name)
            case "create":
                assertClose(encode(.create((args[0] as! NSNumber).intValue)), c["expect"], tolerance, name)
            case "reduce":
                let state = decode(args[0] as! [String: Any])
                assertClose(encode(state.reduce(action(args[1] as! [String: Any]))), c["expect"], tolerance, name)
            case "remaining":
                XCTAssertEqual(decode(args[0] as! [String: Any]).remaining(now: (args[1] as! NSNumber).intValue), (c["expect"] as! NSNumber).intValue, name)
            case "display":
                XCTAssertEqual(TimerTool.display((args[0] as! NSNumber).intValue), c["expect"] as? String, name)
            case let fn:
                XCTFail("\(name): neznámá funkce \(fn)")
            }
        }
    }

    // ---------- Pomocné ----------

    private func number(_ value: Any?) -> Double { (value as? NSNumber)?.doubleValue ?? .nan }

    private func decode(_ json: [String: Any]) -> TimerState {
        TimerState(durationMs: (json["durationMs"] as! NSNumber).intValue, remainingMs: (json["remainingMs"] as! NSNumber).intValue, endsAt: (json["endsAt"] as? NSNumber)?.intValue)
    }

    private func encode(_ state: TimerState) -> [String: Any] {
        ["durationMs": state.durationMs, "remainingMs": state.remainingMs, "endsAt": state.endsAt.map { $0 as Any } ?? NSNull()]
    }

    private func action(_ json: [String: Any]) -> TimerState.Action {
        let now = (json["now"] as? NSNumber)?.intValue ?? 0
        switch json["type"] as! String {
        case "set": return .set(durationMs: (json["durationMs"] as! NSNumber).intValue)
        case "start": return .start(now: now)
        case "pause": return .pause(now: now)
        case "toggle": return .toggle(now: now)
        case "tick": return .tick(now: now)
        default: return .reset
        }
    }

    private func assertClose(_ actual: Any, _ expected: Any?, _ tolerance: Double, _ name: String, file: StaticString = #filePath, line: UInt = #line) {
        switch expected {
        case let e as [String: Any]:
            guard let a = actual as? [String: Any] else { return XCTFail("\(name): čekal jsem objekt, je \(actual)", file: file, line: line) }
            XCTAssertEqual(Set(a.keys), Set(e.keys), "\(name): jiné klíče", file: file, line: line)
            for (key, value) in e { assertClose(a[key] ?? NSNull(), value, tolerance, "\(name).\(key)", file: file, line: line) }
        case let e as NSNumber:
            guard let a = (actual as? NSNumber)?.doubleValue ?? (actual as? Double) ?? (actual as? Int).map(Double.init) else {
                return XCTFail("\(name): čekal jsem číslo, je \(actual)", file: file, line: line)
            }
            XCTAssertEqual(a, e.doubleValue, accuracy: tolerance, name, file: file, line: line)
        case is NSNull, nil:
            XCTAssertTrue(actual is NSNull, "\(name): čekal jsem null, je \(actual)", file: file, line: line)
        default:
            XCTFail("\(name): nepodporovaný typ \(String(describing: expected))", file: file, line: line)
        }
    }
}
