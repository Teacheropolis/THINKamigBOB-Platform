import SwiftUI
import Combine
import AuthenticationServices
import CryptoKit
import Security
import UIKit

// Scoped fictional classroom pilot. The token lives in memory, never in WatchConnectivity,
// preferences, URLs or the shared practice model.
private struct PilotClass: Decodable, Identifiable {
    let id: String
    let name: String
}
private struct PilotClassList: Decodable { let classes: [PilotClass] }
private enum PilotScope: String {
    case classes = "classes:read"
    case inbox = "classes:read inbox:read"
    case replies = "classes:read inbox:read inbox:reply"
    var hasInbox: Bool { self != .classes }
}
private struct PilotReply: Decodable {
    let source: String
    let text: String
    let at: Double
}
private struct PilotNote: Decodable, Identifiable {
    let id: String
    let student: String
    let bobName: String?
    var teacherLabel: String {
        guard let bobName, !bobName.isEmpty else { return student }
        return "\(student) · \(bobName)"
    }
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
private struct PilotReplyReceipt: Decodable {
    let ok: Bool
    let noteId: String
    let requestId: String
}
// A review belongs to one class, one student note and the exact reviewed text.
private struct ReplyReview {
    let noteId: String
    let classId: String
    let text: String
}
private struct PendingApprovedReply {
    let noteId: String
    let classId: String
    let requestId: String
    let text: String
}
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
    @Published private(set) var priorityOnly = false
    @Published private(set) var inboxBusy = false
    @Published private(set) var inboxNotice = ""
    @Published private(set) var scope: PilotScope = .classes
    @Published private(set) var serverCanReply = false
    @Published private(set) var replyTarget: PilotNote?
    @Published var replyDraft = ""
    @Published private(set) var replyReview: ReplyReview?
    @Published private(set) var sendingReply = false
    @Published private(set) var pendingReply: PendingApprovedReply?
    @Published private(set) var replyNotice = ""
    @Published private(set) var replyNoticeNoteID: String?
    var canReply: Bool { scope == .replies && serverCanReply && connected }
    var canCompose: Bool { canReply && !sendingReply && pendingReply == nil }
    private var inboxRevision = UUID()
    @Published private(set) var notice = "Connect to a configured school test environment."
    private var auth: ASWebAuthenticationSession?
    private var token: String?
    private var expires: Date?
    private var generation = UUID()
    private var expiryTask: Task<Void, Never>?
    var configured: Bool { origin != nil }
    @Published private(set) var localMode = false
    private var rehearsalOrigin: URL? {
#if DEBUG && targetEnvironment(simulator)
        URL(string: "http://localhost:8793")
#else
        nil
#endif
    }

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
    private func endpoint(_ name: String, local: Bool = false) -> URL? {
        let base = local ? rehearsalOrigin : origin
        return base?.appendingPathComponent(name == "local-connect" && local ? "rehearsal/connect" : "api/auth/v1/pocket/\(name)")
    }
#if DEBUG && targetEnvironment(simulator)
    func connectLocal() {
        guard !busy, !connected else { return }
        localMode = true
        busy = true
        let attempt = UUID()
        generation = attempt
        notice = "Connecting to the fictional classroom on your Mac…"
        Task {
            do {
                let bytes = try await request("local-connect", method: "POST", body: ["confirmFictional": "yes"], localOverride: true)
                let grant = try JSONDecoder().decode(PilotGrant.self, from: bytes)
                try await acceptGrant(grant, attempt: attempt, requestedScope: .replies, local: true)
            } catch {
                if attempt == generation { clear("Mac rehearsal not available. Start the local rehearsal server and try again.") }
            }
        }
    }
#endif
    func connect(_ requestedScope: PilotScope) {
        guard !busy, !connected, let route = endpoint("authorize"),
              let verifier = random(), let state = random(),
              var parts = URLComponents(url: route, resolvingAgainstBaseURL: false) else { return }
        localMode = false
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
    private func request(_ path: String, method: String, bearer: String? = nil, body: [String: String]? = nil, query: [URLQueryItem] = [], localOverride: Bool? = nil) async throws -> Data {
        let local = localOverride ?? localMode
        guard let url = endpoint(path, local: local), var parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { throw URLError(.badURL) }
        if !query.isEmpty { parts.queryItems = query }
        guard let target = parts.url else { throw URLError(.badURL) }
        var req = URLRequest(url: target)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        if local { req.setValue("1", forHTTPHeaderField: "X-Pocket-Rehearsal") }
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
            let bytes = try await request("exchange", method: "POST", body: ["code": code, "verifier": verifier], localOverride: false)
            let grant = try JSONDecoder().decode(PilotGrant.self, from: bytes)
            try await acceptGrant(grant, attempt: attempt, requestedScope: requestedScope, local: false)
        } catch {
            if attempt == generation { clear("Connection unavailable. Verify school pilot setup and sign in again.") }
        }
    }
    private func acceptGrant(_ grant: PilotGrant, attempt: UUID, requestedScope: PilotScope, local: Bool) async throws {
        guard attempt == generation else {
            _ = try? await request("signout", method: "POST", bearer: grant.accessToken, localOverride: local)
            return
        }
        let expiry = Date(timeIntervalSince1970: grant.expiresAt / 1000)
        guard grant.scope == requestedScope.rawValue, grant.accessToken.count == 43,
              expiry > Date(), expiry.timeIntervalSinceNow <= 16 * 60, local == localMode else { throw URLError(.badServerResponse) }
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
    }
    private func fetchClasses(attempt: UUID) async {
        guard attempt == generation, let token, let expires, expires > Date() else {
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
            notice = localMode ? "Connected · Mac rehearsal (fictional only)" : scope == .replies ? "Connected · Teacher-approved replies pilot" : scope == .inbox ? "Connected · Read-only class inbox" : "Connected · Read-only class names"
        } catch {
            if attempt == generation { clear("Connection unavailable or revoked. Sign in again.") }
        }
    }
    func refresh() {
        guard connected, !busy, !sendingReply, pendingReply == nil else { return }
        busy = true
        classes = []
        clearInbox()
        let attempt = generation
        Task { await fetchClasses(attempt: attempt) }
    }
    private func clearInbox() {
        inboxRevision = UUID()
        selectedClass = nil
        priorityOnly = false
        notes = []
        inboxBusy = false
        inboxNotice = ""
        serverCanReply = false
        clearReply()
    }
    func chooseClass(_ id: String) {
        guard connected, scope.hasInbox, !sendingReply, pendingReply == nil, classes.contains(where: { $0.id == id }) else { return }
        clearInbox()
        selectedClass = id
        refreshInbox()
    }
    func setPriorityOnly(_ value: Bool) {
        guard connected, selectedClass != nil, !inboxBusy, !sendingReply,
              pendingReply == nil, replyTarget == nil, value != priorityOnly else { return }
        priorityOnly = value
        notes = []
        serverCanReply = false
        inboxNotice = ""
        clearReply()
        refreshInbox()
    }
    func refreshInbox() {
        guard connected, scope.hasInbox, !inboxBusy, !sendingReply, pendingReply == nil, let id = selectedClass,
              let token, let expires, expires > Date() else { return }
        let revision = UUID()
        inboxRevision = revision
        let attempt = generation
        inboxBusy = true
        let local = localMode
        Task {
            guard attempt == generation, revision == inboxRevision else { return }
            do {
                var query = [URLQueryItem(name:"classId",value:id)]
                if priorityOnly { query.append(URLQueryItem(name:"priorityOnly",value:"1")) }
                let bytes = try await request("inbox", method:"GET", bearer:token, query:query, localOverride: local)
                let result = try JSONDecoder().decode(PilotInbox.self, from:bytes)
                guard attempt == generation, revision == inboxRevision, selectedClass == id else { return }
                guard result.classId == id, (scope == .replies || result.readOnly), result.items.count <= 20, expires > Date() else {
                    clear("Connection expired or returned invalid data. Sign in again.")
                    return
                }
                // Keep the visible feed chronological even against an older
                // gateway. Replying never moves a thread ahead of another.
                notes = result.items.filter { !priorityOnly || ($0.priority == 2 && !$0.reviewed) }
                    .sorted { $0.at == $1.at ? $0.id < $1.id : $0.at > $1.at }
                serverCanReply = !result.readOnly && scope == .replies
                if !serverCanReply || (replyTarget != nil && !notes.contains(where: {$0.id == replyTarget?.id})) { clearReply() }
                inboxBusy = false
                inboxNotice = "Updated " + Date().formatted(date:.omitted,time:.shortened)
            } catch PilotRequestError.unauthorized {
                guard attempt == generation, revision == inboxRevision else { return }
                clear("You no longer have access. Sign in again.")
            } catch {
                guard attempt == generation, revision == inboxRevision else { return }
                notes = []
                serverCanReply = false
                clearReply()
                inboxBusy = false
                inboxNotice = "Inbox unavailable. Refresh to try again."
            }
        }
    }
    private func clearReply() {
        replyTarget = nil
        replyDraft = ""
        replyReview = nil
        pendingReply = nil
        sendingReply = false
        replyNotice = ""
        replyNoticeNoteID = nil
    }
    func compose(_ note: PilotNote) {
        guard canCompose, notes.contains(where: {$0.id == note.id}) else { return }
        clearReply()
        replyTarget = note
    }
    func cancelDraft() {
        guard !sendingReply, pendingReply == nil else { return }
        clearReply()
    }
    func reviewReply() {
        guard canCompose, !inboxBusy, let note = replyTarget, let id = selectedClass,
              notes.contains(where: {$0.id == note.id}) else { return }
        let text = replyDraft.trimmingCharacters(in:.whitespacesAndNewlines)
        guard !text.isEmpty, text.utf16.count <= 400 else { return }
        replyReview = ReplyReview(noteId:note.id,classId:id,text:text)
    }
    func editReviewedReply() {
        guard pendingReply == nil, !sendingReply else { return }
        replyReview = nil
    }
    func sendApprovedReply() {
        guard canCompose, !inboxBusy, let review = replyReview, let note = replyTarget,
              review.noteId == note.id, review.classId == selectedClass,
              notes.contains(where: {$0.id == note.id}),
              review.text == replyDraft.trimmingCharacters(in:.whitespacesAndNewlines),
              !review.text.isEmpty, review.text.utf16.count <= 400 else { return }
        let approved = PendingApprovedReply(noteId:review.noteId,classId:review.classId,requestId:UUID().uuidString.lowercased(),text:review.text)
        replyReview = nil
        pendingReply = approved
        deliver(approved)
    }
    func retryApprovedReply() {
        guard let approved = pendingReply, !sendingReply else { return }
        deliver(approved)
    }
    private func deliver(_ approved: PendingApprovedReply) {
        guard canReply, !sendingReply, selectedClass == approved.classId, let token,
              let expires, expires > Date() else { return }
        let attempt = generation
        sendingReply = true
        replyNoticeNoteID = approved.noteId
        replyNotice = "Sending approved reply…"
        let local = localMode
        Task {
            guard attempt == generation else { return }
            do {
                let bytes = try await request("reply",method:"POST",bearer:token,body:[
                    "classId":approved.classId,"noteId":approved.noteId,"requestId":approved.requestId,"text":approved.text], localOverride: local)
                let receipt = try JSONDecoder().decode(PilotReplyReceipt.self,from:bytes)
                guard attempt == generation, pendingReply?.requestId == approved.requestId else { return }
                guard receipt.ok, receipt.noteId == approved.noteId, receipt.requestId == approved.requestId else { throw URLError(.badServerResponse) }
                clearReply()
                replyNoticeNoteID = approved.noteId
                replyNotice = "Reply sent to Bobiscool."
                refreshInbox()
            } catch PilotRequestError.unauthorized {
                guard attempt == generation else { return }
                clear("Access ended. Delivery was not confirmed; check the Bobiscool inbox before sending again.")
            } catch {
                guard attempt == generation, pendingReply?.requestId == approved.requestId else { return }
                sendingReply = false
                replyNotice = "Delivery not confirmed. Retry this same approved reply to avoid duplicate messages."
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
        localMode = false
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
        let wasLocal = localMode
        clear("Disconnected. No school class data is retained.")
        if let previousToken { Task { _ = try? await request("signout", method: "POST", bearer: previousToken, localOverride: wasLocal) } }
    }
}

struct PocketClassConnectionView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @StateObject private var connection = PocketClassConnection()
    @FocusState private var draftFocused: Bool
    private let pulse = Timer.publish(every: 15, on: .main, in: .common).autoconnect()
    var body: some View {
        NavigationStack {
            ScrollViewReader { inboxScroll in
                List {
                    Section("School connection · pilot") {
                        Text("Use fictional classroom accounts to read the inbox or send teacher-approved replies. The queue and Apple Watch remain in practice mode.")
                        if connection.connected {
                            Button("Refresh class list") { connection.refresh() }.disabled(connection.busy || connection.sendingReply || connection.pendingReply != nil)
                            Button("Disconnect", role: .destructive) { connection.disconnect() }
                        } else {
#if DEBUG && targetEnvironment(simulator)
                            Button("Connect to Mac rehearsal") { connection.connectLocal() }.disabled(connection.busy)
                            Text("Fictional students only. Start the rehearsal server on this Mac first.").font(.footnote)
#endif
                            if connection.configured {
                                Button("Connect inbox & approved replies") { connection.connect(.replies) }.disabled(connection.busy)
                                Button("Connect classes & inbox (read only)") { connection.connect(.inbox) }.disabled(connection.busy)
                                Button("Connect class names only") { connection.connect(.classes) }.disabled(connection.busy)
                            } else {
                                Label("School server not configured", systemImage: "lock.fill")
                            }
                        }
                        if connection.busy { ProgressView() }
                        Text(connection.notice).font(.footnote)
                    }
                    if connection.connected {
                        Section("Your active classes") {
                            if connection.classes.isEmpty && !connection.busy { Text("No active classes found.") }
                            ForEach(connection.classes) { classroom in
                                if connection.scope.hasInbox {
                                    Button { connection.chooseClass(classroom.id) } label: {
                                        HStack {
                                            Text(classroom.name)
                                            Spacer()
                                            if connection.selectedClass == classroom.id { Image(systemName:"checkmark.circle.fill") }
                                        }
                                    }.disabled(connection.sendingReply || connection.pendingReply != nil)
                                } else { Text(classroom.name) }
                            }
                        }
                    }
                    if connection.scope.hasInbox, let id = connection.selectedClass {
                        Section(connection.canReply ? "Class inbox · approved replies" : "Class inbox · read only") {
                            Text(connection.classes.first(where: { $0.id == id })?.name ?? "Selected class").font(.headline)
                            Picker("Show messages", selection: Binding(get: { connection.priorityOnly }, set: { connection.setPriorityOnly($0) })) {
                                Text("All messages").tag(false)
                                Text("Priority only").tag(true)
                            }
                            .pickerStyle(.segmented)
                            .disabled(connection.inboxBusy || connection.sendingReply || connection.pendingReply != nil || connection.replyTarget != nil)
                            Text("Newest sent first").font(.caption.weight(.semibold)).foregroundStyle(PocketColors.teal)
                            Button("Refresh inbox") { connection.refreshInbox() }.disabled(connection.inboxBusy || connection.sendingReply || connection.pendingReply != nil)
                            if !connection.replyNotice.isEmpty,
                               !connection.notes.contains(where: { $0.id == connection.replyNoticeNoteID }) {
                                Text(connection.replyNotice).font(.caption)
                            }
                            if connection.inboxBusy { ProgressView() }
                            if !connection.inboxNotice.isEmpty { Text(connection.inboxNotice).font(.caption) }
                            if connection.notes.isEmpty && !connection.inboxBusy { Text(connection.priorityOnly ? "No unanswered priority messages." : "No messages to display.").font(.subheadline) }
                            ForEach(connection.notes) { note in
                                noteCard(note).id(note.id)
                            }
                            Text("Up to 20 recent messages and the 3 latest teacher replies per message. Automatically refreshes while this screen is open.").font(.caption)
                        }
                    }
                }
                .onChange(of: connection.replyReview?.noteId) { _, noteID in
                    if let noteID {
                        withAnimation(.easeInOut(duration: 0.2)) { inboxScroll.scrollTo(noteID, anchor: .bottom) }
                    }
                }
            }
            .tint(PocketColors.teal)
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

    private func noteCard(_ note: PilotNote) -> some View {
        VStack(alignment:.leading, spacing:8) {
            HStack {
                Text(note.teacherLabel).font(.headline).fixedSize(horizontal: false, vertical: true)
                Spacer()
                Text(note.status).font(.caption.weight(.semibold))
                    .foregroundStyle(!note.reviewed && note.priority == 2 ? PocketColors.attention : Color.primary)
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
            if connection.canReply {
                if connection.replyTarget?.id == note.id {
                    VStack(alignment:.leading,spacing:8) {
                        if let review = connection.replyReview, review.noteId == note.id {
                            replyApprovalPanel(note: note, review: review)
                        } else if connection.pendingReply == nil {
                            Text("Suggested responses").font(.caption.weight(.semibold))
                            let suggestions = CheckInMood.suggestions(for:note.mood)
                            ForEach(suggestions.recommended,id:\.self) { suggestion in
                                Button(suggestion) { connection.replyDraft = suggestion }.buttonStyle(.bordered)
                            }
                            DisclosureGroup("Other responses") {
                                ForEach(suggestions.alternatives,id:\.self) { suggestion in
                                    Button(suggestion) { connection.replyDraft = suggestion }.buttonStyle(.borderless)
                                }
                            }
                            TextField("Type your own reply",text:$connection.replyDraft,axis:.vertical)
                                .textFieldStyle(.roundedBorder)
                                .foregroundStyle(.primary)
                                .focused($draftFocused)
                            Text("\(connection.replyDraft.utf16.count)/400").font(.caption)
                            Button {
                                draftFocused = false
                                connection.reviewReply()
                            } label: {
                                Label("Review reply", systemImage: "checkmark.bubble")
                            }
                                .buttonStyle(PocketActionStyle(fill: PocketColors.replyReview, fullWidth: true))
                                .disabled(connection.inboxBusy || connection.replyDraft.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty || connection.replyDraft.utf16.count > 400)
                            Button("Cancel draft") { connection.cancelDraft() }
                        } else if connection.sendingReply {
                            ProgressView("Sending…")
                        } else {
                            Button("Retry approved reply") { connection.retryApprovedReply() }
                                .buttonStyle(PocketActionStyle(fill: PocketColors.replySend, fullWidth: true))
                        }
                    }
                } else {
                    Button("Reply privately") { connection.compose(note) }
                        .disabled(!connection.canCompose || connection.replyReview != nil)
                        .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.teal))
                }
            }
            if connection.replyNoticeNoteID == note.id, !connection.replyNotice.isEmpty {
                Label(connection.replyNotice, systemImage: connection.pendingReply == nil ? "checkmark.circle.fill" : connection.sendingReply ? "clock" : "exclamationmark.triangle.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(connection.pendingReply == nil ? PocketColors.replySend : PocketColors.attention)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityIdentifier("reply-delivery-status")
            }
        }.padding(.vertical,6)
    }

    private func replyApprovalPanel(note: PilotNote, review: ReplyReview) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("REPLY AWAITING YOUR APPROVAL", systemImage: "exclamationmark.bubble.fill")
                .font(.caption.weight(.heavy))
                .foregroundStyle(PocketColors.replyReview)
                .accessibilityAddTraits(.isHeader)
            Text("Send private reply to \(note.teacherLabel)?")
                .font(.headline)
                .foregroundStyle(.white)
            Text(review.text)
                .font(.body)
                .foregroundStyle(.white)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(12)
                .background(Color.black.opacity(0.30), in: RoundedRectangle(cornerRadius: 10))
            Button {
                connection.sendApprovedReply()
            } label: {
                Label("Approve & send", systemImage: "paperplane.fill")
            }
            .buttonStyle(PocketActionStyle(fill: PocketColors.replySend, fullWidth: true))
            .disabled(connection.inboxBusy)
            .accessibilityIdentifier("approve-private-reply")
            Button("Keep editing") { connection.editReviewedReply() }
                .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: .white, fullWidth: true))
            Text("Nothing is sent until you approve.")
                .font(.caption)
                .foregroundStyle(.white)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(PocketColors.replyApprovalPanel, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(PocketColors.replyReview, lineWidth: 2))
        .accessibilityIdentifier("reply-approval-panel")
    }
}
