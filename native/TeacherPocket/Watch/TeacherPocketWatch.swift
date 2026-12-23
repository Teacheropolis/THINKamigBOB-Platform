import SwiftUI

@main @MainActor struct TeacherPocketWatch: App {
    @StateObject private var store = WatchStore()
    var body: some Scene { WindowGroup { WatchHome().environmentObject(store).tint(PocketColors.teal).buttonStyle(PocketActionStyle(fullWidth: true)) } }
}
@MainActor struct WatchHome: View {
    @EnvironmentObject var store: WatchStore
    @Environment(\.scenePhase) private var phase
    private struct ReplySelection: Identifiable {
        let request: WatchRequest
        let session: UUID
        let classID: String
        var id: String { request.id }
    }
    @State private var replySelection: ReplySelection?
    var body: some View {
        TabView {
            queue
            timer
            availability
        }.tabViewStyle(.page)
        .privacySensitive()
        .task(id: phase) {
            guard phase == .active else { return }
            store.refresh()
            while !Task.isCancelled {
                do { try await Task.sleep(nanoseconds: 5_000_000_000) }
                catch { return }
                guard !Task.isCancelled else { return }
                store.refresh()
            }
        }
        .sheet(item: $replySelection) { selection in
            ScrollView {
                VStack(alignment: .leading, spacing: 7) {
                    Text("Reply to \(selection.request.teacherLabel)").font(.headline)
                    if let message = selection.request.readableHelpMessage {
                        Text("Student’s request").font(.caption2).foregroundStyle(.tint)
                        Text(message).font(.caption).fixedSize(horizontal: false, vertical: true)
                    } else {
                        Text("Request unavailable. Read it on your iPhone.").font(.caption2).foregroundStyle(.secondary)
                    }
                    if !replyIsCurrent(selection) {
                        Text("Refresh the queue before replying.").font(.caption2).foregroundStyle(.secondary)
                    }
                    ForEach(PocketState.quickReplies, id: \.self) { reply in
                        Button(reply) {
                            guard replyIsCurrent(selection) else { replySelection = nil; return }
                            store.run(.quickReply, requestID: selection.request.id, value: reply)
                            replySelection = nil
                        }.disabled(!replyIsCurrent(selection))
                    }
                    Button("Cancel") { replySelection = nil }
                }
            }
        }
    }
    private var canAct: Bool { store.connected && !store.waiting && store.snapshot != nil && store.snapshot?.actionsPaused != true }
    private func replyIsCurrent(_ selection: ReplySelection) -> Bool {
        guard canAct, let snapshot = store.snapshot else { return false }
        guard snapshot.session == selection.session, snapshot.classID == selection.classID,
              let message = selection.request.readableHelpMessage else { return false }
        return snapshot.requests.contains { $0.id == selection.request.id && $0.readableHelpMessage == message }
    }
    private var queue: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 7) {
                Text("Teacher Pocket").font(.headline).foregroundStyle(.tint)
                Text(store.snapshot?.rehearsal == true ? "Bobiscool rehearsal" : "Practice only").font(.caption2).foregroundStyle(.secondary)
                if let snapshot = store.snapshot {
                    Text(snapshot.className).font(.caption2)
                    if snapshot.actionsPaused == true { Text("Rehearsal paused. Reconnect on iPhone.").font(.caption2).foregroundStyle(PocketColors.attention) }
                    Text("\(snapshot.requests.count) open · \(snapshot.requests.filter(\.priority).count) priority").font(.caption.weight(.semibold))
                    if !store.feedback.isEmpty { Text(store.feedback).font(.caption2).foregroundStyle(.tint) }
                    if snapshot.requests.isEmpty { Text("No open requests").font(.caption) }
                    ForEach(snapshot.topicSuggestions ?? []) { suggestion in
                        VStack(alignment: .leading, spacing: 4) {
                            Text("\(suggestion.studentCount) need similar help").font(.caption.weight(.bold)).foregroundStyle(PocketColors.sharedHelp)
                            Text(suggestion.topic).font(.caption2)
                            if suggestion.smallGroupCount >= 2 {
                                let names = suggestion.smallGroupRequestIDs.prefix(5).compactMap { id in
                                    snapshot.requests.first(where: { $0.id == id })?.teacherLabel
                                }
                                Text(names.joined(separator: "\n")).font(.caption2).foregroundStyle(.white)
                                Button(suggestion.smallGroupRequestIDs.count > 5 ? "Group first 5" : "Group \(suggestion.smallGroupCount)") { store.run(.groupHelp, requestID: suggestion.id) }
                                    .buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
                            }
                            if suggestion.canHelpWholeClass {
                                Button("Plan class review") { store.run(.classHelp, requestID: suggestion.id) }
                                    .buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
                            }
                        }
                        .padding(7)
                        .background(PocketColors.sharedHelpPanel, in: RoundedRectangle(cornerRadius: 12))
                        .disabled(!canAct)
                        Divider()
                    }
                    ForEach(snapshot.requests) { request in
                        let session = snapshot.helpSession(for: request.id)
                        VStack(alignment: .leading, spacing: 5) {
                            if let session, session.scope != .individual, session.requestIDs.first == request.id {
                                groupSessionControls(session, status: request.status)
                            }
                            Text(request.teacherLabel).font(.caption.weight(.bold)).fixedSize(horizontal: false, vertical: true)
                            if request.priority { Text("Priority help").font(.caption2).foregroundStyle(PocketColors.attention) }
                            if let session, session.scope != .individual {
                                Text(session.scope.title).font(.caption2).foregroundStyle(PocketColors.sharedHelp)
                            }
                            Text(request.status.displayLabel(position: request.queuePosition))
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(request.status == .helping ? Color.green : request.status == .replied || request.status == .queued ? Color.cyan : request.status == .onTheWay ? PocketColors.attention : Color.secondary)
                            if let message = request.readableHelpMessage {
                                Text(message).font(.caption2).fixedSize(horizontal: false, vertical: true)
                            } else {
                                Text("Read request on iPhone").font(.caption2).foregroundStyle(.secondary)
                            }
                            if request.status.canJoinHelpLine {
                                Button("I’m coming") { store.run(.coming, requestID: request.id) }
                                    .buttonStyle(PocketActionStyle(fill: PocketColors.attention, fullWidth: true))
                                    .accessibilityHint("Adds student to your help line and notifies them")
                            } else if request.status == .onTheWay && (session == nil || session?.scope == .individual) {
                                Button("Start helping") { store.run(.startHelping, requestID: request.id) }
                                    .buttonStyle(PocketActionStyle(fill: .green, fullWidth: true))
                            }
                            Button(request.status == .replied ? "Reply again" : "Quick reply") {
                                replySelection = ReplySelection(request: request, session: snapshot.session, classID: snapshot.classID)
                            }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.parchment, fullWidth: true))
                                .disabled(request.readableHelpMessage == nil)
                            Button("Resolve") { store.run(.resolve, requestID: request.id) }
                                .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.parchment, fullWidth: true))
                        }.disabled(!canAct).padding(.vertical, 4)
                    }
                }
                Text(store.status).font(.caption2).foregroundStyle(.secondary)
                Button("Refresh") { store.refresh() }
            }
        }.padding(.horizontal, 4)
    }
    private func groupSessionControls(_ session: HelpSession, status: RequestStatus) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("\(session.scope.title) · \(session.requestIDs.count)").font(.caption.weight(.bold)).foregroundStyle(PocketColors.sharedHelp)
            if let topic = session.topic { Text(topic).font(.caption2) }
            if status == .onTheWay {
                Button(session.scope == .wholeClass ? "Start review" : "Start group") { store.run(.startHelping, requestID: session.id) }
                    .buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
            } else if status == .helping {
                Button(session.scope == .wholeClass ? "Finish review" : "Finish group") { store.run(.finishSession, requestID: session.id) }
                    .buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
            }
        }
        .padding(.vertical, 4)
    }
    private var timer: some View {
        VStack(spacing: 7) {
            Text("Class timer").font(.headline)
            if store.snapshot?.rehearsal == true { Text("Help queue rehearsal only. Use the iPhone practice timer.").font(.caption) }
            else if let snapshot = store.snapshot {
                TimelineView(.periodic(from: .now, by: 1)) { context in
                    Text(clockText(snapshot.timer.seconds(at: context.date))).font(.system(size: 32, weight: .bold, design: .monospaced)).foregroundStyle(.tint)
                }
                if !canAct { Text("Last synced · iPhone offline").font(.caption2).foregroundStyle(.secondary) }
                Button(snapshot.timer.deadline == nil ? "Start" : "Pause") { store.run(.timerToggle) }.disabled(!canAct)
                Button("Reset") { store.run(.timerReset) }.disabled(!canAct)
            } else { Text("Awaiting iPhone").font(.caption) }
        }
    }
    private var availability: some View {
        ScrollView {
            VStack(spacing: 6) {
                Text("Availability").font(.headline)
                if store.snapshot?.rehearsal == true { Text("Help queue rehearsal only.").font(.caption) }
                else if let snapshot = store.snapshot {
                    Text(snapshot.availability.rawValue).font(.title3.weight(.bold)).foregroundStyle(.tint)
                    ForEach(Availability.allCases, id: \.self) { status in
                        Button(status.rawValue) { store.run(.availability, value: status.rawValue) }.disabled(!canAct)
                    }
                    Button(snapshot.roaming ? "Pause roaming" : "Resume roaming") { store.run(.roaming) }.disabled(!canAct)
                }
                Text(store.status).font(.caption2).foregroundStyle(.secondary)
            }
        }
    }
}
