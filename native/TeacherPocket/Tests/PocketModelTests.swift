import Foundation
import XCTest
@testable import PocketModel

final class PocketModelTests: XCTestCase {
    func testTeacherIdentityLabelsStaySeparateFromExternalMessages() throws {
        var phone = PocketState()
        XCTAssertEqual(phone.current.teacherLabel(for: "Inventor Bob"), "Sam R. · Inventor Bob")
        let decoded = try JSONDecoder().decode(WatchSnapshot.self, from: JSONEncoder().encode(phone.snapshot()))
        XCTAssertEqual(decoded.requests.first?.teacherLabel, "Sam R. · Inventor Bob")
        let checkIn = try XCTUnwrap(phone.waitingCheckIns.first)
        let target = phone.privateReplyTarget(to: checkIn.student, source: .checkIn(checkIn.id))
        let counselor = try XCTUnwrap(phone.counselorConcernContext(target))
        XCTAssertEqual(counselor.studentDisplayName, "Sam R.")
        phone.classes[0].parentNames.removeValue(forKey: "Inventor Bob")
        XCTAssertEqual(phone.current.teacherLabel(for: "Inventor Bob"), "Inventor Bob")
        XCTAssertNil(phone.counselorConcernContext(target))
        XCTAssertNil(phone.parentContactContext(to: "Inventor Bob"))
    }

