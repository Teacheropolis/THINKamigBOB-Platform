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
    @Published private(set) var rehearsalSnapshot: WatchSnapshot?
    @Published private(set) var rehearsalBusy = false
    @Published private(set) var rehearsalNotice = ""
    var rehearsalAvailable: Bool {
#if DEBUG && targetEnvironment(simulator)
        true
#else
        false
#endif
    }
    var rehearsalCanAct: Bool { rehearsalSnapshot != nil && rehearsalSnapshot?.actionsPaused != true && !rehearsalBusy }
    private var rehearsalToken: String?
    private var rehearsalExpiry: Date?
    private var rehearsalGeneration = UUID()
    private var rehearsalPoll: Task<Void, Never>?
    private var rehearsalRefreshing = false
    private var session: WCSession?
#if DEBUG && targetEnvironment(simulator)
    private let rehearsalClient = RehearsalQueueClient()
#endif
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
    private var currentWatchSnapshot: WatchSnapshot { rehearsalSnapshot ?? state.snapshot() }
    func publish() {
        refreshLink()
        guard let session, session.activationState == .activated, session.isPaired, session.isWatchAppInstalled else { return }
        do {
            let bytes = try JSONEncoder().encode(currentWatchSnapshot)
            try session.updateApplicationContext(["snapshot": bytes])
        } catch { watchStatus = "Could not sync; reopen both apps." }
    }
    // Explicitly opt in to the fictional server. No live school connection is
    // imported and the bearer never leaves the phone.
    func connectRehearsalQueue() {
#if DEBUG && targetEnvironment(simulator)
        guard !rehearsalBusy else { return }
        disconnectRehearsalQueue()
        rehearsalBusy = true
        rehearsalNotice = "Connecting to Bobiscool rehearsal…"
        let generation = rehearsalGeneration
        Task {
            do {
                let grant: QueueGrant = try await rehearsalClient.request("connect", method: "POST", body: try JSONEncoder().encode(["confirmFictional":"yes"]))
                guard grant.scope == "classes:read inbox:read inbox:reply", grant.accessToken.count == 43,
                      grant.expiresAt / 1000 > Date().timeIntervalSince1970 else { throw URLError(.badServerResponse) }
                let snapshot: WatchSnapshot = try await rehearsalClient.request("help/queue", token: grant.accessToken)
                guard generation == rehearsalGeneration else { return }
                guard snapshot.rehearsal == true else { throw URLError(.badServerResponse) }
                rehearsalToken = grant.accessToken
                rehearsalExpiry = Date(timeIntervalSince1970: grant.expiresAt / 1000)
                rehearsalSnapshot = snapshot
                rehearsalBusy = false
                rehearsalNotice = "Connected · Bobiscool rehearsal"
                publish()
                rehearsalPoll = Task { [weak self] in
                    while !Task.isCancelled {
                        do { try await Task.sleep(nanoseconds: 2_000_000_000) } catch { return }
                        guard let self, generation == self.rehearsalGeneration else { return }
                        await self.refreshRehearsalQueue()
                    }
                }
            } catch {
                guard generation == rehearsalGeneration else { return }
                rehearsalBusy = false
                rehearsalNotice = "Start the updated Mac rehearsal preview, then try again."
            }
        }
#endif
    }
    func disconnectRehearsalQueue() {
        rehearsalGeneration = UUID()
        rehearsalPoll?.cancel()
        rehearsalPoll = nil
        rehearsalRefreshing = false
#if DEBUG && targetEnvironment(simulator)
        if let token = rehearsalToken { Task { try? await rehearsalClient.signout(token) } }
#endif
        rehearsalToken = nil
        rehearsalExpiry = nil
        rehearsalSnapshot = nil
        rehearsalBusy = false
        rehearsalNotice = ""
        publish()
    }
    private func pauseRehearsal(_ message: String) {
        rehearsalNotice = message
        if var snapshot = rehearsalSnapshot {
            snapshot.actionsPaused = true
            snapshot.updatedAt = Date()
            rehearsalSnapshot = snapshot
        }
        publish()
    }
    private func acceptRehearsal(_ snapshot: WatchSnapshot) {
        guard snapshot.rehearsal == true, let previous = rehearsalSnapshot,
              snapshot.session == previous.session, snapshot.classID == previous.classID,
              snapshot.supersedes(previous) else { return }
        rehearsalSnapshot = snapshot
        publish()
    }
    func refreshRehearsalQueue() async {
#if DEBUG && targetEnvironment(simulator)
        guard let token = rehearsalToken, rehearsalSnapshot != nil, !rehearsalRefreshing, !rehearsalBusy else { return }
        guard let expiry = rehearsalExpiry, expiry > Date() else { pauseRehearsal("Rehearsal session expired. Reconnect."); return }
        let generation = rehearsalGeneration
        rehearsalRefreshing = true
        defer { if generation == rehearsalGeneration { rehearsalRefreshing = false } }
        do {
            let snapshot: WatchSnapshot = try await rehearsalClient.request("help/queue", token: token)
            guard generation == rehearsalGeneration else { return }
            guard snapshot.session == rehearsalSnapshot?.session, snapshot.classID == rehearsalSnapshot?.classID else { pauseRehearsal("Rehearsal restarted. Reconnect."); return }
            acceptRehearsal(snapshot)
            if rehearsalSnapshot?.actionsPaused != true { rehearsalNotice = "Connected · Bobiscool rehearsal" }
        } catch {
            guard generation == rehearsalGeneration else { return }
            pauseRehearsal("Rehearsal unavailable. Actions paused. Reconnect if needed.")
        }
#endif
    }
    func runRehearsal(_ kind: CommandKind, requestID: String, value: String? = nil) {
        guard let snapshot = rehearsalSnapshot, rehearsalCanAct else { return }
        let command = WatchCommand(session: snapshot.session, revision: snapshot.revision, classID: snapshot.classID, kind: kind, requestID: requestID, value: value)
        Task { _ = await applyRehearsal(command) }
    }
    private func applyRehearsal(_ command: WatchCommand) async -> CommandReply {
#if DEBUG && targetEnvironment(simulator)
        guard rehearsalCanAct, let token = rehearsalToken, let snapshot = rehearsalSnapshot,
              let expiry = rehearsalExpiry, expiry > Date(),
              command.session == snapshot.session, command.classID == snapshot.classID else {
            return .init(accepted: false, message: "Reconnect or refresh the rehearsal queue.", snapshot: currentWatchSnapshot)
        }
        let generation = rehearsalGeneration
        rehearsalBusy = true
        defer { if generation == rehearsalGeneration { rehearsalBusy = false } }
        do {
            let reply: CommandReply = try await rehearsalClient.request("help/action", method: "POST", token: token, body: try JSONEncoder().encode(command))
            guard generation == rehearsalGeneration else { return .init(accepted: false, message: "Connection changed.", snapshot: currentWatchSnapshot) }
            acceptRehearsal(reply.snapshot)
            rehearsalNotice = reply.message
            return .init(accepted: reply.accepted, message: reply.message, snapshot: currentWatchSnapshot)
        } catch {
            if generation == rehearsalGeneration { pauseRehearsal("Action not confirmed. Checking the latest queue.") }
        }
#endif
        return .init(accepted: false, message: "Not confirmed. Refresh before trying again.", snapshot: currentWatchSnapshot)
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
                if self.rehearsalSnapshot != nil {
                    reply = await self.applyRehearsal(command)
                } else {
                    reply = self.state.apply(command)
                    self.notice = reply.message
                }
                // Reply with the authoritative state first; context delivery is
                // a separate fallback and can arrive later.
                replyHandler((try? JSONEncoder().encode(reply)) ?? Data())
                self.publish()
                return
            } else if let query = try? JSONDecoder().decode(SnapshotQuery.self, from: messageData), query.requestSnapshot {
                reply = .init(accepted: true, message: "Synced.", snapshot: self.currentWatchSnapshot)
            } else { reply = .init(accepted: false, message: "Invalid command.", snapshot: self.currentWatchSnapshot) }
            replyHandler((try? JSONEncoder().encode(reply)) ?? Data())
        }
    }
}

