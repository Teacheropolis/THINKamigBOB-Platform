import SwiftUI
import Combine
import MessageUI
import UIKit
import UniformTypeIdentifiers

private let navy = Color(red: 0.06, green: 0.16, blue: 0.24)
private let teal = PocketColors.teal
private let parchment = PocketColors.parchment

@main @MainActor struct TeacherPocketApp: App {
    @StateObject private var store = PhoneStore()
    var body: some Scene { WindowGroup { PocketHome().environmentObject(store).preferredColorScheme(.dark).tint(teal) } }
}
@MainActor struct PocketHome: View {
    @EnvironmentObject var store: PhoneStore
    @Environment(\.scenePhase) private var phase
    @State private var selectedTab = 0
    @State private var student = ""
    @State private var practiceMood: CheckInMood = .happy
    @State private var practiceCheckInMessage = ""
    @State private var draft = ""
    @State private var privateReplyTarget: PrivateReplyTarget?
    @State private var counselorContext: CounselorConcernContext?
    @State private var parentContact: ParentContactContext?
    @AppStorage("teacherPocket.emailSignature") private var savedTeacherSignature = ""
    @State private var counselorFromReply: CounselorConcernContext?
    @State private var parentFromReply: ParentContactContext?
    @State private var showOtherReplies = false
    @State private var replyError = ""
    @State private var priorityOnly = false
    @State private var showSimilarHelp = false
    @State private var showSchoolConnection = false
    private let pulse = Timer.publish(every: 1, on: .main, in: .common).autoconnect()
    var body: some View {
        VStack(spacing: 0) {
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Image(systemName: "gearshape.2.fill").font(.title2).foregroundStyle(PocketColors.brass)
                    VStack(alignment: .leading, spacing: 0) {
                        Text("THINKamigBOB").font(.caption.weight(.heavy)).foregroundStyle(teal)
                        Text("Teacher Pocket").font(.title2.weight(.bold))
                    }
                    Spacer()
                    Image(systemName: "applewatch").foregroundStyle(PocketColors.brass).accessibilityHidden(true)
                }
                if let rehearsal = store.rehearsalSnapshot, selectedTab == 0 {
                    Text("BOBISCOOL REHEARSAL · Fictional students").font(.caption.weight(.semibold)).foregroundStyle(teal)
                    Text(rehearsal.className).font(.subheadline).foregroundStyle(parchment)
                } else {
                Text("DEMO · Fictional students").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                Picker("Class", selection: Binding(get: {store.state.current.id}, set: {store.select($0); student = ""; draft = ""; practiceCheckInMessage = ""; privateReplyTarget = nil; replyError = ""})) {
                    ForEach(store.state.classes) { Text($0.name).tag($0.id) }
                }.pickerStyle(.menu).frame(maxWidth: .infinity, alignment: .leading)
                }
            }.padding().background(navy)
            if store.rehearsalSnapshot == nil, let first = store.state.topicSuggestions.first {
                similarHelpAlert(first)
            }
            TabView(selection: $selectedTab) {
                NavigationStack { if let snapshot = store.rehearsalSnapshot { connectedQueue(snapshot) } else { queue } }.tabItem { Label("Queue", systemImage: "hand.raised.fill") }.tag(0)
                NavigationStack { messages }.tabItem { Label("Messages", systemImage: "bubble.left.and.bubble.right") }.badge(store.state.unansweredPrivateMessages.count).tag(1)
                NavigationStack { moods }.tabItem { Label("Check-ins", systemImage: "heart.text.clipboard") }.badge(store.state.waitingCheckIns.count).tag(2)
                NavigationStack { timer }.tabItem { Label("Timer", systemImage: "timer") }.tag(3)
                NavigationStack { settings }.tabItem { Label("Settings", systemImage: "gearshape") }.tag(4)
            }
        }.background(navy).foregroundStyle(parchment)
        .onReceive(pulse) { _ in store.tick() }
        .onChange(of: phase) { if phase == .active { store.publish() } }
        .sheet(isPresented: $showSchoolConnection) { PocketClassConnectionView() }
        .sheet(isPresented: $showSimilarHelp) {
            NavigationStack {
                similarHelpDetails
                    .navigationTitle("Similar help")
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Done") { showSimilarHelp = false }
                        }
                    }
            }
            .presentationDetents([.large])
        }
        .sheet(item: $parentContact) { context in
            ParentSquareMessageView(context: context, signature: savedTeacherSignature)
        }
        .sheet(item: $counselorContext) { context in
            CounselorEmailView(context: context)
        }
        .sheet(item: $privateReplyTarget) { target in
            NavigationStack {
                privateReplyComposer(target)
                    .navigationTitle("Private response")
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("Cancel") { privateReplyTarget = nil }
                        }
                    }
            }
            .presentationDetents([.large])
        }
    }
    // Outside the tab and scrollable queue: never scroll away from the alert.
    private func similarHelpAlert(_ first: HelpTopicSuggestion) -> some View {
        Button {
            showSimilarHelp = true
        } label: {
            HStack(spacing: 10) {
                Image(systemName: "person.2.fill")
                    .font(.title3)
                    .foregroundStyle(PocketColors.sharedHelp)
                VStack(alignment: .leading, spacing: 3) {
                    Text("Students need similar help")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(PocketColors.sharedHelp)
                    if store.state.topicSuggestions.count == 1 {
                        Text("\(first.studentCount) students · \(first.topic)")
                            .font(.caption)
                            .foregroundStyle(parchment)
                    } else {
                        Text("\(store.state.topicSuggestions.count) topics · up to \(first.studentCount) students")
                            .font(.caption)
                            .foregroundStyle(parchment)
                    }
                }
                Spacer(minLength: 4)
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(PocketColors.sharedHelp)
                    .accessibilityHidden(true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(PocketColors.sharedHelpPanel)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .background(navy)
        .accessibilityHint("Review small-group and whole-class help options")
    }
    private var similarHelpDetails: some View {
        List {
            if store.state.topicSuggestions.isEmpty {
                Text("No matching help requests right now.")
                    .foregroundStyle(parchment)
            }
            ForEach(store.state.topicSuggestions) { suggestion in
                // Preserve the exact order used by the group command.
                let matching = suggestion.requestIDs.compactMap { id in
                    store.state.pending.first(where: { $0.id == id })
                }
                let proposedGroup = suggestion.smallGroupRequestIDs.prefix(5).compactMap { id in
                    store.state.pending.first(where: { $0.id == id })
                }
                let groupIDs = Set(proposedGroup.map(\.id))
                let otherMatching = matching.filter { !groupIDs.contains($0.id) }
                Section {
                    VStack(alignment: .leading, spacing: 5) {
                        Label("Help focus", systemImage: "scope")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(PocketColors.sharedHelp)
                        Text(suggestion.topic)
                            .font(.title2.weight(.bold))
                            .foregroundStyle(parchment)
                        Text("\(suggestion.studentCount) students need this help")
                            .font(.subheadline.weight(.medium))
                            .foregroundStyle(PocketColors.sharedHelp)
                    }.padding(.vertical, 5)
                    if suggestion.smallGroupCount >= 2 {
                        Button(suggestion.smallGroupRequestIDs.count > 5 ? "Help first 5 together" : "Help \(suggestion.smallGroupCount) together") {
                            store.run(.groupHelp, requestID: suggestion.id)
                            showSimilarHelp = false
                        }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
                    }
                    if suggestion.canHelpWholeClass {
                        Button("Plan whole-class review") {
                            store.run(.classHelp, requestID: suggestion.id)
                            showSimilarHelp = false
                        }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
                        Text("The class is notified only when you start the review.")
                            .font(.caption)
                            .foregroundStyle(parchment)
                    }
                    if suggestion.smallGroupCount >= 2 {
                        Text("Proposed small group")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(PocketColors.sharedHelp)
                        ForEach(proposedGroup) { request in
                            matchingHelpStudent(request)
                        }
                        if !otherMatching.isEmpty {
                            DisclosureGroup {
                                ForEach(otherMatching) { request in
                                    matchingHelpStudent(request)
                                }
                            } label: {
                                Text("Other matching students (\(otherMatching.count))")
                                    .font(.subheadline.weight(.semibold))
                                    .foregroundStyle(parchment)
                            }.tint(PocketColors.sharedHelp)
                        }
                    } else {
                        Text("Students requesting this help")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(PocketColors.sharedHelp)
                        ForEach(matching) { request in
                            matchingHelpStudent(request)
                        }
                    }
                }
            }
        }
    }
    private func matchingHelpStudent(_ request: HelpRequest) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(store.state.current.teacherLabel(for: request.student))
                .font(.headline.weight(.semibold))
                .foregroundStyle(.white)
            Text(request.reason)
                .font(.subheadline)
                .foregroundStyle(parchment)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.vertical, 3)
        .accessibilityElement(children: .combine)
    }
    private var queue: some View {
        List {
            if store.rehearsalAvailable {
                Section {
                    Button {
                        store.connectRehearsalQueue()
                    } label: {
                        Label("Connect Bobiscool rehearsal", systemImage: "link")
                    }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true))
                    .disabled(store.rehearsalBusy)
                    if !store.rehearsalNotice.isEmpty { Text(store.rehearsalNotice).font(.caption) }
                    Text("Connect the student preview, iPhone and paired Watch. Fictional requests only.").font(.caption).foregroundStyle(parchment)
                }
            }
            Section {
                Toggle("Teacher Roaming Mode", isOn: Binding(get: {store.state.roaming}, set: {_ in store.run(.roaming)}))
                Picker("Availability", selection: Binding(get: {store.state.availability}, set: {store.run(.availability, value: $0.rawValue)})) {
                    ForEach(Availability.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                }.pickerStyle(.segmented)
                HStack {
                    metric("\(store.state.pending.filter(\.priority).count)", "Priority", color: PocketColors.attention)
                    metric("\(store.state.pending.filter { $0.status == .waiting }.count)", "Waiting", color: teal)
                    metric("\(store.state.pending.filter { $0.status == .replied }.count)", "Replied", color: .cyan)
                }
                HStack {
                    metric("\(max(0, store.state.current.helpLine.count - 1))", "Help stops in line", color: .cyan)
                    metric("\(store.state.current.helpLine.isEmpty ? 0 : 1)", "Active session", color: .green)
                }
            }
            Section("Help queue") {
                Toggle("Priority only", isOn: $priorityOnly)
                let requests = store.state.pending.filter { !priorityOnly || $0.priority }
                if requests.isEmpty { Text("No open help requests.").foregroundStyle(.secondary) }
                ForEach(requests) { request in
                    let session = store.state.helpSession(for: request.id)
                    VStack(alignment: .leading, spacing: 10) {
                        if let session, session.scope != .individual,
                           requests.first(where: { session.requestIDs.contains($0.id) })?.id == request.id {
                            groupSessionControls(session, status: request.status)
                        }
                        HStack {
                            Text(store.state.current.teacherLabel(for: request.student)).font(.headline)
                            if request.priority { Label("Priority", systemImage: "exclamationmark.circle.fill").font(.caption).foregroundStyle(PocketColors.attention) }
                            Spacer()
                        }
                        Text(request.reason).font(.subheadline)
                        if let session, session.scope != .individual {
                            Text(session.scope.title).font(.caption2).foregroundStyle(PocketColors.sharedHelp)
                        }
                        Text(request.status.displayLabel(position: store.state.queuePosition(request.id)))
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(request.status == .helping ? Color.green : request.status == .replied || request.status == .queued ? Color.cyan : teal)
                        HStack {
                            if request.status.canJoinHelpLine {
                                Button("I’m coming") { store.run(.coming, requestID: request.id) }
                                    .buttonStyle(PocketActionStyle())
                                    .accessibilityHint("Adds student to your help line and notifies them")
                            } else if request.status == .onTheWay && session?.scope == .individual {
                                Button("Start helping") { store.run(.startHelping, requestID: request.id) }
                                    .buttonStyle(PocketActionStyle())
                            }
                            Button("Reply") { openPrivateReply(to: request.student, source: .helpRequest(request.id)) }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: parchment))
                            Button("Resolve") { store.run(.resolve, requestID: request.id) }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: parchment))
                        }.font(.caption.weight(.semibold))
                    }.padding(.vertical, 5)
                }
            }
            Section("Practice events") {
                Button("Sample help request") { store.sampleRequest(priority: false) }
                Button("Sample priority alert") { store.sampleRequest(priority: true) }
                Button("Add 2 matching help requests") { store.sampleMatchingRequests(count: 2) }
                Button("Add 6 matching help requests") { store.sampleMatchingRequests(count: 6) }
            }
        }.navigationTitle("Today")
    }
    private func connectedQueue(_ snapshot: WatchSnapshot) -> some View {
        List {
            Section {
                Label(store.rehearsalNotice, systemImage: snapshot.actionsPaused == true ? "exclamationmark.triangle" : "link.circle.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(snapshot.actionsPaused == true ? PocketColors.attention : teal)
                HStack {
                    metric("\(snapshot.requests.filter(\.priority).count)", "Priority", color: PocketColors.attention)
                    metric("\(snapshot.requests.filter { $0.status == .waiting }.count)", "Waiting", color: teal)
                    metric("\(snapshot.requests.filter { $0.status == .replied }.count)", "Replied", color: .cyan)
                }
                HStack {
                    metric("\(max(0, (snapshot.helpSessions?.count ?? 0) - 1))", "Help stops in line", color: .cyan)
                    metric(snapshot.helpSessions?.isEmpty == false ? "1" : "0", "Active session", color: .green)
                }
                Label(store.watchStatus, systemImage: "applewatch").font(.caption)
                if store.rehearsalBusy { ProgressView("Updating…") }
                Button("Refresh queue") { Task { await store.refreshRehearsalQueue() } }
                if snapshot.actionsPaused == true {
                    Button("Reconnect rehearsal") { store.connectRehearsalQueue() }
                }
                Button("Disconnect rehearsal") { store.disconnectRehearsalQueue() }
                Text("Only this help queue is connected. Other tabs remain separate practice tools.").font(.caption).foregroundStyle(parchment)
            }
            ForEach(snapshot.topicSuggestions ?? []) { suggestion in
                Section("Similar help") {
                    Text(suggestion.topic).font(.headline).foregroundStyle(teal)
                    Text("\(suggestion.studentCount) students need this help").foregroundStyle(teal)
                    ForEach(suggestion.smallGroupRequestIDs.prefix(5), id: \.self) { id in
                        if let request = snapshot.requests.first(where: { $0.id == id }) {
                            Text(request.teacherLabel).font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                            Text(request.helpMessage ?? "").font(.caption)
                        }
                    }
                    if suggestion.smallGroupCount >= 2 {
                        Button("Help \(suggestion.smallGroupCount) together") { store.runRehearsal(.groupHelp, requestID: suggestion.id) }
                            .buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true)).disabled(!store.rehearsalCanAct)
                    }
                    if suggestion.canHelpWholeClass {
                        Button("Plan class review") { store.runRehearsal(.classHelp, requestID: suggestion.id) }
                            .buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp, fullWidth: true)).disabled(!store.rehearsalCanAct)
                    }
                }
            }
            Section("Help queue") {
                Toggle("Priority only", isOn: $priorityOnly)
                let requests = snapshot.requests.filter { !priorityOnly || $0.priority }
                if requests.isEmpty { Text("No open help requests. Ask for help in the Bobiscool student preview.").foregroundStyle(parchment) }
                ForEach(requests) { request in
                    let session = snapshot.helpSession(for: request.id)
                    VStack(alignment: .leading, spacing: 10) {
                        Text(request.teacherLabel).font(.headline).foregroundStyle(.white)
                        if request.priority { Label("Priority", systemImage: "exclamationmark.circle.fill").font(.caption.weight(.semibold)).foregroundStyle(PocketColors.attention) }
                        Text(request.helpMessage ?? "").font(.body)
                        Text(request.status.displayLabel(position: request.queuePosition)).font(.caption.weight(.semibold))
                            .foregroundStyle(request.status == .helping ? .green : teal)
                        if let session, session.scope != .individual {
                            Text(session.scope.title).font(.caption).foregroundStyle(teal)
                            if session.requestIDs.first == request.id {
                                if request.status == .onTheWay {
                                    Button("Start group help") { store.runRehearsal(.startHelping, requestID: session.id) }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp))
                                } else if request.status == .helping {
                                    Button("Finish group help") { store.runRehearsal(.finishSession, requestID: session.id) }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp))
                                }
                            }
                        }
                        HStack {
                            if request.status.canJoinHelpLine {
                                Button("I’m coming") { store.runRehearsal(.coming, requestID: request.id) }.buttonStyle(PocketActionStyle())
                            } else if request.status == .onTheWay && session?.scope == .individual {
                                Button("Start helping") { store.runRehearsal(.startHelping, requestID: request.id) }.buttonStyle(PocketActionStyle(fill: PocketColors.replySend))
                            }
                            Menu("Quick reply") {
                                ForEach(PocketState.quickReplies, id: \.self) { reply in
                                    Button(reply) { store.runRehearsal(.quickReply, requestID: request.id, value: reply) }
                                }
                            }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: teal))
                            Button("Resolve") { store.runRehearsal(.resolve, requestID: request.id) }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: parchment))
                        }.font(.caption.weight(.semibold))
                    }.padding(.vertical, 5).disabled(!store.rehearsalCanAct)
                }
            }
        }.navigationTitle("Bobiscool help")
    }
    private func groupSessionControls(_ session: HelpSession, status: RequestStatus) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("\(session.scope.title) · \(session.requestIDs.count) requests").font(.headline).foregroundStyle(PocketColors.sharedHelp)
            if let topic = session.topic {
                Text("Help focus: \(topic)")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(parchment)
            }
            if status == .onTheWay {
                Button(session.scope == .wholeClass ? "Start class review" : "Start group help") {
                    store.run(.startHelping, requestID: session.id)
                }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp))
            } else if status == .helping {
                Button(session.scope == .wholeClass ? "Finish class review" : "Finish group help") {
                    store.run(.finishSession, requestID: session.id)
                }.buttonStyle(PocketActionStyle(fill: PocketColors.sharedHelp))
            }
        }
        .padding(.vertical, 4)
    }
    private var activeStudent: String { store.state.current.students.contains(student) ? student : store.state.current.students[0] }

    private func openPrivateReply(to recipient: String, source: PrivateReplySource) {
        student = recipient
        draft = ""
        replyError = ""
        showOtherReplies = false
        privateReplyTarget = store.state.privateReplyTarget(to: recipient, source: source)
    }
    private func privateReplyComposer(_ target: PrivateReplyTarget) -> some View {
        let context = store.state.privateReplyContext(target)
        let suggestions = store.state.privateReplySuggestions(target)
        let approvedText = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        return VStack(spacing: 0) {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("To: \(store.state.current.teacherLabel(for: target.student))").font(.title2.weight(.bold)).foregroundStyle(.white)
                        Text(store.state.current.name).font(.subheadline).foregroundStyle(parchment)
                        if let context, !context.isEmpty {
                            Text(target.source.title).font(.subheadline.weight(.semibold))
                                .foregroundStyle(teal)
                            Text(context).font(.body).foregroundStyle(parchment)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }.padding(.vertical, 4)
                    if let concern = store.state.counselorConcernContext(target) {
                        Button {
                            counselorFromReply = concern
                        } label: {
                            Label("Contact counselor", systemImage: "envelope")
                        }
                        .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.sharedHelp))
                    }
                    if let parent = store.state.parentContactContext(to: target.student, source: target.source),
                       target.source != .newMessage {
                        Button {
                            parentFromReply = parent
                        } label: {
                            Label("Contact parent", systemImage: "person.2")
                        }
                        .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.sharedHelp))
                    }
                }
                if let suggestions {
                    Section("Recommended responses") {
                        ForEach(suggestions.recommended, id: \.self) { response in
                            privateReplyChoice(response)
                        }
                    }
                    Section {
                        DisclosureGroup("Other responses", isExpanded: $showOtherReplies) {
                            ForEach(suggestions.alternatives, id: \.self) { response in
                                privateReplyChoice(response)
                            }
                        }.foregroundStyle(parchment).tint(teal)
                    }
                } else {
                    Text("This conversation is no longer available. Cancel and reopen it.").foregroundStyle(parchment)
                }
            }
            VStack(alignment: .leading, spacing: 9) {
                Text("Your reply").font(.headline).foregroundStyle(teal)
                TextField("Type your own or edit a suggested response", text: $draft, axis: .vertical)
                    .lineLimit(2...5)
                    .foregroundStyle(.white)
                    .padding(10)
                    .background(PocketColors.quietAction, in: RoundedRectangle(cornerRadius: 12))
                if approvedText.count > 400 {
                    Text("Please shorten the reply to 400 characters.").font(.caption).foregroundStyle(PocketColors.attention)
                }
                if !replyError.isEmpty {
                    Text(replyError).font(.caption.weight(.semibold)).foregroundStyle(PocketColors.attention)
                }
                Button("Approve & send") {
                    if store.approveReply(draft, target: target) {
                        draft = ""
                        privateReplyTarget = nil
                    } else {
                        replyError = "Not sent. Check the recipient and reply, or reopen the conversation."
                    }
                }
                .buttonStyle(PocketActionStyle(fill: PocketColors.replySend, fullWidth: true))
                .disabled(context == nil || approvedText.isEmpty || approvedText.count > 400)
                Text("Suggestions are drafts. Nothing is sent until you approve.")
                    .font(.caption).foregroundStyle(parchment)
            }
            .padding()
            .background(navy)
        }
        .sheet(item: $counselorFromReply) { context in
            CounselorEmailView(context: context)
        }
        .sheet(item: $parentFromReply) { context in
            ParentSquareMessageView(context: context, signature: savedTeacherSignature)
        }
    }
    private func parentButton(to student: String, source: PrivateReplySource = .newMessage) -> some View {
        Button {
            parentContact = source == .newMessage
                ? store.state.preferredParentContactPreview(to: student)
                : store.state.parentContactContext(to: student, source: source)
        } label: {
            Label("Contact parent", systemImage: "person.2")
        }
        .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.sharedHelp))
        .disabled(store.state.current.parentNames[student]?.displayName == nil)
        .accessibilityHint(store.state.current.parentNames[student]?.displayName == nil
                           ? "Student name unavailable" : "Create a parent message to review, copy, and open ParentSquare")
    }
    private func openCounselor(to student: String, source: PrivateReplySource) {
        let target = store.state.privateReplyTarget(to: student, source: source)
        counselorContext = store.state.counselorConcernContext(target)
    }
    private func counselorButton(to student: String, source: PrivateReplySource) -> some View {
        Button {
            openCounselor(to: student, source: source)
        } label: {
            Label("Contact counselor", systemImage: "envelope")
        }
        .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.sharedHelp))
        .disabled(store.state.current.parentNames[student]?.displayName == nil)
        .accessibilityHint("Opens a private email draft for teacher review")
    }
    private func privateReplyChoice(_ response: String) -> some View {
        Button {
            draft = response
            replyError = ""
        } label: {
            HStack(alignment: .top, spacing: 10) {
                Text(response)
                    .font(.body)
                    .foregroundStyle(parchment)
                    .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
                Image(systemName: draft == response ? "checkmark.circle.fill" : "plus.circle")
                    .foregroundStyle(teal)
                    .accessibilityHidden(true)
            }.padding(.vertical, 5)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityHint("Copies this response into your editable draft without sending")
    }
    private var messages: some View {
        List {
            if !store.state.unansweredPrivateMessages.isEmpty {
                Section("New student messages") {
                    ForEach(store.state.unansweredPrivateMessages) { note in
                        VStack(alignment: .leading, spacing: 7) {
                            Text(store.state.current.teacherLabel(for: note.student)).font(.headline).foregroundStyle(.white)
                            Text(note.text).font(.body).foregroundStyle(parchment)
                            Button("Reply") { openPrivateReply(to: note.student, source: .message(note.id)) }
                                .buttonStyle(PocketActionStyle())
                            counselorButton(to: note.student, source: .message(note.id))
                            parentButton(to: note.student, source: .message(note.id))
                        }.padding(.vertical, 4)
                    }
                }
            }
            Section {
                Picker("Student", selection: Binding(get: {activeStudent}, set: { student = $0 })) {
                    ForEach(store.state.current.students, id: \.self) { Text(store.state.current.teacherLabel(for: $0)).tag($0) }
                }
                Button("Write private message") { openPrivateReply(to: activeStudent, source: .newMessage) }
                    .buttonStyle(PocketActionStyle())
                parentButton(to: activeStudent)
            }
            Section("Private conversation") {
                let notes = store.state.current.messages.filter { $0.student == activeStudent }
                if notes.isEmpty { Text("No practice messages yet.").foregroundStyle(parchment) }
                ForEach(notes) { note in
                    VStack(alignment: .leading, spacing: 6) {
                        Text(note.fromTeacher ? "Teacher" : store.state.current.teacherLabel(for: note.student))
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(note.fromTeacher ? teal : .white)
                        Text(note.text).foregroundStyle(parchment)
                        if !note.fromTeacher {
                            Button(store.state.hasMessageResponse(note) ? "Reply again" : "Reply") {
                                openPrivateReply(to: note.student, source: .message(note.id))
                            }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: parchment))
                            counselorButton(to: note.student, source: .message(note.id))
                            parentButton(to: note.student, source: .message(note.id))
                        }
                    }.padding(.vertical, 4)
                }
            }
            Section("Practice events") {
                Button("Sample student message / reply") { store.sampleStudentMessage(to: activeStudent) }
            }
        }.navigationTitle("Messages")
    }
    private var moods: some View {
        let checkIns = store.state.current.moods.sorted { a, b in
            let aWaits = a.wantsPrivateFollowUp && !store.state.hasCheckInResponse(a)
            let bWaits = b.wantsPrivateFollowUp && !store.state.hasCheckInResponse(b)
            return aWaits != bWaits ? aWaits && !bWaits : a.id < b.id
        }
        return List {
            Section("Student-shared check-ins") {
                Text("Feelings shared voluntarily; not diagnoses.").font(.footnote).foregroundStyle(parchment)
                if checkIns.isEmpty { Text("No check-ins yet.") }
                ForEach(checkIns) { mood in
                    let responded = store.state.hasCheckInResponse(mood)
                    VStack(alignment: .leading, spacing: 8) {
                        Text(store.state.current.teacherLabel(for: mood.student)).font(.headline).foregroundStyle(.white)
                        Text(mood.mood).font(.body).foregroundStyle(parchment)
                        if let message = mood.message, !message.isEmpty {
                            Text(message).font(.body).foregroundStyle(.white)
                        }
                        if responded {
                            Label("Private reply sent", systemImage: "checkmark.circle.fill")
                                .font(.subheadline.weight(.semibold)).foregroundStyle(.green)
                        } else if mood.wantsPrivateFollowUp {
                            Label("Private follow-up requested", systemImage: "bubble.left.fill")
                                .font(.subheadline.weight(.semibold)).foregroundStyle(teal)
                        }
                        Button(responded ? "Follow up again" : "Private follow-up") {
                            openPrivateReply(to: mood.student, source: .checkIn(mood.id))
                        }.buttonStyle(PocketActionStyle())
                        counselorButton(to: mood.student, source: .checkIn(mood.id))
                        parentButton(to: mood.student, source: .checkIn(mood.id))
                    }.padding(.vertical, 4)
                }
            }
            Section("Practice events") {
                Picker("Student", selection: Binding(get: { activeStudent }, set: { student = $0 })) {
                    ForEach(store.state.current.students, id: \.self) { Text(store.state.current.teacherLabel(for: $0)).tag($0) }
                }
                Picker("Feeling", selection: $practiceMood) {
                    ForEach(CheckInMood.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                }
                TextField("Practice student message (optional)", text: $practiceCheckInMessage, axis: .vertical)
                    .lineLimit(2...4).foregroundStyle(.white)
                Button("Add practice check-in") {
                    store.sampleCheckIn(to: activeStudent, mood: practiceMood, message: practiceCheckInMessage)
                    practiceCheckInMessage = ""
                }.buttonStyle(PocketActionStyle())
                    .disabled(practiceCheckInMessage.count > 1500)
            }
        }.navigationTitle("Check-ins")
    }
    private var timer: some View {
        List {
            Section("Remaining") {
                TimelineView(.periodic(from: .now, by: 1)) { context in
                    Text(clockText(store.state.current.timer.seconds(at: context.date))).font(.system(size: 60, weight: .bold, design: .monospaced)).foregroundStyle(teal).frame(maxWidth: .infinity).accessibilityLabel("Time remaining")
                }
                if store.state.current.timer.finished { Text("Time is up").foregroundStyle(PocketColors.attention) }
                HStack {
                    Button(store.state.current.timer.deadline == nil ? "Start" : "Pause") { store.run(.timerToggle) }.buttonStyle(PocketActionStyle())
                    Button("Reset") { store.run(.timerReset) }.buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: parchment))
                }
            }
            Section("Set minutes") {
                ForEach([1, 5, 10, 15, 20, 30], id: \.self) { minutes in Button("\(minutes) min") { store.setTimer(minutes) } }
            }
        }.navigationTitle("Class timer")
    }
    private var settings: some View {
        List {
            Section("School connection") {
                Button("Connect teacher account") { showSchoolConnection = true }
                Text("Fictional classroom inbox and approved reply pilot. Practice mode remains separate.").font(.footnote)
            }
            Section("Apple Watch") {
                Label(store.watchStatus, systemImage: "applewatch")
                Button("Refresh watch connection") { store.publish() }
                Text("The watch receives fictional help-request text and queue status so you can reply in context. Private conversations and mood check-ins stay on the iPhone.").font(.footnote)
            }
            Section("School counselor email") {
                CounselorEmailPreferences()
            }
            Section("Practice notification settings") {
                ForEach(AlertKind.allCases) { kind in
                    Toggle(kind.title, isOn: Binding(get: {store.state.alerts.contains(kind)}, set: {_ in store.toggleAlert(kind)}))
                }
                Button("Allow notifications") { store.requestNotifications() }
                Text(store.notificationStatus).font(.caption)
                Button("Schedule a practice alert") { store.alert(.priority) }
                Text("Actual Watch mirroring follows iPhone and Watch notification settings. This demo schedules local notifications only.").font(.footnote).foregroundStyle(.secondary)
            }
            if !store.notice.isEmpty { Section("Status") { Text(store.notice) } }
        }.navigationTitle("Settings")
    }
    private func metric(_ count: String, _ label: String, color: Color) -> some View {
        VStack(alignment: .leading) {
            Text(count).font(.title.weight(.bold)).foregroundStyle(color)
            Text(label).font(.caption2).foregroundStyle(.secondary)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

// Only school email preferences are stored on the device; no student text,
// concern history, credentials, or counselor drafts are persisted by the app.
private struct CounselorEmailPreferences: View {
    @AppStorage("teacherPocket.counselorEmail") private var counselorEmail = ""
    @AppStorage("teacherPocket.schoolSenderEmail") private var schoolSenderEmail = ""
    @AppStorage("teacherPocket.emailSignature") private var emailSignature = ""
    var body: some View {
        TextField("Counselor's school email", text: $counselorEmail)
            .keyboardType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
            .foregroundStyle(.white)
        if !counselorEmail.isEmpty && CounselorEmailDraft.address(counselorEmail) == nil {
            Text("Enter one valid counselor email address.").font(.caption).foregroundStyle(PocketColors.attention)
        }
        TextField("Your school email (optional)", text: $schoolSenderEmail)
            .keyboardType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
            .foregroundStyle(.white)
        if !schoolSenderEmail.isEmpty && CounselorEmailDraft.address(schoolSenderEmail) == nil {
            Text("Enter a valid sending address or leave it blank.").font(.caption).foregroundStyle(PocketColors.attention)
        }
        TextField("Your name for email signature (optional)", text: $emailSignature)
            .textInputAutocapitalization(.words).foregroundStyle(.white)
        if emailSignature.count > 120 {
            Text("Please shorten your signature to 120 characters.").font(.caption).foregroundStyle(PocketColors.attention)
        }
        Text("Verify these school addresses before sending. Your preferred sending address requests the school account in Apple Mail; check the actual From account there. Practice only: use a test recipient.")
            .font(.footnote).foregroundStyle(parchment)
    }
}

@MainActor private struct CounselorEmailView: View {
    @Environment(\.dismiss) private var dismiss
    @AppStorage("teacherPocket.counselorEmail") private var counselorEmail = ""
    @AppStorage("teacherPocket.schoolSenderEmail") private var schoolSenderEmail = ""
    @AppStorage("teacherPocket.emailSignature") private var emailSignature = ""
    let context: CounselorConcernContext
    @State private var concern = ""
    @State private var includeSource = false
    @State private var includeClass = true
    @State private var includeFollowUp = false
    @State private var observation = ""
    @State private var mailDraft: CounselorEmailDraft?
    @State private var mailStatus = ""
    private var preview: CounselorEmailDraft? {
        CounselorEmailDraft.make(context: context, recipient: counselorEmail,
                                 preferredSender: schoolSenderEmail, concern: concern,
                                 includeSource: includeSource, includeClass: includeClass,
                                 includeFollowUp: includeFollowUp, observation: observation,
                                 signature: emailSignature)
    }
    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 6) {
                        Label("Private student concern", systemImage: "envelope")
                            .font(.headline).foregroundStyle(PocketColors.sharedHelp)
                        Text(context.studentDisplayName).font(.title2.bold()).foregroundStyle(.white)
                        Text(context.className).foregroundStyle(parchment)
                        Text("Practice only • fictional students").font(.caption.weight(.semibold)).foregroundStyle(teal)
                    }.padding(.vertical, 4)
                    Text("For an immediate safety concern, contact school staff directly rather than waiting for email.").font(.footnote).foregroundStyle(parchment)
                }
                Section("School email") {
                    if let recipient = CounselorEmailDraft.address(counselorEmail),
                       schoolSenderEmail.isEmpty || CounselorEmailDraft.address(schoolSenderEmail) != nil {
                        LabeledContent("To") { Text(recipient).foregroundStyle(.white).textSelection(.enabled) }
                        if let sender = CounselorEmailDraft.address(schoolSenderEmail) {
                            LabeledContent("Preferred From") { Text(sender).foregroundStyle(parchment) }
                        }
                        DisclosureGroup("Edit saved email settings") { CounselorEmailPreferences() }
                    } else {
                        CounselorEmailPreferences()
                    }
                }
                Section("Details to include") {
                    Toggle("Include class", isOn: $includeClass)
                    Text(context.sourceTitle).font(.caption.weight(.semibold)).foregroundStyle(teal)
                    Text(context.sourceText).foregroundStyle(parchment).fixedSize(horizontal: false, vertical: true)
                    Toggle(context.privateFollowUpRequested == nil ? "Include this student message" : "Include reported mood", isOn: $includeSource)
                    if let requested = context.privateFollowUpRequested {
                        Text("Private follow-up requested: \(requested ? "Yes" : "No")").foregroundStyle(parchment)
                        Toggle("Include follow-up request", isOn: $includeFollowUp)
                    }
                    Text("Mood, message and follow-up details are off by default. Share only what the counselor needs.").font(.footnote).foregroundStyle(parchment)
                }
                Section("Teacher's observation (optional)") {
                    TextField("Describe only what you observed or the student told you", text: $observation, axis: .vertical)
                        .lineLimit(3...6).foregroundStyle(.white)
                    if observation.count > 1500 {
                        Text("Please shorten your observation to 1,500 characters.").font(.caption).foregroundStyle(PocketColors.attention)
                    }
                }
                Section("Requested support") {
                    ForEach(CounselorEmailDraft.quickRequests, id: \.self) { request in
                        Button {
                            concern = request
                        } label: {
                            HStack(alignment: .top) {
                                Text(request).foregroundStyle(parchment).fixedSize(horizontal: false, vertical: true)
                                Spacer(minLength: 8)
                                Image(systemName: concern == request ? "checkmark.circle.fill" : "plus.circle")
                                    .foregroundStyle(teal).accessibilityHidden(true)
                            }
                        }.buttonStyle(.plain)
                        .accessibilityHint("Adds this suggestion to your editable email draft")
                    }
                    TextField("Write or edit your request", text: $concern, axis: .vertical)
                        .lineLimit(3...8).foregroundStyle(.white)
                    if concern.count > 1500 {
                        Text("Please shorten your concern to 1,500 characters.").font(.caption).foregroundStyle(PocketColors.attention)
                    }
                }
                Section("Review email") {
                    if let draft = preview {
                        Text("Subject: \(draft.subject)").font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                        Text(draft.body).foregroundStyle(parchment).fixedSize(horizontal: false, vertical: true)
                        Button("Open school email draft") {
                            if MFMailComposeViewController.canSendMail() { mailDraft = draft }
                        }.buttonStyle(PocketActionStyle(fullWidth: true))
                            .disabled(!MFMailComposeViewController.canSendMail())
                        if !MFMailComposeViewController.canSendMail() {
                            Text("Mail isn't configured on this device. You can review the practice draft here. Use a Mail-enabled iPhone for sending.").font(.footnote).foregroundStyle(parchment)
                        } else {
                            Text("Nothing is sent until you verify the recipient and school From account, then tap Send in Mail.").font(.footnote).foregroundStyle(parchment)
                        }
                    } else {
                        Text("Enter a valid counselor email and select or write a support request. Check the length of any observation or signature.").font(.footnote).foregroundStyle(parchment)
                    }
                    if !mailStatus.isEmpty { Text(mailStatus).font(.footnote).foregroundStyle(parchment) }
                }
            }
            .navigationTitle("Contact counselor")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Done") { dismiss() } }
            }
        }
        .preferredColorScheme(.dark)
        .tint(teal)
        .sheet(item: $mailDraft) { draft in
            CounselorMailComposer(draft: draft) { result in
                mailDraft = nil
                switch result {
                case .cancelled: mailStatus = "Cancelled. No email sent."
                case .saved: mailStatus = "Draft saved in Mail. Not sent."
                case .sent: mailStatus = "Mail accepted the practice message for sending."
                case .failed: mailStatus = "Mail couldn't send the message. Check your school account."
                @unknown default: mailStatus = "Mail closed. Check Mail for its status."
                }
            }
        }
    }
}

