// swift-tools-version:5.9
// Nativní logika nástrojů pro aplikace Apple (iOS, iPadOS, macOS, watchOS, tvOS) a jejich widgety.
// Shodu s webem hlídají stejné testovací příklady: public/tools/core/<nástroj>/vectors.json.
import PackageDescription

let package = Package(
    name: "IndigoToolsCore",
    platforms: [.iOS(.v17), .macOS(.v14), .watchOS(.v10), .tvOS(.v17)],
    products: [.library(name: "IndigoToolsCore", targets: ["IndigoToolsCore"])],
    targets: [
        .target(name: "IndigoToolsCore"),
        .testTarget(name: "IndigoToolsCoreTests", dependencies: ["IndigoToolsCore"]),
    ]
)
