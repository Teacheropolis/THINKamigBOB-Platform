import SwiftUI
import Combine
import AuthenticationServices
import CryptoKit
import Security
import UIKit

// Read-only pilot. The token lives in memory, never in WatchConnectivity,
// preferences, URLs or the shared practice model.
private struct PilotClass: Decodable, Identifiable {
    let id: String
    let name: String
}
private struct PilotClassList: Decodable { let classes: [PilotClass] }
private enum PilotScope: String {
    case classes = "classes:read"
    case inbox = "classes:read inbox:read"
}
private struct PilotReply: Decodable {
    let source: String
    let text: String
    let at: Double
}
private struct PilotNote: Decodable, Identifiable {
    let id: String
    let student: String
    let at: Double
    let mood: String
    let text: String
    let priority: Int
    let reviewed: Bool
    let replies: [PilotReply]
    var status: String { reviewed ? "Reviewed" : priority == 2 ? "Priority · needs attention" : priority == 1 ? "Personal follow-up" : "Routine" }
    var date: Date { Date(timeIntervalSince1970: at / 1000) }
}
private struct PilotInbox: Decodable {
    let classId: String
    let items: [PilotNote]
    let limit: Int
    let readOnly: Bool
}
private enum PilotRequestError: Error { case unauthorized }
private struct PilotGrant: Decodable {
    let accessToken: String
    let expiresAt: Double
    let scope: String
}

private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

