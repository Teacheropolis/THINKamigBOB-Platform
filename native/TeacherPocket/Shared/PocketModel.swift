import Foundation

// Fictional development data only. No student information or credentials are persisted.
enum Availability: String, Codable, CaseIterable { case available = "Available", helping = "Helping", busy = "Busy" }
enum RequestStatus: String, Codable {
    case waiting, replied, queued, onTheWay, helping, resolved
    var label: String {
        switch self {
        case .waiting: "Waiting for help"
        case .replied: "Replied · still open"
        case .queued: "In line"
        case .onTheWay: "Teacher on the way"
        case .helping: "Helping"
        case .resolved: "Resolved"
        }
    }
    var canJoinHelpLine: Bool { self == .waiting || self == .replied }
    var isActiveHelp: Bool { self == .onTheWay || self == .helping }
    func displayLabel(position: Int?) -> String {
        guard self == .queued, let position else { return label }
        return position == 1 ? "Next in line" : "#\(position) in line"
    }
}
enum AlertKind: String, Codable, CaseIterable, Identifiable {
    case help, priority, message, mood, timer
    var id: String { rawValue }
    var title: String {
        switch self { case .help: "Help requests"; case .priority: "Priority alerts"; case .message: "Private messages"; case .mood: "Mood check-ins"; case .timer: "Class timer" }
    }
}
struct HelpRequest: Codable, Identifiable, Equatable {
    var id: String
    var student: String
    var reason: String
    var priority: Bool
    var status: RequestStatus = .waiting
    var topic: String? = nil
}
struct PocketNote: Codable, Identifiable, Equatable {
    var id = UUID()
    var student: String
    var text: String
    var fromTeacher: Bool
    var replyToCheckInID: String? = nil
    var replyToMessageID: UUID? = nil
}
struct MoodCheck: Codable, Identifiable, Equatable {
    var id: String
    var student: String
    var mood: String
    var privateFollowUpRequested: Bool? = nil
    var message: String? = nil
    var wantsPrivateFollowUp: Bool { privateFollowUpRequested == true }
}

// Phone-only reply context. Never included in the WatchSnapshot.
enum PrivateReplySource: Hashable {
    case checkIn(String), message(UUID), helpRequest(String), newMessage
    var title: String {
        switch self {
        case .checkIn: "Student check-in"
        case .message: "Student message"
        case .helpRequest: "Help request"
        case .newMessage: "New private message"
        }
    }
}
struct PrivateReplyTarget: Identifiable, Equatable {
    let id = UUID()
    let session: UUID
    let classID: String
    let student: String
    let source: PrivateReplySource
}
// A teacher chooses a single student context. Nothing is automatically emailed,
// recorded as a referral, or included in a WatchSnapshot.
struct CounselorConcernContext: Identifiable, Equatable {
    let id = UUID()
    let student: String // Internal Bob alias
    let studentDisplayName: String
    let className: String
    let sourceTitle: String
    let sourceText: String
    let privateFollowUpRequested: Bool?
}
struct CounselorEmailDraft: Identifiable, Equatable {
    let id = UUID()
    let recipient: String
    let preferredSender: String?
    let subject: String
    let body: String

    // One ordinary school address only: no display names, CC/BCC, separators,
    // header newlines, or URI parameters. Syntax is not a claim of ownership.
    static func address(_ value: String) -> String? {
        let cleaned = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard cleaned.count <= 254,
              cleaned.range(of: #"^[A-Za-z0-9_+%-]+(?:\.[A-Za-z0-9_+%-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$"#,
                            options: .regularExpression) != nil else { return nil }
        return cleaned
    }

    static let quickRequests = [
        "I would appreciate a private check-in with this student.",
        "Could you help me determine the best way to support this student?",
        "I'd like to discuss a concern and plan next steps together."
    ]

    static func make(context: CounselorConcernContext, recipient enteredRecipient: String,
                     preferredSender enteredSender: String, concern: String,
                     includeSource: Bool, includeClass: Bool = true,
                     includeFollowUp: Bool = false, observation: String = "",
                     signature: String = "") -> CounselorEmailDraft? {
        guard let recipient = address(enteredRecipient) else { return nil }
        let senderText = enteredSender.trimmingCharacters(in: .whitespacesAndNewlines)
        let sender = senderText.isEmpty ? nil : address(senderText)
        guard senderText.isEmpty || sender != nil else { return nil }
        let concern = concern.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !concern.isEmpty, concern.count <= 1500 else { return nil }
        let observation = observation.trimmingCharacters(in: .whitespacesAndNewlines)
        let signature = signature.trimmingCharacters(in: .whitespacesAndNewlines)
        guard observation.count <= 1500, signature.count <= 120 else { return nil }
        // Use only teacher-selected facts and teacher-authored observations.
        // No interpretation or conversation history is added automatically.
        var body = "PRACTICE ONLY — fictional classroom data.\n\nHello,\n\nI wanted to bring a student concern to your attention.\n\nStudent: \(context.studentDisplayName)"
        if includeClass {
            body += "\nClass: \(context.className)"
        }
        if includeSource {
            if context.privateFollowUpRequested != nil {
                body += "\nReported mood: \(context.sourceText)"
            } else {
                body += "\n\nSelected student message:\n\(context.sourceText)"
            }
        }
        if includeFollowUp, let requested = context.privateFollowUpRequested {
            body += "\nPrivate follow-up requested: \(requested ? "Yes" : "No")"
        }
        if !observation.isEmpty {
            body += "\n\nTeacher's observation:\n\(observation)"
        }
        body += "\n\nRequested support:\n\(concern)\n\nThank you for your help!"
        if !signature.isEmpty { body += "\n\n\(signature)" }
        return .init(recipient: recipient, preferredSender: sender,
                     subject: "Practice: Confidential student support request", body: body)
    }
}