#if DEBUG && targetEnvironment(simulator)
private struct QueueGrant: Decodable {
    let accessToken: String
    let scope: String
    let expiresAt: Double
}
private final class RehearsalQueueClient: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    private lazy var client: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.httpCookieStorage = nil
        config.urlCache = nil
        config.urlCredentialStorage = nil
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.timeoutIntervalForResource = 5
        return URLSession(configuration: config, delegate: self, delegateQueue: nil)
    }()
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
    func request<T: Decodable>(_ path: String, method: String = "GET", token: String? = nil, body: Data? = nil) async throws -> T {
        guard ["connect", "help/queue", "help/action"].contains(path), let url = URL(string: "http://localhost:8793/rehearsal/" + path) else { throw URLError(.badURL) }
        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("1", forHTTPHeaderField: "X-Pocket-Rehearsal")
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token { req.setValue("Bearer " + token, forHTTPHeaderField: "Authorization") }
        if let body { req.httpBody = body; req.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        let (data, response) = try await client.data(for: req)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200, data.count <= 262_144 else { throw URLError(.badServerResponse) }
        return try JSONDecoder().decode(T.self, from: data)
    }
    func signout(_ token: String) async throws {
        var req = URLRequest(url: URL(string:"http://localhost:8793/api/auth/v1/pocket/signout")!)
        req.httpMethod = "POST"
        req.setValue("1", forHTTPHeaderField: "X-Pocket-Rehearsal")
        req.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        _ = try await client.data(for: req)
    }
}
#endif