    func testAcknowledgementSendsOneReplyAndRejectsDuplicate() {
        var phone = PocketState()
        let command = phone.command(.coming, requestID: "q1")
        XCTAssertTrue(phone.apply(command).accepted)
        XCTAssertTrue(phone.apply(command).accepted)
        XCTAssertEqual(phone.pending.first?.status, .onTheWay)
        XCTAssertEqual(phone.current.messages.filter { $0.text == "I'm coming." }.count, 1)
    }
    func testOldClassAndStaleRevisionAreRejected() {
        var phone = PocketState()
        let previousClass = phone.command(.resolve, requestID: "q1")
        phone.select("five")
        XCTAssertFalse(phone.apply(previousClass).accepted)
        phone.select("four")
        XCTAssertFalse(phone.apply(previousClass).accepted)
        XCTAssertEqual(phone.pending.count, 3)
    }
    func testQuickReplyAndSnapshotPrivacy() throws {
        var phone = PocketState()
        XCTAssertTrue(phone.apply(phone.command(.quickReply, requestID: "q1", value: "No. Try something else.")).accepted)
        XCTAssertEqual(phone.current.messages.last?.text, "No. Try something else.")
        let json = String(data: try JSONEncoder().encode(phone.snapshot()), encoding: .utf8)!
        XCTAssertTrue(json.contains("circuit stopped working"))
        XCTAssertFalse(json.contains("Can I try the next challenge?"))
        XCTAssertFalse(json.contains("Worried"))
        XCTAssertFalse(json.contains("No. Try something else."))
    }
    func testWatchShowsOnlyAssociatedHelpMessageAndSupportsOlderSnapshots() throws {
        var phone = PocketState()
        let encoded = try JSONEncoder().encode(phone.snapshot())
        let decoded = try JSONDecoder().decode(WatchSnapshot.self, from: encoded)
        XCTAssertEqual(decoded.requests.first(where: { $0.id == "q1" })?.readableHelpMessage, "My circuit stopped working.")
        XCTAssertEqual(decoded.requests.first(where: { $0.id == "q2" })?.readableHelpMessage, "Can you help me with the next step?")
        XCTAssertFalse(decoded.requests.contains { $0.readableHelpMessage == "Can I try the next challenge?" })
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q1")).accepted)
        XCTAssertFalse(phone.snapshot().requests.contains { $0.id == "q1" })
        phone.select("five")
        XCTAssertTrue(phone.snapshot().requests.isEmpty)

        // Missing help-message field is safe and does not permit a blind reply.
        let oldJSON = #"{"id":"q1","student":"Inventor Bob","priority":true,"status":"waiting"}"#
        let older = try JSONDecoder().decode(WatchRequest.self, from: Data(oldJSON.utf8))
        XCTAssertNil(older.readableHelpMessage)
    }
    func testReplyStatusAndHelpingRemainDistinctFromResolved() throws {
        var phone = PocketState()
        // A private conversation without request context cannot mark a queue item.
        phone.send("Yes!", to: "Inventor Bob")
        XCTAssertEqual(phone.pending.first?.status, .waiting)
        let reply = phone.apply(phone.command(.quickReply, requestID: "q1", value: "Yes!"))
        XCTAssertTrue(reply.accepted)
        XCTAssertEqual(reply.message, "Reply sent.")
        XCTAssertEqual(reply.snapshot.requests.first?.status, .replied)
        XCTAssertEqual(phone.pending.count, 3)
        XCTAssertTrue(RequestStatus.replied.canJoinHelpLine)
        XCTAssertEqual(phone.availability, .available)

        let json = String(data: try JSONEncoder().encode(reply.snapshot), encoding: .utf8)!
        XCTAssertFalse(json.contains("Yes!"))
        XCTAssertTrue(phone.apply(phone.command(.coming, requestID: "q1")).accepted)
        XCTAssertEqual(phone.pending.first?.status, .onTheWay)
        XCTAssertEqual(phone.availability, .helping)
        XCTAssertEqual(phone.current.messages.last?.text, "I'm coming.")
        XCTAssertTrue(phone.apply(phone.command(.startHelping, requestID: "q1")).accepted)
        XCTAssertTrue(phone.apply(phone.command(.quickReply, requestID: "q1", value: "Keep trying.")).accepted)
        XCTAssertEqual(phone.pending.first?.status, .helping)
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q1")).accepted)
        XCTAssertEqual(phone.pending.count, 2)
    }
    func testLinkedPhoneReplyAndComingQuickReply() {
        var phone = PocketState()
        phone.send("Yes!", to: "Gear Bob", requestID: "q1")
        XCTAssertEqual(phone.pending.first?.status, .waiting)
        phone.send("Yes!", to: "Gear Bob", requestID: "q2")
        XCTAssertEqual(phone.pending.first(where: { $0.id == "q2" })?.status, .replied)
        XCTAssertTrue(phone.apply(phone.command(.quickReply, requestID: "q2", value: "I'm coming.")).accepted)
        XCTAssertEqual(phone.pending.first(where: { $0.id == "q2" })?.status, .onTheWay)
        XCTAssertFalse(RequestStatus.helping.canJoinHelpLine)
    }
    func testResolutionReplyAndDelayedContextCannotResurrectRequest() throws {
        var phone = PocketState()
        let t = Date(timeIntervalSince1970: 1000)
        let before = phone.snapshot(at: t)
        let command = phone.command(.resolve, requestID: "q2")
        let reply = phone.apply(command, at: t.addingTimeInterval(1))
        let decoded = try JSONDecoder().decode(CommandReply.self, from: JSONEncoder().encode(reply))
        XCTAssertTrue(decoded.accepted)
        XCTAssertEqual(decoded.message, "Request resolved.")
        XCTAssertEqual(decoded.snapshot.requests.count, 2)
        XCTAssertFalse(decoded.snapshot.requests.contains { $0.student == "Gear Bob" })
        XCTAssertTrue(decoded.snapshot.supersedes(before))
        XCTAssertFalse(before.supersedes(decoded.snapshot))
        XCTAssertTrue(phone.apply(command).accepted)
        XCTAssertEqual(phone.pending.count, 2)
        let query = try JSONDecoder().decode(SnapshotQuery.self, from: JSONEncoder().encode(SnapshotQuery()))
        XCTAssertTrue(query.requestSnapshot)
        let refreshed = phone.snapshot(at: t.addingTimeInterval(2))
        XCTAssertTrue(refreshed.supersedes(decoded.snapshot))
        XCTAssertFalse(decoded.snapshot.supersedes(refreshed))
        XCTAssertFalse(refreshed.requests.contains { $0.id == "q2" })
    }
    func testHelpLineNotifiesPositionsAndPromotesOnlyAfterResolution() {
        var phone = PocketState()
        XCTAssertTrue(phone.apply(phone.command(.coming, requestID: "q2")).accepted)
        XCTAssertEqual(phone.pending.first?.id, "q2")
        XCTAssertEqual(phone.pending.first?.status, .onTheWay)
        XCTAssertTrue(phone.apply(phone.command(.startHelping, requestID: "q2")).accepted)
        // A higher-priority request does not interrupt a student already being helped.
        XCTAssertTrue(phone.apply(phone.command(.coming, requestID: "q1")).accepted)
        XCTAssertTrue(phone.apply(phone.command(.coming, requestID: "q3")).accepted)
        XCTAssertEqual(phone.pending.map(\.id), ["q2", "q1", "q3"])
        XCTAssertEqual(phone.snapshot().requests.map(\.status), [.helping, .queued, .queued])
        XCTAssertEqual(phone.snapshot().requests.map(\.queuePosition), [nil, 1, 2])
        XCTAssertEqual(phone.current.messages.last(where: { $0.student == "Inventor Bob" })?.text, "I'm helping another student. You're next in line.")
        XCTAssertEqual(phone.current.messages.last(where: { $0.student == "Rocket Bob" })?.text, "You're #2 in line. I'll come after the students ahead of you.")
        XCTAssertFalse(phone.apply(phone.command(.startHelping, requestID: "q1")).accepted)
        XCTAssertFalse(phone.apply(phone.command(.coming, requestID: "q1")).accepted)
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q2")).accepted)
        XCTAssertEqual(phone.snapshot().requests.map(\.status), [.onTheWay, .queued])
        XCTAssertEqual(phone.snapshot().requests.map(\.queuePosition), [nil, 1])
        XCTAssertEqual(phone.current.messages.last(where: { $0.student == "Inventor Bob" })?.text, "You're next. I'm coming now.")
        XCTAssertEqual(phone.current.messages.last(where: { $0.student == "Rocket Bob" })?.text, "I'm helping another student. You're next in line.")
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q1")).accepted)
        XCTAssertEqual(phone.pending.first?.status, .onTheWay)
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q3")).accepted)
        XCTAssertTrue(phone.current.helpLine.isEmpty)
        XCTAssertEqual(phone.availability, .available)
    }
    func testCancelQueuedRequestAndTypedComingCannotBypassLine() {
        var phone = PocketState()
        phone.send("I’m coming!", to: "Inventor Bob", requestID: "q1")
        phone.send("I'm coming", to: "Gear Bob", requestID: "q2")
        phone.send("I'm coming.", to: "Rocket Bob", requestID: "q3")
        XCTAssertEqual(phone.pending.map(\.status), [.onTheWay, .queued, .queued])
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q2")).accepted)
        XCTAssertEqual(phone.current.helpLine.map(\.id), ["q1", "q3"])
        XCTAssertEqual(phone.queuePosition("q3"), 1)
        XCTAssertEqual(phone.pending.first?.status, .onTheWay)
        let count = phone.current.messages.count
        phone.send("I'm coming.", to: "Rocket Bob", requestID: "q3")
        XCTAssertEqual(phone.current.messages.count, count)
        XCTAssertEqual(phone.pending.filter { $0.status.isActiveHelp }.count, 1)
        phone.select("five")
        XCTAssertTrue(phone.current.helpLine.isEmpty)
        XCTAssertEqual(phone.availability, .available)
        phone.select("four")
        XCTAssertEqual(phone.current.helpLine.map(\.id), ["q1", "q3"])
        XCTAssertEqual(phone.availability, .helping)
    }
    func testSmallGroupSuggestionAndHelpSessionWaitsBehindCurrentStudent() throws {
        var phone = PocketState()
        phone.sampleMatchingRequests(count: 2)
        let suggestion = try XCTUnwrap(phone.topicSuggestions.first)
        XCTAssertEqual(suggestion.topic, "Circuit troubleshooting")
        XCTAssertEqual(suggestion.studentCount, 3)
        XCTAssertEqual(suggestion.smallGroupCount, 3)
        XCTAssertFalse(suggestion.canHelpWholeClass)
        XCTAssertFalse(phone.apply(phone.command(.classHelp, requestID: suggestion.id)).accepted)
        XCTAssertTrue(phone.apply(phone.command(.coming, requestID: "q2")).accepted)
        XCTAssertTrue(phone.apply(phone.command(.startHelping, requestID: "q2")).accepted)
        XCTAssertTrue(phone.apply(phone.command(.groupHelp, requestID: suggestion.id)).accepted)
        let slot = try XCTUnwrap(phone.current.helpLine.last)
        XCTAssertEqual(slot.scope, .smallGroup)
        XCTAssertEqual(slot.requestIDs.count, 3)
        XCTAssertEqual(phone.current.helpLine.count, 2)
        XCTAssertTrue(slot.requestIDs.allSatisfy { phone.queuePosition($0) == 1 })
        XCTAssertEqual(phone.pending.filter { $0.status.isActiveHelp }.map(\.id), ["q2"])
        XCTAssertFalse(phone.apply(phone.command(.startHelping, requestID: slot.id)).accepted)
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q2")).accepted)
        XCTAssertTrue(phone.pending.filter { slot.requestIDs.contains($0.id) }.allSatisfy { $0.status == .onTheWay })
        XCTAssertTrue(phone.apply(phone.command(.startHelping, requestID: slot.id)).accepted)
        XCTAssertEqual(phone.pending.filter { $0.status.isActiveHelp }.count, 3)
        XCTAssertEqual(phone.current.helpLine.count, 1)
        XCTAssertTrue(phone.apply(phone.command(.finishSession, requestID: slot.id)).accepted)
        XCTAssertEqual(phone.pending.map(\.id), ["q3"])
        XCTAssertTrue(phone.current.helpLine.isEmpty)
    }
    func testClassReviewRequiresSixDistinctStudentsAndAnExplicitStart() throws {
        var phone = PocketState()
        phone.sampleMatchingRequests(count: 4)
        let five = try XCTUnwrap(phone.topicSuggestions.first)
        XCTAssertEqual(five.studentCount, 5)
        XCTAssertFalse(five.canHelpWholeClass)
        XCTAssertFalse(phone.apply(phone.command(.classHelp, requestID: five.id)).accepted)
        XCTAssertTrue(phone.apply(phone.command(.groupHelp, requestID: five.id)).accepted)
        phone.sampleMatchingRequests(count: 2)
        let seven = try XCTUnwrap(phone.topicSuggestions.first)
        XCTAssertEqual(seven.studentCount, 7)
        XCTAssertEqual(seven.smallGroupCount, 2)
        XCTAssertTrue(seven.canHelpWholeClass)
        // A class review merges the matching existing group without moving
        // an unrelated student into the session or broadcasting before Start.
        XCTAssertTrue(phone.apply(phone.command(.classHelp, requestID: seven.id)).accepted)
        let slot = try XCTUnwrap(phone.current.helpLine.first)
        XCTAssertEqual(slot.scope, .wholeClass)
        XCTAssertEqual(slot.requestIDs.count, 7)
        XCTAssertEqual(phone.current.helpLine.count, 1)
        XCTAssertFalse(slot.requestIDs.contains("q2"))
        XCTAssertFalse(phone.current.messages.contains { $0.text == "Please pause for a short whole-class review." })
        XCTAssertTrue(phone.apply(phone.command(.startHelping, requestID: slot.id)).accepted)
        let broadcast = phone.current.messages.filter { $0.text == "Please pause for a short whole-class review." }
        XCTAssertEqual(Set(broadcast.map(\.student)), Set(phone.current.students))
        XCTAssertTrue(phone.apply(phone.command(.finishSession, requestID: slot.id)).accepted)
        XCTAssertEqual(Set(phone.pending.map(\.id)), Set(["q2", "q3"]))
        phone.select("five")
        XCTAssertTrue(phone.current.messages.isEmpty)
        XCTAssertTrue(phone.topicSuggestions.isEmpty)
    }
    func testMatchingCountsUniqueStudentsAndSnapshotsKeepPrivateMessagesOffWatch() throws {
        var phone = PocketState()
        phone.sampleMatchingRequests(count: 6)
        let first = try XCTUnwrap(phone.topicSuggestions.first)
        XCTAssertEqual(first.studentCount, 7)
        XCTAssertEqual(first.smallGroupCount, 5)
        // A duplicate request from the same student never inflates the count.
        phone.classes[0].requests.append(.init(id: "duplicate", student: "Inventor Bob", reason: "Other circuit question", priority: false, topic: "Circuit troubleshooting"))
        let suggestion = try XCTUnwrap(phone.topicSuggestions.first)
        XCTAssertEqual(suggestion.studentCount, 7)
        let bytes = try JSONEncoder().encode(phone.snapshot())
        let snapshot = try JSONDecoder().decode(WatchSnapshot.self, from: bytes)
        XCTAssertEqual(snapshot.topicSuggestions?.first?.studentCount, 7)
        XCTAssertFalse(String(data: bytes, encoding: .utf8)!.contains("Can I try the next challenge?"))
        XCTAssertTrue(phone.apply(phone.command(.groupHelp, requestID: suggestion.id)).accepted)
        XCTAssertEqual(phone.current.helpLine.first?.requestIDs.count, 5)
        XCTAssertEqual(phone.current.helpLine.first?.scope, .smallGroup)
        XCTAssertTrue(phone.topicSuggestions.first?.canHelpWholeClass == true)
    }
    func testCheckInSuggestionsAreDraftsUntilExplicitApproval() throws {
        var phone = PocketState()
        let checkIn = try XCTUnwrap(phone.waitingCheckIns.first)
        XCTAssertEqual(checkIn.student, "Inventor Bob")
        let target = phone.privateReplyTarget(to: checkIn.student, source: .checkIn(checkIn.id))
        let before = phone.current.messages.count
        let choices = try XCTUnwrap(phone.privateReplySuggestions(target))
        XCTAssertEqual(choices.recommended.count, 2)
        XCTAssertTrue(choices.alternatives.count >= 4)
        XCTAssertEqual(phone.privateReplyContext(target), "Worried")
        XCTAssertEqual(phone.current.messages.count, before)
        XCTAssertFalse(phone.approvePrivateReply("   ", target: target))
        let edited = choices.recommended[0] + " We can talk by your table."
        XCTAssertTrue(phone.approvePrivateReply(edited, target: target))
        let note = try XCTUnwrap(phone.current.messages.last)
        XCTAssertEqual(note.text, edited)
        XCTAssertEqual(note.student, checkIn.student)
        XCTAssertEqual(note.replyToCheckInID, checkIn.id)
        XCTAssertTrue(phone.hasCheckInResponse(checkIn))
        XCTAssertTrue(phone.waitingCheckIns.isEmpty)
        XCTAssertFalse(phone.approvePrivateReply(edited, target: target))
        XCTAssertEqual(phone.current.messages.count, before + 1)
        XCTAssertEqual(phone.pending.count, 3)
    }
    func testEveryBobiscoolMoodHasItsOwnRecommendedAndAlternativeResponses() throws {
        var phone = PocketState()
        XCTAssertEqual(CheckInMood.allCases.map(\.rawValue), ["Excited", "Happy", "Okay", "Worried", "Sad", "Angry"])
        let student = "Rocket Bob"
        let initialMessages = phone.current.messages.count
        var allChoices = Set<String>()
        for mood in CheckInMood.allCases {
            phone.sampleCheckIn(to: student, mood: mood)
            let checkIn = try XCTUnwrap(phone.current.moods.last)
            XCTAssertEqual(checkIn.mood, mood.rawValue)
            XCTAssertTrue(checkIn.wantsPrivateFollowUp)
            let target = phone.privateReplyTarget(to: student, source: .checkIn(checkIn.id))
            XCTAssertEqual(phone.privateReplyContext(target), mood.rawValue)
            let choices = try XCTUnwrap(phone.privateReplySuggestions(target))
            XCTAssertEqual(choices.recommended.count, 2)
            XCTAssertEqual(choices.alternatives.count, 5)
            for choice in choices.recommended + choices.alternatives {
                XCTAssertFalse(choice.isEmpty)
                XCTAssertLessThanOrEqual(choice.count, 400)
                XCTAssertTrue(allChoices.insert(choice).inserted, "Duplicate suggestion for \(mood.rawValue): \(choice)")
            }
            XCTAssertEqual(choices, CheckInMood.suggestions(for: "  " + mood.rawValue.uppercased() + " "))
            XCTAssertEqual(phone.current.messages.count, initialMessages, "Viewing suggestions must not send a message")
        }
        XCTAssertEqual(allChoices.count, 42)
        XCTAssertEqual(phone.waitingCheckIns.count, 7)
        let snapshot = String(data: try JSONEncoder().encode(phone.snapshot()), encoding: .utf8)!
        for mood in CheckInMood.allCases {
            XCTAssertFalse(snapshot.contains(mood.rawValue))
        }
        let sad = try XCTUnwrap(phone.current.moods.first { $0.mood == "Sad" })
        let sadTarget = phone.privateReplyTarget(to: student, source: .checkIn(sad.id))
        let reply = try XCTUnwrap(phone.privateReplySuggestions(sadTarget)?.recommended.first)
        XCTAssertTrue(phone.approvePrivateReply(reply, target: sadTarget))
        XCTAssertEqual(phone.current.messages.last?.replyToCheckInID, sad.id)
        XCTAssertTrue(phone.hasCheckInResponse(sad))
        XCTAssertEqual(phone.waitingCheckIns.count, 6)
        XCTAssertFalse(phone.hasCheckInResponse(try XCTUnwrap(phone.current.moods.last)))
        let expected = phone.current.moods.count
        phone.sampleCheckIn(to: "Not in this class", mood: .happy)
        XCTAssertEqual(phone.current.moods.count, expected)
    }

