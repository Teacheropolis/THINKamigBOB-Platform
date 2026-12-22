import Foundation
import SwiftUI
import WatchConnectivity
import UserNotifications

// Native demo: the iPhone owns all state. Watch commands are applied once,
// scoped to the displayed class and revision, then answered with the latest snapshot.
@MainActor final class PhoneStore: NSObject, ObservableObject, WCSessionDelegate {
    @Published private(set) var state = PocketState()
    @Published private(set) var watchStatus = "Connecting to Apple Watch…"
    @Published private(set) var notificationStatus = "Not requested"
    @Published private(set) var notice = ""
    private var session: WCSession?
    override init() {
        super.init()
        guard WCSession.isSupported() else { watchStatus = "Watch Connectivity unavailable"; return }
        let link = WCSession.default
        session = link; link.delegate = self; link.activate()
    }
    func refreshLink() {
        guard let session, session.activationState == .activated else { watchStatus = "Activating connection…"; return }
        watchStatus = !session.isPaired ? "No paired Apple Watch" : !session.isWatchAppInstalled ? "Install the watch companion" : session.isReachable ? "Watch paired • reachable" : "Watch paired • not currently reachable"
    }
    func publish() {
        refreshLink()
        guard let session, session.activationState == .activated, session.isPaired, session.isWatchAppInstalled else { return }
        do {
            let bytes = try JSONEncoder().encode(state.snapshot())
            try session.updateApplicationContext(["snapshot": bytes])
        } catch { watchStatus = "Could not sync; reopen both apps." }
    }
    func select(_ id: String) { state.select(id); publish() }
    func run(_ kind: CommandKind, requestID: String? = nil, value: String? = nil) {
        let command = state.command(kind, requestID: requestID, value: value)
        notice = state.apply(command).message; publish()
    }
    @discardableResult
    func approveReply(_ text: String, target: PrivateReplyTarget) -> Bool {
        guard state.approvePrivateReply(text, target: target) else {
            notice = "Reply not sent. Review the recipient and message."
            return false
        }
        notice = "Practice reply saved."
        publish()
        return true
    }
    func sampleCheckIn(to student: String, mood: CheckInMood, message: String = "") { state.sampleCheckIn(to: student, mood: mood, message: message); publish(); alert(.mood) }
    func sampleStudentMessage(to student: String) { state.sampleStudentMessage(to: student); publish(); alert(.message) }
    func setTimer(_ minutes: Int) { state.setTimer(minutes: minutes); publish() }
    func toggleAlert(_ kind: AlertKind) {
        if state.alerts.contains(kind) { state.alerts.remove(kind) } else { state.alerts.insert(kind) }
    }
    func tick() {
        if state.tick() { publish(); alert(.timer) }
    }
    func sampleMatchingRequests(count: Int) { state.sampleMatchingRequests(count: count); publish() }
    func sampleRequest(priority: Bool) { state.sampleRequest(priority: priority); publish(); alert(priority ? .priority : .help) }
    func requestNotifications() {
        Task {
            do {
                let approved = try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
                notificationStatus = approved ? "Allowed on this iPhone" : "Not allowed"
            } catch { notificationStatus = "Permission unavailable" }
        }
    }
    // Local practice notifications only: no APNs token, server or student details.
    func alert(_ kind: AlertKind) {
        guard state.roaming, state.alerts.contains(kind) else { notice = "Practice alert paused or disabled."; return }
        let content = UNMutableNotificationContent()
        content.title = "THINKamigBOB"
        content.body = kind == .timer ? "Class timer complete." : "Classroom update. Open Teacher Pocket."
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 3, repeats: false)
        let request = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: trigger)
        Task {
            do {
                let settings = await UNUserNotificationCenter.current().notificationSettings()
                guard [.authorized, .provisional, .ephemeral].contains(settings.authorizationStatus) else { notice = "Allow notifications first."; return }
                try await UNUserNotificationCenter.current().add(request)
                notice = "Practice alert scheduled. Lock the iPhone to test watch delivery."
            } catch { notice = "Could not schedule practice alert." }
        }
    }
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        Task { @MainActor in self.publish() }
    }
    nonisolated func sessionDidBecomeInactive(_ session: WCSession) { Task { @MainActor in self.refreshLink() } }
    nonisolated func sessionDidDeactivate(_ session: WCSession) { session.activate() }
    nonisolated func sessionWatchStateDidChange(_ session: WCSession) { Task { @MainActor in self.publish() } }
    nonisolated func sessionReachabilityDidChange(_ session: WCSession) { Task { @MainActor in self.publish() } }
    nonisolated func session(_ session: WCSession, didReceiveMessageData messageData: Data, replyHandler: @escaping (Data) -> Void) {
        Task { @MainActor in
            let reply: CommandReply
            if let command = try? JSONDecoder().decode(WatchCommand.self, from: messageData) {
                reply = self.state.apply(command)
                self.notice = reply.message
                // Reply with the authoritative state first; context delivery is
                // a separate fallback and can arrive later.
                replyHandler((try? JSONEncoder().encode(reply)) ?? Data())
                self.publish()
                return
            } else if let query = try? JSONDecoder().decode(SnapshotQuery.self, from: messageData), query.requestSnapshot {
                reply = .init(accepted: true, message: "Synced.", snapshot: self.state.snapshot())
            } else { reply = .init(accepted: false, message: "Invalid command.", snapshot: self.state.snapshot()) }
            replyHandler((try? JSONEncoder().encode(reply)) ?? Data())
        }
    }
}
