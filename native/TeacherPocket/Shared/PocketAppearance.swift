import SwiftUI

// Keep the same meanings and contrast on both devices.
enum PocketColors {
    // Brass stays as a decorative accent/filled button with black ink.
    static let brass = Color(red: 0.87, green: 0.69, blue: 0.39)
    // High-contrast text and interactive accents for dark surfaces.
    static let teal = Color(red: 0.38, green: 0.90, blue: 0.84)
    // A red-forward coral on the Watch keeps urgent cues distinct from teal.
    // Keep the existing iPhone accent unchanged.
    #if os(watchOS)
    static let attention = Color(red: 1.0, green: 0.36, blue: 0.40)
    #else
    static let attention = Color(red: 1.0, green: 0.47, blue: 0.60)
    #endif
    static let sharedHelp = Color(red: 0.34, green: 0.87, blue: 0.80)
    static let sharedHelpPanel = Color(red: 0.05, green: 0.22, blue: 0.21)
    // Blue indicates a pending review; bright green always indicates a send action or success.
    static let replyReview = Color(red: 0.51, green: 0.80, blue: 1.0)
    static let replySend = Color(red: 0.56, green: 0.91, blue: 0.45)
    static let replyApprovalPanel = Color(red: 0.07, green: 0.17, blue: 0.29)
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