// ParentSquare handoff is a teacher-authored draft, not a messaging API.
// One explicitly selected source may be reviewed locally. No guardian credentials,
// automatic disclosure, or inbox export.
enum ParentMessageReason: String, CaseIterable, Identifiable {
    case celebrate = "Celebrate a success"
    case concern = "Share a concern"
    case progress = "Learning and progress"
    case custom = "Custom message"

    var id: String { rawValue }
    var prompt: String {
        switch self {
        case .celebrate: "What did the student do well?"
        case .concern: "What did you observe? Describe the situation objectively."
        case .progress: "What is the student learning or working on?"
        case .custom: "What would you like the parent to know?"
        }
    }
    var nextStepPrompt: String {
        switch self {
        case .celebrate: "Optional encouragement or next goal"
        case .concern: "Optional support or next step"
        case .progress: "Optional next learning goal"
        case .custom: "Optional action or follow-up"
        }
    }
}
// Parent-facing name is supplied separately by the authorized roster. Never
// derive it from the Bob alias, and do not store a full last name here.
struct ParentStudentName: Codable, Equatable {
    let firstName: String
    let lastInitial: String

    var displayName: String? {
        let first = firstName.trimmingCharacters(in: .whitespacesAndNewlines)
        let initial = lastInitial.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !first.isEmpty, !first.contains(where: { $0.isNewline }),
              initial.count == 1, initial.allSatisfy({ $0.isLetter }) else { return nil }
        return "\(first) \(initial.uppercased())."
    }
}
struct ParentContactContext: Identifiable, Equatable {
    let id = UUID()
    let session: UUID
    let classID: String
    let student: String // Internal Bob alias, never used as the parent-facing name.
    let studentDisplayName: String
    let className: String
    var source: PrivateReplySource = .newMessage
    var reportedMood: String? = nil
    var studentMessage: String? = nil
    var moodLabel: String = "Reported mood"
}
enum ParentMessageSharing: String, CaseIterable, Identifiable {
    case omit = "Do not include message"
    case summary = "Summarize (recommended)"
    case quote = "Include exact words"
    var id: String { rawValue }
}
struct ParentMessageInput: Equatable {
    var reason: ParentMessageReason = .celebrate
    var details = ""
    var nextStep = ""
    var signature = ""
    var includeMood = false
    var messageSharing: ParentMessageSharing = .omit
    var messageSummary = ""

    // Two independent permissions. Selecting a response alone never enables either.
    var includeStudentMessage: Bool {
        get { messageSharing != .omit }
        set {
            if newValue {
                if messageSharing == .omit { messageSharing = .quote }
            } else {
                messageSharing = .omit
                messageSummary = ""
            }
        }
    }

    mutating func clearStudentSharing() {
        includeMood = false
        includeStudentMessage = false
    }
}
struct ParentMessageDraft {
    static let practiceLabel = "PRACTICE ONLY — fictional classroom data."
    // The same fixed label is included in the displayed and copied draft.
    static func copyText(_ approved: String) -> String? {
        let text = approved.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, text.count <= 4000 else { return nil }
        return practiceLabel + "\n\n" + text
    }
    // Suggestions for known fictional examples only. Arbitrary private text is
    // summarized by the teacher, not sent to an external service.
    static func suggestedSummary(for text: String) -> String? {
        switch text {
        case "I'm frustrated because I can't get my project to work.":
            return "Your child shared that they were frustrated because their project was not working."
        case "Can I try the next challenge?":
            return "Your child asked about trying the next challenge."
        case "I'm not sure what to do next. Can you help me?":
            return "Your child asked for help figuring out the next step."
        case "Thank you. Could you check my next step?":
            return "Your child asked me to check their next step."
        default: return nil
        }
    }
    static func generate(context: ParentContactContext, input: ParentMessageInput) -> String? {
        let details = input.details.trimmingCharacters(in: .whitespacesAndNewlines)
        let nextStep = input.nextStep.trimmingCharacters(in: .whitespacesAndNewlines)
        let signature = input.signature.trimmingCharacters(in: .whitespacesAndNewlines)
        let summary = input.messageSummary.trimmingCharacters(in: .whitespacesAndNewlines)
        guard details.count <= 1500, nextStep.count <= 1000, signature.count <= 120,
              summary.count <= 1500 else { return nil }
        var selectedFacts: [String] = []
        if input.includeMood {
            guard let mood = context.reportedMood, !mood.isEmpty else { return nil }
            let prefix: String
            if case .message = context.source {
                prefix = "In a separate recent check-in"
            } else {
                prefix = "During the classroom check-in"
            }
            selectedFacts.append("\(prefix), your child reported feeling \(mood.lowercased()).")
        }
        switch input.messageSharing {
        case .omit: break
        case .summary:
            guard context.studentMessage != nil, !summary.isEmpty else { return nil }
            selectedFacts.append(summary)
        case .quote:
            guard let words = context.studentMessage, !words.isEmpty else { return nil }
            selectedFacts.append("Your child shared: “\(words)”")
        }
        guard !details.isEmpty || !selectedFacts.isEmpty || !nextStep.isEmpty else { return nil }
        // Only the teacher-selected source fields and teacher-authored details
        // are included. No inferred mood, diagnosis, or invented events.
        let intro: String
        let closing: String
        switch input.reason {
        case .celebrate:
            intro = "Hello! I wanted to share a positive moment for \(context.studentDisplayName) in \(context.className)."
            closing = "Thank you for celebrating this success with us!"
        case .concern:
            intro = "Hello, I wanted to reach out about a concern regarding \(context.studentDisplayName) in \(context.className)."
            closing = "I'd like to work together to support your child. I appreciate your partnership."
        case .progress:
            intro = "Hello! Here is a learning update for \(context.studentDisplayName) in \(context.className)."
            closing = "Thank you for your continued support!"
        case .custom:
            intro = "Hello, I wanted to share an update regarding \(context.studentDisplayName) in \(context.className)."
            closing = "Thank you!"
        }
        var message = intro
        for fact in selectedFacts { message += "\n\n" + fact }
        if !details.isEmpty { message += "\n\n" + details }
        if !nextStep.isEmpty { message += "\n\n" + nextStep }
        message += "\n\n" + closing
        if !signature.isEmpty { message += "\n\n" + signature }
        return message.count <= 4000 ? message : nil
    }
}