@MainActor private struct CounselorMailComposer: UIViewControllerRepresentable {
    let draft: CounselorEmailDraft
    let completed: (MFMailComposeResult) -> Void
    func makeCoordinator() -> Coordinator { Coordinator(completed: completed) }
    func makeUIViewController(context: Context) -> MFMailComposeViewController {
        let controller = MFMailComposeViewController()
        controller.mailComposeDelegate = context.coordinator
        controller.setToRecipients([draft.recipient])
        if let sender = draft.preferredSender { controller.setPreferredSendingEmailAddress(sender) }
        controller.setSubject(draft.subject)
        controller.setMessageBody(draft.body, isHTML: false)
        return controller
    }
    func updateUIViewController(_ uiViewController: MFMailComposeViewController, context: Context) {}
    @MainActor final class Coordinator: NSObject, MFMailComposeViewControllerDelegate {
        let completed: (MFMailComposeResult) -> Void
        init(completed: @escaping (MFMailComposeResult) -> Void) { self.completed = completed }
        nonisolated func mailComposeController(_ controller: MFMailComposeViewController, didFinishWith result: MFMailComposeResult, error: Error?) {
            let outcome = error == nil ? result : .failed
            Task { @MainActor [weak self] in self?.completed(outcome) }
        }
    }
}