    func testMoodReplyTemplatesUseNeutralFallbackForUnknownMood() {
        let unknown = CheckInMood.suggestions(for: "Something else")
        XCTAssertEqual(unknown.recommended.first, "Thank you for checking in. What would help you right now?")
        for mood in CheckInMood.allCases {
            XCTAssertNotEqual(unknown, CheckInMood.suggestions(for: mood.rawValue))
        }
    }

    func testCounselorDraftIsTeacherControlledAndPrivate() throws {
        var phone = PocketState()
        let checkIn = try XCTUnwrap(phone.waitingCheckIns.first)
        let target = phone.privateReplyTarget(to: checkIn.student, source: .checkIn(checkIn.id))
        let context = try XCTUnwrap(phone.counselorConcernContext(target))
        XCTAssertEqual(context.student, checkIn.student)
        XCTAssertEqual(context.sourceText, "Worried")
        let messagesBefore = phone.current.messages
        let waitingBefore = phone.waitingCheckIns
        let request = CounselorEmailDraft.quickRequests[0]
        func make(_ includeSource: Bool, concern: String = request,
                  recipient: String = "counselor@school.example",
                  sender: String = "teacher@school.example") -> CounselorEmailDraft? {
            CounselorEmailDraft.make(context: context, recipient: recipient,
                                     preferredSender: sender, concern: concern,
                                     includeSource: includeSource)
        }
        let draft = try XCTUnwrap(make(false))
        XCTAssertEqual(draft.recipient, "counselor@school.example")
        XCTAssertEqual(draft.preferredSender, "teacher@school.example")
        XCTAssertTrue(draft.subject.hasPrefix("Practice:"))
        XCTAssertFalse(draft.subject.contains(checkIn.student))
        XCTAssertTrue(draft.body.contains("PRACTICE ONLY"))
        XCTAssertTrue(draft.body.contains(request))
        XCTAssertFalse(draft.body.contains("Worried"), "Source is not included by default")
        let withSource = try XCTUnwrap(make(true))
        XCTAssertTrue(withSource.body.contains("Worried"))
        XCTAssertFalse(withSource.body.contains("Can I try the next challenge?"))
        XCTAssertNil(make(false, concern: "   "))
        XCTAssertNil(make(false, concern: String(repeating: "x", count: 1501)))
        XCTAssertNil(make(false, recipient: "counselor@school.example,other@example.org"))
        XCTAssertNil(make(false, recipient: "counselor@school.example\nBcc: other@example.org"))
        XCTAssertNil(make(false, recipient: "counselor@school.example?bcc=other@example.org"))
        XCTAssertNil(make(false, sender: "invalid"))
        XCTAssertNil(try XCTUnwrap(make(false, sender: "")).preferredSender)
        XCTAssertEqual(phone.current.messages, messagesBefore)
        XCTAssertEqual(phone.waitingCheckIns, waitingBefore)
        let snapshot = String(data: try JSONEncoder().encode(phone.snapshot()), encoding: .utf8)!
        XCTAssertFalse(snapshot.contains("counselor@school.example"))
        XCTAssertFalse(snapshot.contains(request))
        XCTAssertFalse(snapshot.contains("Worried"))
        let mismatched = phone.privateReplyTarget(to: "Gear Bob", source: .checkIn(checkIn.id))
        XCTAssertNil(phone.counselorConcernContext(mismatched))
        let note = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        let messageContext = try XCTUnwrap(phone.counselorConcernContext(phone.privateReplyTarget(to: note.student, source: .message(note.id))))
        XCTAssertEqual(messageContext.sourceText, note.text)
        XCTAssertNil(phone.counselorConcernContext(phone.privateReplyTarget(to: checkIn.student, source: .newMessage)))
        phone.select("five")
        XCTAssertNil(phone.counselorConcernContext(target))
    }