@MainActor private final class PocketClassConnection: NSObject, ObservableObject, ASWebAuthenticationPresentationContextProviding {
    private let scheme = "org.teacheropolis.thinkamigbob.pocket"
    private let noRedirect = NoRedirect()
    private lazy var client: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.httpCookieStorage = nil
        config.urlCache = nil
        config.urlCredentialStorage = nil
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.timeoutIntervalForResource = 20
        return URLSession(configuration: config, delegate: noRedirect, delegateQueue: nil)
    }()
    private let origin: URL? = {
        guard let raw = Bundle.main.object(forInfoDictionaryKey: "TeacherPocketPilotOrigin") as? String,
              let value = URLComponents(string: raw), value.scheme == "https",
              value.host != nil, value.user == nil, value.password == nil,
              value.path.isEmpty, value.query == nil, value.fragment == nil else { return nil }
        return value.url
    }()
    @Published private(set) var classes: [PilotClass] = []
    @Published private(set) var busy = false
    @Published private(set) var connected = false
    @Published private(set) var notes: [PilotNote] = []
    @Published private(set) var selectedClass: String?
    @Published private(set) var inboxBusy = false
    @Published private(set) var inboxNotice = ""
    @Published private(set) var scope: PilotScope = .classes
    private var inboxRevision = UUID()
    @Published private(set) var notice = "Connect to a configured school test environment."
    private var auth: ASWebAuthenticationSession?
    private var token: String?
    private var expires: Date?
    private var generation = UUID()
    private var expiryTask: Task<Void, Never>?
    var configured: Bool { origin != nil }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.flatMap(\.windows).first(where: \.isKeyWindow) ?? ASPresentationAnchor()
    }
    private func encode(_ bytes: Data) -> String {
        bytes.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    private func random() -> String? {
        var bytes = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else { return nil }
        return encode(Data(bytes))
    }
    private func endpoint(_ name: String) -> URL? {
        origin?.appendingPathComponent("api/auth/v1/pocket/\(name)")
    }
    func connect(_ requestedScope: PilotScope) {
        guard !busy, !connected, let route = endpoint("authorize"),
              let verifier = random(), let state = random(),
              var parts = URLComponents(url: route, resolvingAgainstBaseURL: false) else { return }
        let attempt = UUID()
        generation = attempt
        let challenge = encode(Data(SHA256.hash(data: Data(verifier.utf8))))
        parts.queryItems = [URLQueryItem(name: "challenge", value: challenge), URLQueryItem(name: "state", value: state), URLQueryItem(name: "scope", value: requestedScope.rawValue)]
        guard let url = parts.url else { return }
        busy = true
        notice = "Approve the class connection using your existing teacher sign-in."
        let flow = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] url, _ in
            Task { @MainActor in
                guard let self, self.generation == attempt else { return }
                self.auth = nil
                guard let url, let callback = URLComponents(url: url, resolvingAgainstBaseURL: false),
                      callback.scheme == self.scheme, callback.host == nil, callback.path == "/authorization",
                      callback.queryItems?.filter({ $0.name == "state" }).count == 1,
                      callback.queryItems?.filter({ $0.name == "code" }).count == 1,
                      callback.queryItems?.first(where: {$0.name == "state"})?.value == state,
                      let code = callback.queryItems?.first(where: {$0.name == "code"})?.value else {
                    self.clear("Connection cancelled or not authorized.")
                    return
                }
                await self.exchange(code: code, verifier: verifier, attempt: attempt, requestedScope: requestedScope)
            }
        }
        flow.presentationContextProvider = self
        auth = flow
        if !flow.start() { clear("Could not open teacher sign-in.") }
    }
    private func request(_ path: String, method: String, bearer: String? = nil, body: [String: String]? = nil, query: [URLQueryItem] = []) async throws -> Data {
        guard let url = endpoint(path), var parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { throw URLError(.badURL) }
        if !query.isEmpty { parts.queryItems = query }
        guard let target = parts.url else { throw URLError(.badURL) }
        var req = URLRequest(url: target)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        if let bearer { req.setValue("Bearer \(bearer)", forHTTPHeaderField: "Authorization") }
        if let body {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try JSONEncoder().encode(body)
        }
        let (data, response) = try await client.data(for: req)
        guard let http = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        if http.statusCode == 401 || http.statusCode == 403 { throw PilotRequestError.unauthorized }
        guard http.statusCode == 200, data.count <= 262_144 else { throw URLError(.badServerResponse) }
        return data
    }
    private func exchange(code: String, verifier: String, attempt: UUID, requestedScope: PilotScope) async {
        do {
            let bytes = try await request("exchange", method: "POST", body: ["code": code, "verifier": verifier])
            let grant = try JSONDecoder().decode(PilotGrant.self, from: bytes)
            guard attempt == generation else {
                _ = try? await request("signout", method: "POST", bearer: grant.accessToken)
                return
            }
            let expiry = Date(timeIntervalSince1970: grant.expiresAt / 1000)
            guard grant.scope == requestedScope.rawValue, grant.accessToken.count == 43,
                  expiry > Date(), expiry.timeIntervalSinceNow <= 16 * 60 else { throw URLError(.badServerResponse) }
            token = grant.accessToken
            scope = requestedScope
            expires = expiry
            connected = true
            expiryTask?.cancel()
            expiryTask = Task { [weak self] in
                let seconds = max(0, expiry.timeIntervalSinceNow)
                try? await Task.sleep(for: .seconds(seconds))
                guard !Task.isCancelled, let self, self.generation == attempt else { return }
                self.clear("Connection expired. Sign in again to view classes.")
            }
            await fetchClasses(attempt: attempt)
        } catch {
            if attempt == generation { clear("Connection unavailable. Verify school pilot setup and sign in again.") }
        }
    }
    private func fetchClasses(attempt: UUID) async {
        guard let token, let expires, expires > Date() else {
            if attempt == generation { clear("Connection expired. Sign in again.") }
            return
        }
        do {
            let bytes = try await request("classes", method: "GET", bearer: token)
            let result = try JSONDecoder().decode(PilotClassList.self, from: bytes)
            guard attempt == generation else { return }
            guard expires > Date() else { clear("Connection expired. Sign in again."); return }
            classes = result.classes
            busy = false
            notice = scope == .inbox ? "Connected · Read-only class inbox" : "Connected · Read-only class names"
        } catch {
            if attempt == generation { clear("Connection unavailable or revoked. Sign in again.") }
        }
    }
    func refresh() {
        guard connected, !busy else { return }
        busy = true
        classes = []
        clearInbox()
        let attempt = generation
        Task { await fetchClasses(attempt: attempt) }
    }
    private func clearInbox() {
        inboxRevision = UUID()
        selectedClass = nil
        notes = []
        inboxBusy = false
        inboxNotice = ""
    }
    func chooseClass(_ id: String) {
        guard connected, scope == .inbox, classes.contains(where: { $0.id == id }) else { return }
        clearInbox()
        selectedClass = id
        refreshInbox()
    }
    func refreshInbox() {
        guard connected, scope == .inbox, !inboxBusy, let id = selectedClass,
              let token, let expires, expires > Date() else { return }
        let revision = UUID()
        inboxRevision = revision
        let attempt = generation
        inboxBusy = true
        Task {
            do {
                let bytes = try await request("inbox", method:"GET", bearer:token, query:[URLQueryItem(name:"classId",value:id)])
                let result = try JSONDecoder().decode(PilotInbox.self, from:bytes)
                guard attempt == generation, revision == inboxRevision, selectedClass == id else { return }
                guard result.classId == id, result.readOnly, result.items.count <= 20, expires > Date() else {
                    clear("Connection expired or returned invalid data. Sign in again.")
                    return
                }
                notes = result.items
                inboxBusy = false
                inboxNotice = "Updated " + Date().formatted(date:.omitted,time:.shortened)
            } catch PilotRequestError.unauthorized {
                guard attempt == generation, revision == inboxRevision else { return }
                clear("You no longer have access. Sign in again.")
            } catch {
                guard attempt == generation, revision == inboxRevision else { return }
                notes = []
                inboxBusy = false
                inboxNotice = "Inbox unavailable. Refresh to try again."
            }
        }
    }
    private func clear(_ message: String) {
        generation = UUID()
        expiryTask?.cancel()
        expiryTask = nil
        auth?.cancel()
        auth = nil
        token = nil
        expires = nil
        classes = []
        clearInbox()
        scope = .classes
        connected = false
        busy = false
        notice = message
    }
    func disconnect() {
        let previousToken = token
        clear("Disconnected. No school class data is retained.")
        if let previousToken { Task { _ = try? await request("signout", method: "POST", bearer: previousToken) } }
    }
}