// The handoff needs no ParentSquare credentials or undocumented API. The only
// opened URL is ParentSquare's public sign-in page; no student data is in it.
@MainActor private struct ParentSquareMessageView: View {
    @EnvironmentObject private var store: PhoneStore
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @State private var context: ParentContactContext
    @State private var input: ParentMessageInput
    @State private var draftText = ""
    @State private var generatedFor: ParentMessageInput?
    @State private var status = ""
    @State private var showReview = false

    init(context: ParentContactContext, signature: String) {
        _context = State(initialValue: context)
        let reason: ParentMessageReason
        switch context.source {
        case .checkIn:
            switch context.reportedMood?.lowercased() {
            case "excited", "happy": reason = .celebrate
            case "worried", "sad", "angry": reason = .concern
            default: reason = .custom
            }
        case .message: reason = .custom
        default: reason = .celebrate
        }
        _input = State(initialValue: ParentMessageInput(reason: reason, signature: signature))
    }

    private var generatedDraft: String? {
        store.state.parentMessageDraft(context, input: input)
    }
    private var approvedCopyText: String? {
        guard generatedFor == input, store.state.isCurrentParentContact(context) else { return nil }
        return ParentMessageDraft.copyText(draftText)
    }
    private var signatureInvalid: Bool { input.signature.trimmingCharacters(in: .whitespacesAndNewlines).count > 120 }
    private var hasStudentContext: Bool { context.reportedMood != nil || context.studentMessage != nil }