    func testFullCounselorEmailIncludesOnlyTeacherSelectedDetails() throws {
        let phone = PocketState()
        let checkIn = try XCTUnwrap(phone.waitingCheckIns.first)
        let target = phone.privateReplyTarget(to: checkIn.student, source: .checkIn(checkIn.id))
        let context = try XCTUnwrap(phone.counselorConcernContext(target))
        XCTAssertEqual(context.privateFollowUpRequested, true)
        let draft = try XCTUnwrap(CounselorEmailDraft.make(context: context,
            recipient: "counselor@school.example", preferredSender: "",
            concern: "Please check in privately.", includeSource: true,
            includeFollowUp: true, observation: "Student reported being distracted.",
            signature: "Practice Teacher"))
        XCTAssertTrue(draft.body.contains("Student: Sam R."))
        XCTAssertFalse(draft.body.contains("Inventor Bob"))
        XCTAssertTrue(draft.body.contains("Class: Grade 4 • STEM"))
        XCTAssertTrue(draft.body.contains("Reported mood: Worried"))
        XCTAssertTrue(draft.body.contains("Private follow-up requested: Yes"))
        XCTAssertTrue(draft.body.contains("Teacher's observation:\nStudent reported being distracted."))
        XCTAssertTrue(draft.body.contains("Requested support:\nPlease check in privately."))
        XCTAssertTrue(draft.body.hasSuffix("Practice Teacher"))
        XCTAssertFalse(draft.subject.contains(checkIn.student))
        let minimal = try XCTUnwrap(CounselorEmailDraft.make(context: context,
            recipient: "counselor@school.example", preferredSender: "",
            concern: "Please check in privately.", includeSource: false, includeClass: false))
        XCTAssertFalse(minimal.body.contains("Class:"))
        XCTAssertFalse(minimal.body.contains("Reported mood:"))
        XCTAssertFalse(minimal.body.contains("Private follow-up requested:"))
        XCTAssertFalse(minimal.body.contains("Teacher's observation:"))
        XCTAssertFalse(minimal.body.contains("Practice Teacher"))
        XCTAssertNil(CounselorEmailDraft.make(context: context, recipient: "counselor@school.example",
            preferredSender: "", concern: "Support requested.", includeSource: false,
            observation: String(repeating: "x", count: 1501)))
        let incoming = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        let messageContext = try XCTUnwrap(phone.counselorConcernContext(phone.privateReplyTarget(to: incoming.student, source: .message(incoming.id))))
        let messageDraft = try XCTUnwrap(CounselorEmailDraft.make(context: messageContext,
            recipient: "counselor@school.example", preferredSender: "",
            concern: "Please check in privately.", includeSource: true, includeFollowUp: true))
        XCTAssertTrue(messageDraft.body.contains("Selected student message:"))
        XCTAssertFalse(messageDraft.body.contains("Private follow-up requested:"))
    }