struct PrivateReplySuggestions: Equatable {
    var recommended: [String]
    var alternatives: [String]
}

// Matches the six choices in Bobiscool's "How do you feel?" check-in.
// Templates are local, age-appropriate drafts, not an assessment of the student.
enum CheckInMood: String, CaseIterable {
    case excited = "Excited", happy = "Happy", okay = "Okay"
    case worried = "Worried", sad = "Sad", angry = "Angry"

    static func suggestions(for mood: String) -> PrivateReplySuggestions {
        let key = mood.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        switch key {
        case "excited":
            return .init(recommended: [
                "That's exciting! What are you looking forward to today?",
                "I love your enthusiasm! Tell me what you're excited to share."
            ], alternatives: [
                "What are you hoping to try or discover today?",
                "Let's use that excitement to get started on your next idea.",
                "I'd love to hear what sparked your excitement.",
                "Is there something exciting you want to show me?",
                "Enjoy that feeling! Let me know if you want to tell me more."
            ])
        case "happy", "good":
            return .init(recommended: [
                "I'm glad you're having a happy moment! What's been going well?",
                "It's lovely to hear you're feeling happy. Is there something you'd like to share with me?"
            ], alternatives: [
                "What has made you smile today?",
                "I'm happy to celebrate a good moment with you.",
                "Tell me about something you're proud of today.",
                "I hope you enjoy the rest of your STEM time!",
                "Even on a happy day, it's okay to ask for a private chat."
            ])
        case "okay", "ok", "calm", "neutral":
            return .init(recommended: [
                "Thanks for checking in. It's perfectly okay to feel just okay.",
                "How can I help make today a little better for you?"
            ], alternatives: [
                "Is there anything you need to get comfortable and ready to learn?",
                "Would you like to talk, or are you happy to keep working for now?",
                "You don't have to feel amazing every day.",
                "What's one thing you'd like to accomplish today?",
                "Let me know if your feelings change or you need something."
            ])
        case "worried", "nervous", "scared", "anxious":
            return .init(recommended: [
                "Thank you for telling me you're worried. Would you like to talk about what's on your mind?",
                "We can take things one step at a time. I'll check in with you in person."
            ], alternatives: [
                "Would knowing what happens next help you feel more comfortable?",
                "Is there something I can explain or help you prepare for?",
                "You don't have to figure this out all by yourself.",
                "It's okay to ask questions when something feels uncertain.",
                "Would you prefer to write down your worry or talk with me?"
            ])
        case "sad", "upset":
            return .init(recommended: [
                "I'm sorry you're feeling sad. I'm here to listen if you'd like to talk.",
                "Thank you for trusting me with how you feel. Would you like me to check in with you?"
            ], alternatives: [
                "It's okay to feel sad. You don't have to pretend you're happy.",
                "Would you like a quiet moment or someone to talk with?",
                "You don't need to explain everything right now.",
                "Is there something that would help you feel supported today?",
                "We can take a little time before getting back to your activity."
            ])
        case "angry", "frustrated", "mad":
            return .init(recommended: [
                "I hear that you're angry. Can we talk about what happened when you're ready?",
                "It's okay to feel angry. Would a short break help before we figure out what to do next?"
            ], alternatives: [
                "Let's find a safe way to work through what you're feeling.",
                "I want to understand what's been frustrating you.",
                "Would you like some space, or would you rather talk with me now?",
                "Let's think about what you need and what we can change.",
                "You can feel angry and still make a safe, respectful choice. I'll help."
            ])
        default:
            // Do not guess the meaning of an unfamiliar check-in label.
            return .init(recommended: [
                "Thank you for checking in. What would help you right now?",
                "Would you like to talk with me or write a little more about what you need?"
            ], alternatives: [
                "You can share as much or as little as you'd like.",
                "I'll make time to check in with you in person.",
                "Is there something you'd like me to know?",
                "Let me know what kind of support would be helpful."
            ])
        }
    }
}
struct PocketTimer: Codable, Equatable {
    var duration = 600
    var remaining = 600
    var deadline: Date?
    var finished = false
    func seconds(at now: Date = Date()) -> Int {
        if let deadline { return max(0, Int(ceil(deadline.timeIntervalSince(now)))) }
        return remaining
    }
    mutating func toggle(at now: Date) {
        if deadline != nil { remaining = seconds(at: now); deadline = nil; finished = remaining == 0 }
        else { if remaining == 0 { remaining = duration }; deadline = now.addingTimeInterval(Double(remaining)); finished = false }
    }
    mutating func set(minutes: Int) { duration = minutes * 60; remaining = duration; deadline = nil; finished = false }
    mutating func reset() { remaining = duration; deadline = nil; finished = false }
    mutating func tick(at now: Date) -> Bool {
        guard deadline != nil, seconds(at: now) == 0 else { return false }
        deadline = nil; remaining = 0; finished = true; return true
    }
}
enum HelpScope: String, Codable {
    case individual, smallGroup, wholeClass
    var title: String {
        switch self {
        case .individual: "Individual help"
        case .smallGroup: "Small group"
        case .wholeClass: "Whole-class review"
        }
    }
}
struct HelpSession: Codable, Identifiable, Equatable {
    var id: String
    var scope: HelpScope
    var requestIDs: [String]
    var topic: String? = nil
}
struct HelpTopicSuggestion: Codable, Identifiable, Equatable {
    var id: String
    var topic: String
    var requestIDs: [String]  // One request per distinct student, in help-line order.
    var smallGroupRequestIDs: [String]
    var studentCount: Int { requestIDs.count }
    var smallGroupCount: Int { min(5, smallGroupRequestIDs.count) }
    var canHelpWholeClass: Bool { studentCount > 5 }
}
struct DemoClass: Codable, Identifiable, Equatable {
    var id: String
    var name: String
    var students: [String]
    var requests: [HelpRequest]
    var messages: [PocketNote]
    var moods: [MoodCheck]
    var timer = PocketTimer()
    // Exactly one help session can be active; an intentional group occupies one slot.
    var helpLine: [HelpSession] = []
    // Fictional roster mapping. Only the abbreviated names of open help requests
    // are included in the paired practice watch snapshot.
    var parentNames: [String: ParentStudentName] = [:]

