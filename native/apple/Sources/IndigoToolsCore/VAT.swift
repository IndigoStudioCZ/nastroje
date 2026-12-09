// DPH: přičtení a odečtení daně, stejně jako public/tools/core/dph/logic.js.
public enum VAT {
    public enum Mode: String, Codable, Sendable { case add, remove }

    public struct Result: Equatable, Codable, Sendable {
        public let base: Double
        public let vat: Double
        public let total: Double
    }

    public static func calculate(amount: Double, rate: Double, mode: Mode) -> Result {
        let factor = 1 + rate / 100
        let base = mode == .remove ? amount / factor : amount
        let total = mode == .remove ? amount : amount * factor
        return Result(base: base, vat: total - base, total: total)
    }
}
