import Foundation
var phone = PocketState()
let command = phone.command(.coming, requestID: "q1")
precondition(phone.apply(command).accepted)
precondition(phone.apply(command).accepted)
precondition(phone.pending.first?.status == .onTheWay)
precondition(phone.current.messages.filter { $0.text == "I'm coming." }.count == 1)
let previous = phone.command(.resolve, requestID: "q1")
phone.select("five")
precondition(!phone.apply(previous).accepted)
phone.select("four")
precondition(!phone.apply(previous).accepted)
precondition(phone.pending.count == 3)
let reply = phone.command(.quickReply, requestID: "q1", value: "No. Try something else.")
precondition(phone.apply(reply).accepted)
precondition(phone.current.messages.last?.text == "No. Try something else.")
let json = String(data: try JSONEncoder().encode(phone.snapshot()), encoding: .utf8)!
precondition(json.contains("circuit stopped working") && !json.contains("Can I try the next challenge?") && !json.contains("Worried") && !json.contains("No. Try something else."))
let now = Date(timeIntervalSince1970: 1000)
phone.setTimer(minutes: 1)
let start = phone.command(.timerToggle)
precondition(phone.apply(start, at: now).accepted)
precondition(phone.snapshot(at: now).timer.seconds(at: now.addingTimeInterval(20)) == 40)
precondition(phone.tick(at: now.addingTimeInterval(61)))
precondition(!phone.tick(at: now.addingTimeInterval(62)))
precondition(phone.current.timer.finished)
phone.select("five")
precondition(phone.current.timer.remaining == 600)
print("PASS: acknowledgement and idempotence; stale class/revision; quick replies and snapshot privacy; timer expiry and class isolation")

let names = PocketState()
precondition(names.current.teacherLabel(for: "Inventor Bob") == "Sam R. · Inventor Bob")
let snapshot = try JSONDecoder().decode(WatchSnapshot.self, from: JSONEncoder().encode(names.snapshot()))
precondition(snapshot.requests.first?.teacherLabel == "Sam R. · Inventor Bob")
let check = names.waitingCheckIns[0]
let counselor = names.counselorConcernContext(names.privateReplyTarget(to: check.student, source: .checkIn(check.id)))!
let counselorDraft = CounselorEmailDraft.make(context: counselor, recipient: "counselor@school.example", preferredSender: "", concern: "Please check in.", includeSource: false)!
precondition(counselorDraft.body.contains("Student: Sam R.") && !counselorDraft.body.contains("Inventor Bob"))
let parent = names.parentContactContext(to: "Inventor Bob")!
let parentDraft = names.parentMessageDraft(parent, input: .init(reason: .celebrate, details: "Completed a challenge."))!
precondition(parentDraft.contains("Sam R.") && !parentDraft.contains("Inventor Bob"))
print("PASS: paired teacher names, abbreviated names in external drafts")