    func teacherLabel(for student: String) -> String {
        guard let name = parentNames[student]?.displayName else { return student }
        return "\(name) · \(student)"
    }
}
struct WatchRequest: Codable, Identifiable, Equatable {
    var id: String
    var student: String  // Fictional Bob alias. No private note or mood body transferred.
    var priority: Bool
    var status: RequestStatus
    // Only the associated help request; never the private inbox or mood check-in.
    // Optional so a watch can safely display the old phone's snapshot while updating.
    var helpMessage: String? = nil
    var queuePosition: Int? = nil
    var studentDisplayName: String? = nil
    var teacherLabel: String {
        guard let studentDisplayName, !studentDisplayName.isEmpty else { return student }
        return "\(studentDisplayName) · \(student)"
    }
    var readableHelpMessage: String? {
        guard let helpMessage else { return nil }
        let message = helpMessage.trimmingCharacters(in: .whitespacesAndNewlines)
        return message.isEmpty ? nil : message
    }
}
struct WatchSnapshot: Codable, Equatable {
    var session: UUID
    var revision: Int
    var updatedAt: Date
    var classID: String
    var className: String
    var requests: [WatchRequest]
    var availability: Availability
    var roaming: Bool
    var timer: PocketTimer
    var helpSessions: [HelpSession]? = nil
    var topicSuggestions: [HelpTopicSuggestion]? = nil
    // Present only in the isolated Mac rehearsal; nil is the original demo.
    var rehearsal: Bool? = nil
    var actionsPaused: Bool? = nil

    func helpSession(for requestID: String) -> HelpSession? {
        helpSessions?.first { $0.requestIDs.contains(requestID) }
    }