    func testParentSquareMessagesArePersonalizedTeacherReviewedDrafts() throws {
        var phone = PocketState()
        let context = try XCTUnwrap(phone.parentContactContext(to: "Inventor Bob"))
        XCTAssertEqual(ParentMessageReason.allCases.map(\.rawValue),
            ["Celebrate a success", "Share a concern", "Learning and progress", "Custom message"])
        let before = phone.current.messages
        let waiting = phone.waitingCheckIns
        var drafts = Set<String>()
        for reason in ParentMessageReason.allCases {
            let input = ParentMessageInput(reason: reason, details: "Built and tested a circuit.",
                nextStep: "Ask about their next design.", signature: "Practice Teacher")
            let message = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
            XCTAssertEqual(context.studentDisplayName, "Sam R.")
            XCTAssertTrue(message.contains("Sam R."))
            XCTAssertFalse(message.contains("Inventor Bob"))
            XCTAssertTrue(message.contains("Grade 4 • STEM"))
            XCTAssertTrue(message.contains(input.details))
            XCTAssertTrue(message.contains(input.nextStep))
            XCTAssertTrue(message.hasSuffix(input.signature))
            XCTAssertTrue(drafts.insert(message).inserted)
            XCTAssertFalse(message.contains("Worried"))
            XCTAssertFalse(message.contains("Can I try the next challenge?"))
            let approved = try XCTUnwrap(ParentMessageDraft.copyText(message + "\nEdited by teacher."))
            XCTAssertTrue(approved.hasPrefix(ParentMessageDraft.practiceLabel))
            XCTAssertTrue(approved.hasSuffix("Edited by teacher."))
        }
        XCTAssertEqual(drafts.count, 4)
        XCTAssertNil(phone.parentMessageDraft(context, input: .init(details: "  ")))
        XCTAssertNil(phone.parentMessageDraft(context, input: .init(details: String(repeating: "x", count: 1501))))
        XCTAssertNil(ParentMessageDraft.copyText(""))
        XCTAssertNil(ParentMessageDraft.copyText(String(repeating: "x", count: 4001)))
        XCTAssertNil(phone.parentContactContext(to: "Not in the class"))
        XCTAssertEqual(phone.current.messages, before)
        XCTAssertEqual(phone.waitingCheckIns, waiting)
        let snapshot = String(data: try JSONEncoder().encode(phone.snapshot()), encoding: .utf8)!
        XCTAssertFalse(snapshot.contains("Ask about their next design."))
        XCTAssertFalse(snapshot.contains("Practice Teacher"))
        XCTAssertTrue(snapshot.contains("Sam R.")) // Abbreviated name of an open practice help request.
        phone.select("five")
        XCTAssertFalse(phone.isCurrentParentContact(context))
        XCTAssertNil(phone.parentMessageDraft(context, input: .init(details: "This must not cross classes.")))
    }