struct PocketClassConnectionView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @StateObject private var connection = PocketClassConnection()
    private let pulse = Timer.publish(every: 15, on: .main, in: .common).autoconnect()
    var body: some View {
        NavigationStack {
            List {
                Section("School connection · pilot") {
                    Text("Choose class names only or read your selected class’s Bobiscool inbox. No replies or reviews are sent. The queue and Apple Watch remain in practice mode.")
                    if !connection.configured {
                        Label("Not configured yet", systemImage: "lock.fill")
                        Text("A school test server must be configured before teacher sign-in is available.")
                            .font(.footnote)
                    } else if connection.connected {
                        Button("Refresh class list") { connection.refresh() }.disabled(connection.busy)
                        Button("Disconnect", role: .destructive) { connection.disconnect() }
                    } else {
                        Button("Connect classes & inbox") { connection.connect(.inbox) }.disabled(connection.busy)
                        Button("Connect class names only") { connection.connect(.classes) }.disabled(connection.busy)
                    }
                    if connection.busy { ProgressView() }
                    Text(connection.notice).font(.footnote)
                }
                if connection.connected {
                    Section("Your active classes") {
                        if connection.classes.isEmpty && !connection.busy { Text("No active classes found.") }
                        ForEach(connection.classes) { classroom in
                            if connection.scope == .inbox {
                                Button { connection.chooseClass(classroom.id) } label: {
                                    HStack {
                                        Text(classroom.name)
                                        Spacer()
                                        if connection.selectedClass == classroom.id { Image(systemName:"checkmark.circle.fill") }
                                    }
                                }
                            } else { Text(classroom.name) }
                        }
                    }
                }
                if connection.scope == .inbox, let id = connection.selectedClass {
                    Section("Class inbox · read only") {
                        Text(connection.classes.first(where: { $0.id == id })?.name ?? "Selected class").font(.headline)
                        Button("Refresh inbox") { connection.refreshInbox() }.disabled(connection.inboxBusy)
                        if connection.inboxBusy { ProgressView() }
                        if !connection.inboxNotice.isEmpty { Text(connection.inboxNotice).font(.caption) }
                        if connection.notes.isEmpty && !connection.inboxBusy { Text("No messages to display.").font(.subheadline) }
                        ForEach(connection.notes) { note in
                            VStack(alignment:.leading, spacing:8) {
                                HStack {
                                    Text(note.student).font(.headline)
                                    Spacer()
                                    Text(note.status).font(.caption.weight(.semibold))
                                        .foregroundStyle(!note.reviewed && note.priority == 2 ? Color.orange : Color.primary)
                                }
                                Text(note.date.formatted(date:.abbreviated,time:.shortened)).font(.caption)
                                if !note.mood.isEmpty { Label(note.mood,systemImage:"heart.text.clipboard").font(.subheadline) }
                                if !note.text.isEmpty { Text(note.text).font(.body) }
                                ForEach(Array(note.replies.enumerated()), id:\.offset) { _, reply in
                                    VStack(alignment:.leading,spacing:3) {
                                        Text(reply.source).font(.caption.weight(.semibold))
                                        Text(reply.text).font(.subheadline)
                                    }.padding(8).frame(maxWidth:.infinity,alignment:.leading)
                                        .background(Color.secondary.opacity(0.15),in:RoundedRectangle(cornerRadius:8))
                                }
                            }.padding(.vertical,6)
                        }
                        Text("Up to 20 prioritized notes and the 3 latest teacher replies per note. Automatically refreshes while this screen is open.").font(.caption)
                    }
                }
            }
            .privacySensitive()
            .overlay { if phase != .active { Color.black.ignoresSafeArea() } }
            .onReceive(pulse) { _ in if phase == .active { connection.refreshInbox() } }
            .navigationTitle("School connection")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { connection.disconnect(); dismiss() } } }
            .onChange(of: phase) { if phase == .background && connection.connected { connection.disconnect() } }
            .onDisappear { connection.disconnect() }
        }
    }
}
