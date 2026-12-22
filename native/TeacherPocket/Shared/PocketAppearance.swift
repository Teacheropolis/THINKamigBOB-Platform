import SwiftUI

// Keep the same meanings and contrast on both devices.
enum PocketColors {
    static let brass = Color(red: 0.87, green: 0.69, blue: 0.39)
    static let sharedHelp = Color(red: 0.34, green: 0.87, blue: 0.80)
    static let sharedHelpPanel = Color(red: 0.05, green: 0.22, blue: 0.21)
    static let quietAction = Color(red: 0.18, green: 0.20, blue: 0.22)
    static let parchment = Color(red: 0.98, green: 0.94, blue: 0.84)
}

struct PocketActionStyle: ButtonStyle {
    var fill: Color = PocketColors.brass
    var ink: Color = .black
    var fullWidth = false
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .fontWeight(.semibold)
            .foregroundStyle(isEnabled ? ink : Color.secondary)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .frame(maxWidth: fullWidth ? .infinity : nil)
            .frame(minHeight: 44)
            .background(isEnabled ? fill : PocketColors.quietAction)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .contentShape(RoundedRectangle(cornerRadius: 12))
            .opacity(configuration.isPressed ? 0.78 : 1)
    }
}