    func testParentContactNamesAreRosterProvidedAndOnlyFirstNameLastInitial() throws {
        var phone = PocketState()
        XCTAssertEqual(ParentStudentName(firstName: "Anne-Marie", lastInitial: "q").displayName, "Anne-Marie Q.")
        XCTAssertNil(ParentStudentName(firstName: "Sam", lastInitial: "Reed").displayName)
        XCTAssertNil(ParentStudentName(firstName: "", lastInitial: "R").displayName)
        let context = try XCTUnwrap(phone.parentContactContext(to: "Gear Bob"))
        XCTAssertEqual(context.studentDisplayName, "Jordan L.")
        let draft = try XCTUnwrap(phone.parentMessageDraft(context, input: .init(reason: .concern, details: "Practice details.")))
        XCTAssertTrue(draft.contains("Jordan L."))
        XCTAssertFalse(draft.contains("Gear Bob"))
        phone.classes[0].parentNames.removeValue(forKey: "Gear Bob")
        XCTAssertNil(phone.parentContactContext(to: "Gear Bob"))
        XCTAssertFalse(phone.isCurrentParentContact(context))
        phone.sampleMatchingRequests(count: 2)
        let generatedStudent = try XCTUnwrap(phone.current.students.last)
        let generatedContext = try XCTUnwrap(phone.parentContactContext(to: generatedStudent))
        XCTAssertFalse(generatedContext.studentDisplayName.contains("Bob"))
        let snapshot = String(decoding: try JSONEncoder().encode(phone.snapshot()), as: UTF8.self)
        XCTAssertTrue(snapshot.contains(generatedContext.studentDisplayName))
        XCTAssertFalse(snapshot.contains("parentNames"))
        XCTAssertTrue(snapshot.contains("Sam R.")) // Abbreviated name of an open practice help request.
    }

    func testGeneralParentContactPreviewsStudentWordsWithoutAutomaticallySharing() throws {
        var phone = PocketState()
        let sam = try XCTUnwrap(phone.preferredParentContactPreview(to: "Inventor Bob"))
        XCTAssertEqual(sam.studentDisplayName, "Sam R.")
        let words = try XCTUnwrap(sam.studentMessage)
        XCTAssertTrue(words.contains("frustrated"))
        let options = phone.parentContactOptions(to: "Inventor Bob")
        XCTAssertEqual(options.count, 1)
        XCTAssertTrue(options.allSatisfy { $0.student == "Inventor Bob" })
        XCTAssertFalse(options.contains { $0.studentMessage == "Can I try the next challenge?" })
        XCTAssertEqual(options.first?.source, sam.source)
        XCTAssertFalse(options.contains { $0.source == .newMessage })
        let defaultInput = ParentMessageInput(reason: .concern, details: "Teacher observation.")
        let privateDraft = try XCTUnwrap(phone.parentMessageDraft(sam, input: defaultInput))
        XCTAssertFalse(privateDraft.contains(words))
        XCTAssertFalse(privateDraft.contains("reported feeling"))
        var quoted = defaultInput
        quoted.messageSharing = .quote
        let withWords = try XCTUnwrap(phone.parentMessageDraft(sam, input: quoted))
        XCTAssertTrue(withWords.contains(words))
        XCTAssertTrue(withWords.contains("Sam R."))
        let gear = try XCTUnwrap(phone.preferredParentContactPreview(to: "Gear Bob"))
        XCTAssertEqual(gear.studentMessage, "Can I try the next challenge?")
        let happy = try XCTUnwrap(phone.preferredParentContactPreview(to: "Rocket Bob"))
        XCTAssertNil(happy.studentMessage)
        XCTAssertEqual(happy.reportedMood, "Happy")
        phone.select("five")
        XCTAssertTrue(phone.parentContactOptions(to: "Inventor Bob").isEmpty)
        XCTAssertNil(phone.parentMessageDraft(sam, input: quoted))
        let copper = try XCTUnwrap(phone.preferredParentContactPreview(to: "Copper Bob"))
        XCTAssertEqual(copper.source, .newMessage)
        XCTAssertNil(copper.studentMessage)
    }

