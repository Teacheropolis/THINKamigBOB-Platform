// swift-tools-version: 5.9
import PackageDescription
let package = Package(
    name: "TeacherPocketModel",
    platforms: [.macOS(.v13)],
    products: [.library(name: "PocketModel", targets: ["PocketModel"])],
    targets: [
        .target(name: "PocketModel", path: "Shared", exclude: ["PocketAppearance.swift"], sources: ["PocketModel.swift"]),
        .testTarget(name: "PocketModelTests", dependencies: ["PocketModel"], path: "Tests")
    ]
)