    // A delayed application-context delivery or refresh reply must never
    // restore an older queue after a command has already been confirmed.
    func supersedes(_ previous: WatchSnapshot) -> Bool {
        if session == previous.session {
            if revision != previous.revision { return revision > previous.revision }
            return updatedAt >= previous.updatedAt
        }
        return updatedAt > previous.updatedAt
    }
}
struct SnapshotQuery: Codable {
    var requestSnapshot = true
}
enum CommandKind: String, Codable { case coming, startHelping, resolve, groupHelp, classHelp, finishSession, quickReply, availability, roaming, timerToggle, timerReset }
struct WatchCommand: Codable {
    var id = UUID()
    var session: UUID
    var revision: Int
    var classID: String
    var kind: CommandKind
    var requestID: String? = nil
    var value: String? = nil
}
struct CommandReply: Codable {
    var accepted: Bool
    var message: String
    var snapshot: WatchSnapshot
}
struct PocketState {
    static let comingReply = "I'm coming."
    static let quickReplies = ["Yes!", "No. Try something else.", "Great work!", "Keep trying."]
    private(set) var session = UUID()
    private(set) var revision = 0
    private var previousCommands: Set<UUID> = []
    private var previousOrder: [UUID] = []
    private var approvedPrivateReplies = Set<UUID>()
    var classes: [DemoClass] = [
        .init(id: "four", name: "Grade 4 • STEM", students: ["Inventor Bob", "Gear Bob", "Rocket Bob"], requests: [
            .init(id: "q1", student: "Inventor Bob", reason: "My circuit stopped working.", priority: true, topic: "Circuit troubleshooting"),
            .init(id: "q2", student: "Gear Bob", reason: "Can you help me with the next step?", priority: false),
            .init(id: "q3", student: "Rocket Bob", reason: "Can you check my build?", priority: false)
        ], messages: [.init(student: "Gear Bob", text: "Can I try the next challenge?", fromTeacher: false)], moods: [.init(id: "m1", student: "Inventor Bob", mood: "Worried", privateFollowUpRequested: true, message: "I'm frustrated because I can't get my project to work."), .init(id: "m2", student: "Rocket Bob", mood: "Happy")],
              parentNames: ["Inventor Bob": .init(firstName: "Sam", lastInitial: "R"),
                            "Gear Bob": .init(firstName: "Jordan", lastInitial: "L"),
                            "Rocket Bob": .init(firstName: "Taylor", lastInitial: "M")]),
        .init(id: "five", name: "Grade 5 • Engineering", students: ["Copper Bob", "Spark Bob"], requests: [], messages: [], moods: [],
              parentNames: ["Copper Bob": .init(firstName: "Casey", lastInitial: "P"),
                            "Spark Bob": .init(firstName: "Morgan", lastInitial: "D")])
    ]
    private(set) var selectedClass = 0
    var availability: Availability = .available
    var roaming = true
    var alerts = Set(AlertKind.allCases)
    var current: DemoClass { classes[selectedClass] }
    var pending: [HelpRequest] {
        let line = current.helpLine
        return current.requests.filter { $0.status != .resolved }.sorted { a, b in
            let aRank = line.firstIndex { $0.requestIDs.contains(a.id) } ?? Int.max
            let bRank = line.firstIndex { $0.requestIDs.contains(b.id) } ?? Int.max
            if aRank != bRank { return aRank < bRank }
            if aRank != Int.max, let ai = line[aRank].requestIDs.firstIndex(of: a.id), let bi = line[bRank].requestIDs.firstIndex(of: b.id), ai != bi { return ai < bi }
            if a.priority != b.priority { return a.priority && !b.priority }
            return a.id < b.id
        }
    }
    func helpSession(for requestID: String) -> HelpSession? {
        current.helpLine.first { $0.requestIDs.contains(requestID) }
    }
    func queuePosition(_ requestID: String) -> Int? {
        guard let index = current.helpLine.firstIndex(where: { $0.requestIDs.contains(requestID) }), index > 0 else { return nil }
        return index
    }
    private static func topicKey(for request: HelpRequest) -> String {
        (request.topic ?? request.reason).lowercased()
            .components(separatedBy: CharacterSet.alphanumerics.inverted)
            .filter { !$0.isEmpty }.joined(separator: " ")
    }
    var topicSuggestions: [HelpTopicSuggestion] {
        let candidates = pending.filter { request in
            guard let slot = helpSession(for: request.id) else { return true }
            return slot.scope != .wholeClass
        }
        var groups: [String: [HelpRequest]] = [:]
        for request in candidates {
            let key = Self.topicKey(for: request)
            guard !key.isEmpty else { continue }
            if groups[key, default: []].contains(where: { $0.student == request.student }) { continue }
            groups[key, default: []].append(request)
        }
        let suggestions: [HelpTopicSuggestion] = groups.compactMap { key, requests in
            guard requests.count >= 2, let first = requests.first else { return nil }
            let available = requests.filter { request in
                guard let slot = helpSession(for: request.id) else { return true }
                return slot.scope == .individual
            }.map(\.id)
            guard available.count >= 2 || requests.count > 5 else { return nil }
            return HelpTopicSuggestion(id: key, topic: first.topic ?? first.reason, requestIDs: requests.map(\.id), smallGroupRequestIDs: available)
        }
        return suggestions.sorted { a, b in a.studentCount != b.studentCount ? a.studentCount > b.studentCount : a.id < b.id }
    }
    mutating func select(_ id: String) {
        guard let index = classes.firstIndex(where: { $0.id == id }), index != selectedClass else { return }
        selectedClass = index
        if !current.helpLine.isEmpty { availability = .helping }
        else if availability == .helping { availability = .available }
        revision += 1
    }
    func snapshot(at now: Date = Date()) -> WatchSnapshot {
        .init(session: session, revision: revision, updatedAt: now, classID: current.id, className: current.name, requests: pending.map {
            .init(id: $0.id, student: $0.student, priority: $0.priority, status: $0.status, helpMessage: $0.reason, queuePosition: queuePosition($0.id), studentDisplayName: current.parentNames[$0.student]?.displayName)
        }, availability: availability, roaming: roaming, timer: current.timer,
           helpSessions: current.helpLine, topicSuggestions: topicSuggestions)
    }
    func command(_ kind: CommandKind, requestID: String? = nil, value: String? = nil) -> WatchCommand {
        .init(session: session, revision: revision, classID: current.id, kind: kind, requestID: requestID, value: value)
    }
    private mutating func appendNote(_ text: String, to student: String, checkInID: String? = nil, messageID: UUID? = nil) {
        classes[selectedClass].messages.append(.init(student: student, text: text, fromTeacher: true, replyToCheckInID: checkInID, replyToMessageID: messageID))
        revision += 1
    }
    static func isComingMessage(_ text: String) -> Bool {
        let normalized = text.lowercased().replacingOccurrences(of: "’", with: "'")
            .trimmingCharacters(in: .whitespacesAndNewlines.union(.punctuationCharacters))
        return normalized == "i'm coming"
    }
    private func lineMessage(position: Int) -> String {
        if current.helpLine.first?.scope == .wholeClass || current.helpLine.first?.scope == .smallGroup {
            return position == 1
                ? "I'm working with a group. You're next in line."
                : "You're #\(position) in line. I'll come after the help sessions ahead of you."
        }
        return position == 1
            ? "I'm helping another student. You're next in line."
            : "You're #\(position) in line. I'll come after the students ahead of you."
    }
    @discardableResult
    private mutating func joinHelpLine(at index: Int) -> Bool {
        let request = classes[selectedClass].requests[index]
        guard request.status.canJoinHelpLine else { return false }
        classes[selectedClass].helpLine.append(.init(id: request.id, scope: .individual, requestIDs: [request.id]))
        let position = current.helpLine.count - 1
        classes[selectedClass].requests[index].status = position == 0 ? .onTheWay : .queued
        availability = .helping
        appendNote(position == 0 ? Self.comingReply : lineMessage(position: position), to: request.student)
        return true
    }
    private func students(in slot: HelpSession) -> [String] {
        var seen = Set<String>()
        return slot.requestIDs.compactMap { id in
            guard let request = current.requests.first(where: { $0.id == id && $0.status != .resolved }),
                  seen.insert(request.student).inserted else { return nil }
            return request.student
        }
    }
    private mutating func mark(_ slot: HelpSession, status: RequestStatus) {
        for id in slot.requestIDs {
            if let i = classes[selectedClass].requests.firstIndex(where: { $0.id == id && $0.status != .resolved }) {
                classes[selectedClass].requests[i].status = status
            }
        }
    }
    private mutating func notifySlot(_ slot: HelpSession, position: Int) {
        let message: String
        if slot.scope == .individual {
            message = position == 0 ? "You're next. I'm coming now." : lineMessage(position: position)
        } else {
            let group = slot.scope == .smallGroup ? "small group" : "whole-class review"
            if position == 0 {
                message = "Several students have this question. Get ready for a \(group)."
            } else if position == 1 {
                message = "Several students have this question. Your \(group) is next in line."
            } else {
                message = "Several students have this question. Your \(group) is #\(position) in line."
            }
        }
        for student in students(in: slot) { appendNote(message, to: student) }
    }
    private mutating func updateShiftedSlots(previousLine: [HelpSession]) {
        let line = current.helpLine
        for (position, slot) in line.enumerated() {
            guard let old = previousLine.firstIndex(where: { $0.id == slot.id }), old != position else { continue }
            if position == 0 { mark(slot, status: .onTheWay) }
            else { mark(slot, status: .queued) }
            notifySlot(slot, position: position)
        }
        if line.isEmpty {
            if availability == .helping { availability = .available }
        } else { availability = .helping }
    }
    private mutating func resolveRequest(at index: Int) {
        let request = classes[selectedClass].requests[index]
        let previousLine = current.helpLine
        classes[selectedClass].requests[index].status = .resolved
        guard let position = previousLine.firstIndex(where: { $0.requestIDs.contains(request.id) }) else { return }
        classes[selectedClass].helpLine[position].requestIDs.removeAll { $0 == request.id }
        if classes[selectedClass].helpLine[position].requestIDs.isEmpty {
            classes[selectedClass].helpLine.remove(at: position)
        }
        updateShiftedSlots(previousLine: previousLine)
    }
    private mutating func makeGroup(_ suggestion: HelpTopicSuggestion, scope: HelpScope) -> Bool {
        guard scope != .individual, suggestion.studentCount >= 2,
              scope != .wholeClass || suggestion.canHelpWholeClass else { return false }
        let selected = scope == .smallGroup ? Array(suggestion.smallGroupRequestIDs.prefix(5)) : suggestion.requestIDs
        guard selected.count >= 2 else { return false }
        let previous = current.helpLine
        let selectedSet = Set(selected)
        // Preserve the earliest promised slot. A class review can combine
        // existing matching small groups, but never split a committed group.
        let existingPositions = previous.indices.filter { i in
            previous[i].requestIDs.contains(where: selectedSet.contains)
        }
        guard existingPositions.allSatisfy({ Set(previous[$0].requestIDs).isSubset(of: selectedSet) }) else { return false }
        let firstPosition = existingPositions.first ?? previous.count
        var line = previous.enumerated().filter { !existingPositions.contains($0.offset) }.map(\.element)
        let slot = HelpSession(id: UUID().uuidString, scope: scope, requestIDs: selected, topic: suggestion.topic)
        let rank = min(firstPosition, line.count)
        line.insert(slot, at: rank)
        classes[selectedClass].helpLine = line
        mark(slot, status: rank == 0 ? .onTheWay : .queued)
        notifySlot(slot, position: rank)
        updateShiftedSlots(previousLine: previous)
        return true
    }
    private mutating func startSession(_ slot: HelpSession) -> Bool {
        guard current.helpLine.first?.id == slot.id,
              current.requests.contains(where: { slot.requestIDs.contains($0.id) && $0.status == .onTheWay }) else { return false }
        mark(slot, status: .helping)
        availability = .helping
        // Only the teacher's explicit Start class review broadcasts a generic
        // practice instruction. Never repeat the source student's question.
        if slot.scope == .wholeClass {
            for student in current.students { appendNote("Please pause for a short whole-class review.", to: student) }
        } else if slot.scope == .smallGroup {
            for student in students(in: slot) { appendNote("Come together for small-group help.", to: student) }
        }
        return true
    }
    private mutating func finishSession(_ slot: HelpSession) -> Bool {
        guard slot.scope != .individual, current.helpLine.first?.id == slot.id,
              current.requests.contains(where: { slot.requestIDs.contains($0.id) && $0.status == .helping }) else { return false }
        let previous = current.helpLine
        mark(slot, status: .resolved)
        classes[selectedClass].helpLine.removeFirst()
        updateShiftedSlots(previousLine: previous)
        return true
    }
    // Only a reply explicitly linked to an open request updates that request.
    // "I'm coming" uses the same single-active-session FIFO no matter where it is sent.
    mutating func send(_ text: String, to student: String, requestID: String? = nil) {
        let text = String(text.trimmingCharacters(in: .whitespacesAndNewlines).prefix(400))
        guard current.students.contains(student), !text.isEmpty else { return }
        if let requestID,
           let index = classes[selectedClass].requests.firstIndex(where: { $0.id == requestID && $0.student == student && $0.status != .resolved }) {
            if Self.isComingMessage(text) {
                _ = joinHelpLine(at: index)
                return
            }
            if classes[selectedClass].requests[index].status == .waiting {
                classes[selectedClass].requests[index].status = .replied
            }
        }
        appendNote(text, to: student)
    }
    // A suggested response is text only. The explicitly approved, editable
    // draft is the only path that creates a linked private reply.
    func privateReplyTarget(to student: String, source: PrivateReplySource) -> PrivateReplyTarget {
        .init(session: session, classID: current.id, student: student, source: source)
    }
    func privateReplyContext(_ target: PrivateReplyTarget) -> String? {
        guard target.session == session, target.classID == current.id,
              current.students.contains(target.student) else { return nil }
        switch target.source {
        case .newMessage:
            return ""
        case .checkIn(let id):
            return current.moods.first { $0.id == id && $0.student == target.student }?.mood
        case .message(let id):
            return current.messages.first { $0.id == id && $0.student == target.student && !$0.fromTeacher }?.text
        case .helpRequest(let id):
            return pending.first { $0.id == id && $0.student == target.student }?.reason
        }
    }
    func hasCheckInResponse(_ checkIn: MoodCheck) -> Bool {
        current.messages.contains { $0.fromTeacher && $0.student == checkIn.student && $0.replyToCheckInID == checkIn.id }
    }
    func hasMessageResponse(_ note: PocketNote) -> Bool {
        current.messages.contains { $0.fromTeacher && $0.student == note.student && $0.replyToMessageID == note.id }
    }
    var waitingCheckIns: [MoodCheck] {
        current.moods.filter { $0.wantsPrivateFollowUp && !hasCheckInResponse($0) }
    }
    var unansweredPrivateMessages: [PocketNote] {
        Array(current.messages.filter { !$0.fromTeacher && !hasMessageResponse($0) }.reversed())
    }
    func parentContactContext(to student: String, source: PrivateReplySource = .newMessage) -> ParentContactContext? {
        guard current.students.contains(student),
              let displayName = current.parentNames[student]?.displayName else { return nil }
        var context = ParentContactContext(session: session, classID: current.id, student: student,
                                           studentDisplayName: displayName, className: current.name, source: source)
        switch source {
        case .newMessage:
            break // General contact never automatically imports a conversation.
        case .checkIn(let id):
            guard let check = current.moods.first(where: { $0.id == id && $0.student == student }) else { return nil }
            context.reportedMood = check.mood
            context.studentMessage = check.message.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        case .message(let id):
            guard let note = current.messages.first(where: { $0.id == id && $0.student == student && !$0.fromTeacher }) else { return nil }
            context.studentMessage = note.text
            context.reportedMood = current.moods.last(where: { $0.student == student })?.mood
            context.moodLabel = "Most recent check-in (separate from this message)"
        case .helpRequest:
            return nil
        }
        return context
    }
    // List only this student's own check-ins and incoming private messages from
    // the current class. Choosing a source is a local preview, not consent to share.
    func parentContactOptions(to student: String) -> [ParentContactContext] {
        guard parentContactContext(to: student) != nil else { return [] }
        let messages = current.messages.reversed().filter { $0.student == student && !$0.fromTeacher }
            .compactMap { parentContactContext(to: student, source: .message($0.id)) }
        let checks = current.moods.reversed().filter { $0.student == student }
            .compactMap { parentContactContext(to: student, source: .checkIn($0.id)) }
        return messages + checks
    }
    func preferredParentContactPreview(to student: String) -> ParentContactContext? {
        let options = parentContactOptions(to: student)
        return options.first(where: { $0.studentMessage != nil }) ??
            options.first(where: { $0.reportedMood != nil }) ??
            parentContactContext(to: student)
    }
    func isCurrentParentContact(_ context: ParentContactContext) -> Bool {
        guard context.session == session, context.classID == current.id,
              let fresh = parentContactContext(to: context.student, source: context.source) else { return false }
        return fresh.studentDisplayName == context.studentDisplayName &&
            fresh.reportedMood == context.reportedMood &&
            fresh.studentMessage == context.studentMessage && fresh.className == context.className &&
            fresh.moodLabel == context.moodLabel
    }
    func parentMessageDraft(_ context: ParentContactContext, input: ParentMessageInput) -> String? {
        guard isCurrentParentContact(context) else { return nil }
        return ParentMessageDraft.generate(context: context, input: input)
    }
    func counselorConcernContext(_ target: PrivateReplyTarget) -> CounselorConcernContext? {
        guard let text = privateReplyContext(target), !text.isEmpty,
              let displayName = current.parentNames[target.student]?.displayName else { return nil }
        switch target.source {
        case .checkIn(let id):
            guard let checkIn = current.moods.first(where: { $0.id == id && $0.student == target.student }) else { return nil }
            return .init(student: target.student, studentDisplayName: displayName, className: current.name,
                         sourceTitle: target.source.title, sourceText: text,
                         privateFollowUpRequested: checkIn.wantsPrivateFollowUp)
        case .message:
            return .init(student: target.student, studentDisplayName: displayName, className: current.name,
                         sourceTitle: target.source.title, sourceText: text,
                         privateFollowUpRequested: nil)
        case .helpRequest, .newMessage:
            return nil
        }
    }
    func privateReplySuggestions(_ target: PrivateReplyTarget) -> PrivateReplySuggestions? {
        guard let original = privateReplyContext(target) else { return nil }
        let normalized = original.lowercased().trimmingCharacters(in: .whitespacesAndNewlines)
        let recommended: [String]
        let alternatives: [String]
        switch target.source {
        case .checkIn:
            return CheckInMood.suggestions(for: original)
        case .message:
            // Exact classroom examples get tailored suggestions. Arbitrary
            // student text gets neutral, supportive options, never inferred
            // diagnoses, promises of secrecy or automatic yes/no decisions.
            if normalized == "can i try the next challenge?" {
                recommended = [
                    "Yes, you may try the next challenge.",
                    "Let's check your current work together before you move on."
                ]
            } else if normalized == "thank you" || normalized == "thank you!" || normalized == "thanks" {
                recommended = ["You're welcome! Let me know if you need anything else.", "I'm glad I could help."]
            } else if normalized == "thank you. could you check my next step?" || normalized == "i'm not sure what to do next. can you help me?" {
                recommended = [
                    "Of course. Show me what you've tried so far.",
                    "Let's look at your next step together."
                ]
            } else {
                recommended = [
                    "Thank you for letting me know. What would help you right now?",
                    "Let's talk in person so I can understand what you need."
                ]
            }
            alternatives = [
                "I'll check and get back to you.",
                "Can you tell me a little more?",
                "Would you like me to look at what you've tried?",
                "Let's work through this together.",
                "Thanks for keeping me updated."
            ]
        case .helpRequest:
            recommended = [
                "Show me what you've tried so far.",
                "Let's take this one step at a time. What part is tricky?"
            ]
            alternatives = [
                "Try reading the directions again, and tell me which step is confusing.",
                "I'll check in with you in person.",
                "Can you tell me a little more?"
            ] + Self.quickReplies
        case .newMessage:
            recommended = ["How is your activity going?", "Is there anything you need help with right now?"]
            alternatives = ["Great effort today!", "Let's check your progress together.", "Let me know if you have a question.", "I'll check in with you in person."]
        }
        return .init(recommended: recommended, alternatives: alternatives)
    }
    @discardableResult
    mutating func approvePrivateReply(_ text: String, target: PrivateReplyTarget) -> Bool {
        let approved = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !approved.isEmpty, approved.count <= 400,
              !approvedPrivateReplies.contains(target.id),
              privateReplyContext(target) != nil else { return false }
        switch target.source {
        case .checkIn(let id):
            appendNote(approved, to: target.student, checkInID: id)
        case .message(let id):
            appendNote(approved, to: target.student, messageID: id)
        case .helpRequest(let id):
            let before = revision
            send(approved, to: target.student, requestID: id)
            guard revision != before else { return false }
        case .newMessage:
            appendNote(approved, to: target.student)
        }
        approvedPrivateReplies.insert(target.id)
        return true
    }
    mutating func sampleCheckIn(to student: String, mood: CheckInMood, message: String = "") {
        let comment = message.trimmingCharacters(in: .whitespacesAndNewlines)
        guard current.students.contains(student), comment.count <= 1500 else { return }
        classes[selectedClass].moods.append(.init(id: UUID().uuidString, student: student,
            mood: mood.rawValue, privateFollowUpRequested: true, message: comment.isEmpty ? nil : comment))
        revision += 1
    }
    mutating func sampleStudentMessage(to student: String) {
        guard current.students.contains(student) else { return }
        let previous = current.messages.last { $0.student == student && $0.fromTeacher }
        let text = previous == nil
            ? "I'm not sure what to do next. Can you help me?"
            : "Thank you. Could you check my next step?"
        classes[selectedClass].messages.append(.init(student: student, text: text, fromTeacher: false, replyToMessageID: previous?.id))
        revision += 1
    }
    mutating func setTimer(minutes: Int) {
        guard (1...120).contains(minutes) else { return }
        classes[selectedClass].timer.set(minutes: minutes); revision += 1
    }
    mutating func tick(at now: Date = Date()) -> Bool {
        var selectedFinished = false
        for i in classes.indices {
            if classes[i].timer.tick(at: now) { revision += 1; if i == selectedClass { selectedFinished = true } }
        }
        return selectedFinished
    }
    mutating func apply(_ command: WatchCommand, at now: Date = Date()) -> CommandReply {
        func answer(_ accepted: Bool, _ message: String) -> CommandReply {
            .init(accepted: accepted, message: message, snapshot: snapshot(at: now))
        }
        guard command.session == session, command.classID == current.id else { return answer(false, "Class changed. Refresh on your iPhone.") }
        if previousCommands.contains(command.id) { return answer(true, "Already applied.") }
        guard command.revision == revision else { return answer(false, "Classroom changed. Review the latest state and try again.") }
        var acknowledgement: String?
        switch command.kind {
        case .groupHelp, .classHelp:
            guard let suggestion = topicSuggestions.first(where: { $0.id == command.requestID }),
                  makeGroup(suggestion, scope: command.kind == .groupHelp ? .smallGroup : .wholeClass) else {
                return answer(false, "The matching requests changed. Review the latest queue.")
            }
            acknowledgement = command.kind == .groupHelp ? "Small group added · students notified." : "Class review planned · matching students notified."
        case .startHelping, .finishSession:
            guard let slot = current.helpLine.first(where: { $0.id == command.requestID }),
                  (command.kind == .startHelping ? startSession(slot) : finishSession(slot)) else {
                return answer(false, "Finish the current help session first.")
            }
            acknowledgement = command.kind == .startHelping ? "Helping now." : "Help session resolved."
        case .coming, .resolve, .quickReply:
            guard let i = classes[selectedClass].requests.firstIndex(where: { $0.id == command.requestID && $0.status != .resolved }) else { return answer(false, "This request is no longer open.") }
            let request = classes[selectedClass].requests[i]
            if command.kind == .coming ||
                (command.kind == .quickReply && command.value.map(Self.isComingMessage) == true) {
                guard joinHelpLine(at: i) else { return answer(false, "This request is already in your help line.") }
                if let position = queuePosition(request.id) {
                    acknowledgement = position == 1 ? "Next in line · student notified." : "#\(position) in line · student notified."
                } else { acknowledgement = "On your way · student notified." }
            } else if command.kind == .resolve {
                resolveRequest(at: i)
            } else {
                guard let value = command.value, Self.quickReplies.contains(value) else { return answer(false, "Unknown quick reply.") }
                send(value, to: request.student, requestID: command.requestID)
            }
        case .availability:
            guard let value = command.value, let status = Availability(rawValue: value) else { return answer(false, "Unknown availability.") }
            availability = status
        case .roaming: roaming.toggle()
        case .timerToggle: classes[selectedClass].timer.toggle(at: now)
        case .timerReset: classes[selectedClass].timer.reset()
        }
        revision += 1
        previousCommands.insert(command.id); previousOrder.append(command.id)
        if previousOrder.count > 128 { previousCommands.remove(previousOrder.removeFirst()) }
        let message: String
        switch command.kind {
        case .resolve: message = "Request resolved."
        case .quickReply: message = "Reply sent."
        default: message = "Updated."
        }
        return answer(true, acknowledgement ?? message)
    }
    mutating func sampleMatchingRequests(count: Int) {
        guard (2...6).contains(count) else { return }
        for _ in 0..<count {
            let index = current.students.count
            let student = "Circuit Bob \(index + 1)"
            let firstNames = ["Avery", "Riley", "Drew", "Alex", "Jules", "Quinn", "Cameron", "Reese"]
            let initials = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
            classes[selectedClass].students.append(student)
            classes[selectedClass].parentNames[student] = .init(firstName: firstNames[index % firstNames.count],
                                                               lastInitial: String(initials[index % initials.count]))
            classes[selectedClass].requests.append(.init(id: UUID().uuidString, student: student, reason: "Can you help me get my circuit working?", priority: false, topic: "Circuit troubleshooting"))
        }
        revision += 1
    }
    mutating func sampleRequest(priority: Bool) {
        let request = HelpRequest(id: UUID().uuidString, student: current.students[0], reason: "May I have some help?", priority: priority)
        classes[selectedClass].requests.append(request); revision += 1
    }
}
func clockText(_ seconds: Int) -> String { String(format: "%02d:%02d", seconds / 60, seconds % 60) }