    func testMoodAndMessageSharingSwitchesAreIndependent() throws {
        let phone = PocketState()
        let context = try XCTUnwrap(phone.preferredParentContactPreview(to: "Inventor Bob"))
        let words = try XCTUnwrap(context.studentMessage)
        var input = ParentMessageInput(reason: .concern, details: "Teacher observation.")
        XCTAssertFalse(input.includeMood)
        XCTAssertFalse(input.includeStudentMessage)

        for moodOn in [false, true] {
            for messageOn in [false, true] {
                input.includeMood = moodOn
                input.includeStudentMessage = messageOn
                let draft = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
                XCTAssertEqual(draft.contains("reported feeling worried"), moodOn)
                XCTAssertEqual(draft.contains(words), messageOn)
            }
        }
        input.includeMood = true
        input.includeStudentMessage = true
        input.messageSharing = .summary
        input.messageSummary = "Your child expressed frustration."
        input.includeMood = false
        XCTAssertTrue(input.includeStudentMessage)
        let summary = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
        XCTAssertTrue(summary.contains(input.messageSummary))
        XCTAssertFalse(summary.contains(words))
        input.includeMood = true
        input.includeStudentMessage = false
        XCTAssertTrue(input.includeMood)
        XCTAssertEqual(input.messageSharing, .omit)
        XCTAssertTrue(input.messageSummary.isEmpty)
        input.includeStudentMessage = true
        input.clearStudentSharing()
        XCTAssertFalse(input.includeMood)
        XCTAssertFalse(input.includeStudentMessage)
    }

    func testParentCheckInSharingIsOptionalAndExact() throws {
        var phone = PocketState()
        let check = try XCTUnwrap(phone.waitingCheckIns.first)
        let words = try XCTUnwrap(check.message)
        let source = PrivateReplySource.checkIn(check.id)
        let context = try XCTUnwrap(phone.parentContactContext(to: check.student, source: source))
        XCTAssertEqual(context.reportedMood, "Worried")
        XCTAssertEqual(context.studentMessage, words)
        let before = phone.current.messages
        let waiting = phone.waitingCheckIns

        var input = ParentMessageInput(reason: .concern, details: "I am checking in privately.")
        let neither = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
        XCTAssertFalse(neither.contains("worried"))
        XCTAssertFalse(neither.contains(words))
        input.includeMood = true
        let moodOnly = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
        XCTAssertTrue(moodOnly.contains("reported feeling worried"))
        XCTAssertFalse(moodOnly.contains(words))
        input.messageSharing = .summary
        XCTAssertNil(phone.parentMessageDraft(context, input: input))
        input.messageSummary = try XCTUnwrap(ParentMessageDraft.suggestedSummary(for: words))
        input.details = ""
        let summary = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
        XCTAssertTrue(summary.contains(input.messageSummary))
        XCTAssertTrue(summary.contains("reported feeling worried"))
        XCTAssertFalse(summary.contains(words))
        input.messageSharing = .quote
        let quote = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
        XCTAssertTrue(quote.contains(words))
        XCTAssertFalse(quote.contains(input.messageSummary))
        input.includeMood = false
        XCTAssertFalse(try XCTUnwrap(phone.parentMessageDraft(context, input: input)).contains("reported feeling worried"))
        input.messageSharing = .omit
        XCTAssertNil(phone.parentMessageDraft(context, input: input))
        XCTAssertNil(phone.parentContactContext(to: "Gear Bob", source: source))
        XCTAssertEqual(phone.current.messages, before)
        XCTAssertEqual(phone.waitingCheckIns, waiting)
        XCTAssertFalse(String(decoding: try JSONEncoder().encode(phone.snapshot()), as: UTF8.self).contains(words))
        phone.select("five")
        input.messageSharing = .quote
        XCTAssertNil(phone.parentMessageDraft(context, input: input))
    }

    func testParentMessageContextUsesOnlySelectedStudentAndClearlySeparateMood() throws {
        var phone = PocketState()
        let incoming = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        let source = PrivateReplySource.message(incoming.id)
        let first = try XCTUnwrap(phone.parentContactContext(to: incoming.student, source: source))
        XCTAssertNil(first.reportedMood, "Another student's check-in must not be used")
        XCTAssertEqual(first.studentMessage, incoming.text)
        XCTAssertNil(phone.parentContactContext(to: "Inventor Bob", source: source))
        phone.sampleCheckIn(to: incoming.student, mood: .happy, message: "My separate private check-in.")
        XCTAssertFalse(phone.isCurrentParentContact(first))
        let context = try XCTUnwrap(phone.parentContactContext(to: incoming.student, source: source))
        XCTAssertEqual(context.reportedMood, "Happy")
        XCTAssertEqual(context.studentMessage, incoming.text)
        var input = ParentMessageInput(reason: .custom, includeMood: true, messageSharing: .quote)
        let draft = try XCTUnwrap(phone.parentMessageDraft(context, input: input))
        XCTAssertTrue(draft.contains("In a separate recent check-in"))
        XCTAssertTrue(draft.contains("reported feeling happy"))
        XCTAssertTrue(draft.contains(incoming.text))
        XCTAssertFalse(draft.contains("My separate private check-in."))
        let general = try XCTUnwrap(phone.parentContactContext(to: incoming.student))
        XCTAssertNil(phone.parentMessageDraft(general, input: input))
        let noComment = try XCTUnwrap(phone.current.moods.first(where: { $0.student == "Rocket Bob" }))
        let noCommentContext = try XCTUnwrap(phone.parentContactContext(to: noComment.student, source: .checkIn(noComment.id)))
        XCTAssertNil(noCommentContext.studentMessage)
        XCTAssertNil(phone.parentMessageDraft(noCommentContext, input: input))
        input.messageSharing = .omit
        XCTAssertNotNil(phone.parentMessageDraft(noCommentContext, input: input))
        XCTAssertNil(ParentMessageDraft.suggestedSummary(for: "New arbitrary student text"))
        phone.sampleStudentMessage(to: incoming.student)
        let latest = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        let latestContext = try XCTUnwrap(phone.parentContactContext(to: incoming.student, source: .message(latest.id)))
        input.messageSharing = .quote
        XCTAssertFalse(try XCTUnwrap(phone.parentMessageDraft(latestContext, input: input)).contains(incoming.text))
    }