    private var sourceOptions: [ParentContactContext] {
        guard context.session == store.state.session, context.classID == store.state.current.id else { return [] }
        return store.state.parentContactOptions(to: context.student)
    }

    private func sourceTitle(_ item: ParentContactContext) -> String {
        switch item.source {
        case .checkIn: return "Check-in: " + (item.reportedMood ?? "Feeling")
        case .message: return "Private student message"
        default: return "No check-in or written message yet"
        }
    }

    private func selectSource(_ item: ParentContactContext) {
        guard store.state.isCurrentParentContact(item) else { return }
        context = item
        // Never carry an approval or a summary over to a different message.
        input.clearStudentSharing()
        draftText = ""
        generatedFor = nil
        status = ""
    }

    private var sharingSection: some View {
        Section {
            Text(sourceTitle(context))
                .font(.caption.weight(.semibold))
                .foregroundStyle(PocketColors.sharedHelp)
            Toggle(isOn: $input.includeMood) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Include mood").font(.headline).foregroundStyle(.white)
                    Text(context.reportedMood ?? "No mood reported")
                        .foregroundStyle(parchment)
                }
            }
            .toggleStyle(.switch)
            .tint(PocketColors.sharedHelp)
            .disabled(context.reportedMood == nil)
            Toggle(isOn: $input.includeStudentMessage) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Include student message").font(.headline).foregroundStyle(.white)
                    Text(context.studentMessage ?? "No written message for this response")
                        .foregroundStyle(parchment)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .toggleStyle(.switch)
            .tint(PocketColors.sharedHelp)
            .disabled(context.studentMessage == nil)
            if let words = context.studentMessage, input.includeStudentMessage {
                Picker("Message format", selection: Binding(
                    get: { input.messageSharing },
                    set: { choice in
                        input.messageSharing = choice
                        if choice == .summary, input.messageSummary.isEmpty,
                           let suggestion = ParentMessageDraft.suggestedSummary(for: words) {
                            input.messageSummary = suggestion
                        }
                        status = ""
                    }
                )) {
                    Text("Exact words").tag(ParentMessageSharing.quote)
                    Text("Summary").tag(ParentMessageSharing.summary)
                }
                .pickerStyle(.segmented)
                if input.messageSharing == .summary {
                    TextField("Write or review a factual summary", text: $input.messageSummary, axis: .vertical)
                        .lineLimit(3...6).foregroundStyle(.white)
                    if input.messageSummary.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                        Text("Enter a brief summary, or select Exact words.")
                            .font(.footnote).foregroundStyle(parchment)
                    }
                } else {
                    Text("The student's exact words will be included. Review for private or identifying details.")
                        .font(.footnote).foregroundStyle(PocketColors.attention)
                }
            }
            Text("Turn on either switch, both, or neither. Both are off by default.")
                .font(.footnote).foregroundStyle(parchment)
            if !store.state.isCurrentParentContact(context) {
                Text("This response changed. Choose a current response below or reopen Contact parent.")
                    .font(.footnote).foregroundStyle(PocketColors.attention)
            }
        } header: {
            Text("Choose what to share").foregroundStyle(PocketColors.sharedHelp)
        }
    }

    private var sourceSelectionSection: some View {
        Section("Choose a different check-in or message") {
            ForEach(sourceOptions, id: \.source) { item in
                Button {
                    selectSource(item)
                } label: {
                    HStack(alignment: .top, spacing: 12) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(sourceTitle(item)).font(.subheadline.bold())
                                .foregroundStyle(.white)
                            if let words = item.studentMessage {
                                Text(words).font(.subheadline).foregroundStyle(parchment)
                                    .lineLimit(2)
                            }
                        }
                        Spacer(minLength: 4)
                        Image(systemName: item.source == context.source ? "checkmark.circle.fill" : "circle")
                            .foregroundStyle(PocketColors.sharedHelp)
                    }
                    .padding(.vertical, 6)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(item.source == context.source ? .isSelected : [])
            }
            Text("Selecting a response previews it and resets both sharing switches.")
                .font(.footnote).foregroundStyle(parchment)
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                List {
                    Section {
                        VStack(alignment: .leading, spacing: 6) {
                            Label("ParentSquare message", systemImage: "person.2")
                                .font(.headline).foregroundStyle(PocketColors.sharedHelp)
                            Text(context.studentDisplayName).font(.title2.bold()).foregroundStyle(.white)
                            Text(context.className).foregroundStyle(parchment)
                            Text("Practice only • fictional students").font(.caption.weight(.semibold)).foregroundStyle(teal)
                        }.padding(.vertical, 4)
                    }
                    sharingSection
                    if sourceOptions.count > 1 || (!sourceOptions.isEmpty && !sourceOptions.contains(where: { $0.source == context.source })) || (!sourceOptions.isEmpty && !store.state.isCurrentParentContact(context)) {
                        sourceSelectionSection
                    }
                    Section("Reason for contacting parent") {
                        ForEach(ParentMessageReason.allCases) { reason in
                            Button {
                                input.reason = reason
                                status = ""
                            } label: {
                                HStack {
                                    Text(reason.rawValue).foregroundStyle(parchment)
                                    Spacer()
                                    Image(systemName: input.reason == reason ? "checkmark.circle.fill" : "circle")
                                        .foregroundStyle(input.reason == reason ? teal : parchment)
                                        .accessibilityHidden(true)
                                }.padding(.vertical, 4)
                            }
                            .buttonStyle(.plain)
                            .accessibilityAddTraits(input.reason == reason ? .isSelected : [])
                        }
                    }
                    Section("Personalize the message") {
                        Text(hasStudentContext ? "Teacher observations (optional)" : input.reason.prompt).font(.subheadline.weight(.semibold)).foregroundStyle(parchment)
                        TextField("Enter your own specific details", text: $input.details, axis: .vertical)
                            .lineLimit(3...6).foregroundStyle(.white)
                        TextField(input.reason.nextStepPrompt, text: $input.nextStep, axis: .vertical)
                            .lineLimit(2...4).foregroundStyle(.white)
                        TextField("Your name (optional)", text: $input.signature)
                            .textInputAutocapitalization(.words).foregroundStyle(.white)
                        if input.details.count > 1500 || input.messageSummary.count > 1500 || input.nextStep.count > 1000 || signatureInvalid {
                            Text("Shorten details and summary to 1,500 characters each, next steps to 1,000, and your name to 120.")
                                .font(.footnote).foregroundStyle(PocketColors.attention)
                        }
                        Text(hasStudentContext
                             ? "Only the information you choose and the details you enter will be included."
                             : "Only the selected fictional student, class and the details you enter are used unless you choose a student response to include.")
                            .font(.footnote).foregroundStyle(parchment)
                        if generatedDraft == nil && hasStudentContext {
                            Text("Select information to share or add your own observations. Keep the generated message under 4,000 characters.")
                                .font(.footnote).foregroundStyle(parchment)
                        }
                    }
                    Section {
                        Text("Use only the student's first name and last initial in your observations and edits. Review any quotation for identifying details.")
                            .font(.footnote).foregroundStyle(parchment)
                        Text("ParentSquare is the sending app. Select and verify the student's guardian there, paste the reviewed message, and send only when ready. Attach photos in ParentSquare if appropriate. Nothing is sent by Teacher Pocket.")
                            .font(.footnote).foregroundStyle(parchment)
                        if !status.isEmpty { Text(status).font(.footnote).foregroundStyle(PocketColors.sharedHelp) }
                    }
                }
                VStack(alignment: .leading, spacing: 8) {
                    Button(generatedFor == nil ? "Generate message" : "Regenerate message") {
                        if let message = generatedDraft {
                            draftText = message
                            generatedFor = input
                            status = ""
                            showReview = true
                        }
                    }.buttonStyle(PocketActionStyle(fullWidth: true))
                        .disabled(generatedDraft == nil)
                    if approvedCopyText != nil {
                        Button("Return to reviewed draft") { showReview = true }
                            .buttonStyle(PocketActionStyle(fill: PocketColors.quietAction, ink: PocketColors.sharedHelp, fullWidth: true))
                    }
                }.padding().background(navy)
            }
            .onAppear {
                // If opened from a blank/general contact, load the available
                // response immediately without authorizing either share switch.
                if context.source == .newMessage,
                   store.state.isCurrentParentContact(context),
                   let preferred = store.state.preferredParentContactPreview(to: context.student),
                   preferred.source != .newMessage {
                    selectSource(preferred)
                }
            }
            .navigationDestination(isPresented: $showReview) {
                review
            }
            .navigationTitle("Contact parent")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Done") { dismiss() } }
            }
        }
        .tint(teal).preferredColorScheme(.dark)
    }

    private var review: some View {
        VStack(spacing: 0) {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text(context.studentDisplayName).font(.title2.bold()).foregroundStyle(.white)
                    Text(input.reason.rawValue).font(.subheadline.weight(.semibold)).foregroundStyle(PocketColors.sharedHelp)
                    Text(ParentMessageDraft.practiceLabel)
                        .font(.caption.weight(.semibold)).foregroundStyle(teal)
                    TextEditor(text: $draftText)
                        .frame(minHeight: 300)
                        .foregroundStyle(.white)
                        .scrollContentBackground(.hidden)
                        .padding(10)
                        .background(PocketColors.quietAction, in: RoundedRectangle(cornerRadius: 12))
                        .accessibilityLabel("Editable parent message")
                    if approvedCopyText == nil {
                        Text("Enter a nonempty message of no more than 4,000 characters, or return to regenerate.")
                            .font(.footnote).foregroundStyle(PocketColors.attention)
                    }
                    Text("After copying, choose the correct guardian in ParentSquare, paste the message and manually send it. Teacher Pocket does not send it for you.")
                        .font(.footnote).foregroundStyle(parchment)
                    if !status.isEmpty { Text(status).font(.footnote).foregroundStyle(PocketColors.sharedHelp) }
                }.padding()
            }
            VStack(alignment: .leading, spacing: 8) {
                Button {
                    guard let copy = approvedCopyText,
                          let url = URL(string: "https://www.parentsquare.com/signin") else { return }
                    // Explicit teacher action only; prevent Universal Clipboard
                    // syncing and expire the local copy after five minutes.
                    UIPasteboard.general.setItems(
                        [[UTType.plainText.identifier: copy]],
                        options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(300)]
                    )
                    status = "Message copied. Select the correct guardian in ParentSquare and paste."
                    openURL(url) { accepted in
                        if !accepted {
                            status = "Message copied. Open ParentSquare manually and paste within five minutes."
                        }
                    }
                } label: {
                    Label("Copy message & open ParentSquare", systemImage: "doc.on.clipboard")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(PocketActionStyle(fullWidth: true))
                .disabled(approvedCopyText == nil)
                Text("Local copy expires in 5 minutes. Review before copying.")
                    .font(.caption).foregroundStyle(parchment)
            }.padding().background(navy)
        }.background(Color.black)
            .navigationTitle("Review parent message")
            .navigationBarTitleDisplayMode(.inline)
    }

}
