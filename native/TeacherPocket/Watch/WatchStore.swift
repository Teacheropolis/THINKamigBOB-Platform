import Foundation
import SwiftUI
import WatchConnectivity

@MainActor final class WatchStore: NSObject, ObservableObject, WCSessionDelegate {
    @Published private(set) var snapshot: WatchSnapshot?
    @Published private(set) var connected = false
    @Published private(set) var waiting = false
    @Published private(set) var status = "Open Teacher Pocket on your iPhone."
    @Published private(set) var feedback = ""
    private var session: WCSession?
    private var refreshID: UUID?
    private var commandID: UUID?
    override init() {
        super.init()
        guard WCSession.isSupported() else { status = "Watch Connectivity unavailable"; return }
        let link = WCSession.default
        session = link; link.delegate = self; link.activate()
    }
    private func accept(_ value: WatchSnapshot) {
        if let previous = snapshot, !value.supersedes(previous) { return }
        snapshot = value
    }
    func refresh() {
        guard let session, session.activationState == .activated else {
            connected = false; status = "Connecting to iPhone…"; return
        }
        connected = session.isReachable
        if let data = session.receivedApplicationContext["snapshot"] as? Data,
           let value = try? JSONDecoder().decode(WatchSnapshot.self, from: data) { accept(value) }
        guard connected else { status = "iPhone not reachable. Actions paused."; return }
        guard !waiting, refreshID == nil, let data = try? JSONEncoder().encode(SnapshotQuery()) else { return }

        // Application context is eventually delivered. Ask for a fresh snapshot
        // over the live channel while the watch screen is active, even if the
        // previous command changed the phone but its reply never arrived.
        let id = UUID()
        refreshID = id
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 8_000_000_000)
            guard let self, self.refreshID == id else { return }
            self.refreshID = nil
            self.status = "Refresh not confirmed. Try again."
        }
        session.sendMessageData(data, replyHandler: { bytes in
            Task { @MainActor in
                guard self.refreshID == id else { return }
                self.refreshID = nil
                guard let reply = try? JSONDecoder().decode(CommandReply.self, from: bytes), reply.accepted else {
                    self.status = "Refresh not confirmed. Try again."; return
                }
                self.accept(reply.snapshot)
                self.connected = self.session?.isReachable == true
                self.status = self.connected ? "Connected · synced" : "iPhone not reachable. Actions paused."
            }
        }, errorHandler: { _ in
            Task { @MainActor in
                guard self.refreshID == id else { return }
                self.refreshID = nil
                self.connected = self.session?.isReachable == true
                self.status = self.connected ? "Refresh not confirmed. Try again." : "iPhone not reachable. Actions paused."
            }
        })
    }
    func run(_ kind: CommandKind, requestID: String? = nil, value: String? = nil) {
        guard !waiting, let session, session.activationState == .activated, session.isReachable, let snapshot, snapshot.actionsPaused != true else {
            feedback = "Open Teacher Pocket on your iPhone."; return
        }
        if kind == .quickReply && !snapshot.requests.contains(where: { $0.id == requestID && $0.readableHelpMessage != nil }) {
            feedback = "Read the request on your iPhone first."
            return
        }
        let command = WatchCommand(session: snapshot.session, revision: snapshot.revision, classID: snapshot.classID, kind: kind, requestID: requestID, value: value)
        guard let data = try? JSONEncoder().encode(command) else { return }
        let id = command.id
        commandID = id
        waiting = true; feedback = "Sending…"
        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 8_000_000_000)
            guard let self, self.commandID == id else { return }
            self.commandID = nil
            self.waiting = false
            self.feedback = "Not confirmed. Checking latest queue."
            self.refresh()
        }
        session.sendMessageData(data, replyHandler: { bytes in
            Task { @MainActor in
                guard self.commandID == id else { return }
                self.commandID = nil
                self.waiting = false
                if let reply = try? JSONDecoder().decode(CommandReply.self, from: bytes) {
                    self.accept(reply.snapshot)
                    self.feedback = reply.message
                } else {
                    self.feedback = "Not confirmed. Checking latest queue."
                }
                self.refresh()
            }
        }, errorHandler: { _ in
            Task { @MainActor in
                guard self.commandID == id else { return }
                self.commandID = nil
                self.waiting = false
                self.feedback = "Not confirmed. Checking latest queue."
                // Do not retry a mutation automatically: it may have succeeded.
                self.refresh()
            }
        })
    }
    nonisolated func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) { Task { @MainActor in self.refresh() } }
    nonisolated func sessionReachabilityDidChange(_ session: WCSession) { Task { @MainActor in self.refresh() } }
    nonisolated func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String : Any]) {
        guard let bytes = applicationContext["snapshot"] as? Data, let value = try? JSONDecoder().decode(WatchSnapshot.self, from: bytes) else { return }
        Task { @MainActor in self.accept(value) }
    }
}