    func testReturnedMessageHasContextAndRequiresAnExplicitReply() throws {
        var phone = PocketState()
        let incoming = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        let target = phone.privateReplyTarget(to: incoming.student, source: .message(incoming.id))
        let before = phone.current.messages.count
        let choices = try XCTUnwrap(phone.privateReplySuggestions(target))
        XCTAssertEqual(phone.privateReplyContext(target), "Can I try the next challenge?")
        XCTAssertEqual(choices.recommended.first, "Yes, you may try the next challenge.")
        XCTAssertEqual(phone.current.messages.count, before)
        XCTAssertTrue(phone.approvePrivateReply("Let's check your work together first.", target: target))
        XCTAssertTrue(phone.hasMessageResponse(incoming))
        XCTAssertTrue(phone.unansweredPrivateMessages.isEmpty)
        XCTAssertEqual(phone.current.messages.last?.replyToMessageID, incoming.id)
        XCTAssertEqual(phone.pending.first { $0.id == "q2" }?.status, .waiting)
        phone.sampleStudentMessage(to: incoming.student)
        let returned = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        XCTAssertFalse(returned.fromTeacher)
        XCTAssertNotEqual(returned.id, incoming.id)
        let replyTarget = phone.privateReplyTarget(to: returned.student, source: .message(returned.id))
        XCTAssertEqual(phone.privateReplySuggestions(replyTarget)?.recommended.first, "Of course. Show me what you've tried so far.")
        XCTAssertTrue(phone.approvePrivateReply("Let's look at your next step together.", target: replyTarget))
        XCTAssertTrue(phone.unansweredPrivateMessages.isEmpty)
    }
    func testPrivateReplyRejectsWrongStudentClassAndOversizeTextAndStaysOffWatch() throws {
        var phone = PocketState()
        let incoming = try XCTUnwrap(phone.unansweredPrivateMessages.first)
        let wrong = phone.privateReplyTarget(to: "Inventor Bob", source: .message(incoming.id))
        XCTAssertNil(phone.privateReplySuggestions(wrong))
        XCTAssertFalse(phone.approvePrivateReply("Hello.", target: wrong))
        let target = phone.privateReplyTarget(to: incoming.student, source: .message(incoming.id))
        XCTAssertFalse(phone.approvePrivateReply(String(repeating: "x", count: 401), target: target))
        phone.select("five")
        XCTAssertNil(phone.privateReplyContext(target))
        XCTAssertFalse(phone.approvePrivateReply("Hi there.", target: target))
        XCTAssertTrue(phone.current.messages.isEmpty)
        phone.select("four")
        XCTAssertTrue(phone.approvePrivateReply("Private approved reply.", target: target))
        let json = String(data: try JSONEncoder().encode(phone.snapshot()), encoding: .utf8)!
        XCTAssertFalse(json.contains("Private approved reply."))
        XCTAssertFalse(json.contains("Can I try the next challenge?"))
        XCTAssertFalse(json.contains("Worried"))
        XCTAssertFalse(json.contains("privateFollowUpRequested"))
        XCTAssertFalse(json.contains("replyToMessageID"))
    }
    func testComposerPreservesExplicitHelpLineMeaning() throws {
        var phone = PocketState()
        let target = phone.privateReplyTarget(to: "Inventor Bob", source: .helpRequest("q1"))
        XCTAssertEqual(phone.privateReplyContext(target), "My circuit stopped working.")
        XCTAssertTrue(phone.approvePrivateReply("I'm coming.", target: target))
        XCTAssertEqual(phone.pending.first?.status, .onTheWay)
        XCTAssertEqual(phone.current.helpLine.first?.requestIDs, ["q1"])
        XCTAssertFalse(phone.approvePrivateReply("I'm coming.", target: target))
        XCTAssertTrue(phone.apply(phone.command(.resolve, requestID: "q1")).accepted)
        let resolvedTarget = phone.privateReplyTarget(to: "Inventor Bob", source: .helpRequest("q1"))
        XCTAssertFalse(phone.approvePrivateReply("Try again.", target: resolvedTarget))
    }
    func testTimerDeadlineAndSingleExpiry() {
        var phone = PocketState()
        let now = Date(timeIntervalSince1970: 1000)
        phone.setTimer(minutes: 1)
        XCTAssertTrue(phone.apply(phone.command(.timerToggle), at: now).accepted)
        XCTAssertEqual(phone.snapshot(at: now).timer.seconds(at: now.addingTimeInterval(20)), 40)
        XCTAssertTrue(phone.tick(at: now.addingTimeInterval(61)))
        XCTAssertFalse(phone.tick(at: now.addingTimeInterval(62)))
        XCTAssertTrue(phone.current.timer.finished)
        phone.select("five")
        XCTAssertEqual(phone.current.timer.remaining, 600)
    }
}
