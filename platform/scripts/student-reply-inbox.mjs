// Shared student inbox presentation for Bobiscool and the Mac-only rehearsal.
// "New" means an actual teacher reply newer than this conversation's read watermark.
export function unreadTeacherReplies(item) {
  const seen = Number.isSafeInteger(item?.seen) ? item.seen : 0;
  return (item?.replies || []).filter(reply => !reply.bob && Number.isSafeInteger(reply.at) && reply.at > seen);
}
export function prioritizeReplyThreads(items = []) {
  const latest = item => Math.max(0, ...unreadTeacherReplies(item).map(reply => reply.at));
  return [...items].sort((a, b) => latest(b) - latest(a));
}
export function renderStudentReplyInbox(root, items, onRead) {
  const add = (parent, tag, text, className) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  };
  // Keep the live announcement separate from the message bodies to avoid having
  // assistive technologies read the entire inbox aloud on each update.
  const count = items.reduce((sum, item) => sum + unreadTeacherReplies(item).length, 0);
  const announcement = add(root, 'div', count === 1 ? '✉ You have a new teacher reply!' :
    count ? '✉ You have ' + count + ' new teacher replies!' : '', 'student-reply-alert');
  announcement.setAttribute('role', 'status');
  announcement.hidden = !count;
  if (!items.length) add(root, 'p', 'No messages yet.', 'student-reply-muted');
  for (const item of prioritizeReplyThreads(items)) {
    const unread = unreadTeacherReplies(item);
    const article = add(root, 'article', '', 'student-reply-thread' + (unread.length ? ' student-reply-unread' : ''));
    if (unread.length) add(article, 'strong', '✉ New teacher reply', 'student-reply-new-label');
    if (item.at) {
      const time = add(article, 'time', new Date(item.at).toLocaleString(), 'student-reply-muted');
      time.dateTime = new Date(item.at).toISOString();
    }
    add(article, 'div', 'Your message', 'student-reply-label');
    if (item.mood) add(article, 'strong', item.mood);
    if (item.text) add(article, 'p', item.text);
    for (const reply of item.replies || []) {
      const isNew = unread.includes(reply);
      const box = add(article, 'div', '', 'student-reply-response' + (isNew ? ' student-reply-response-new' : ''));
      add(box, 'strong', reply.bob ? 'Bob (automatic)' : 'Teacher replied');
      add(box, 'p', reply.text);
    }
    if (!item.replies?.length) add(article, 'p', 'Waiting for a reply.', 'student-reply-muted');
    if (unread.length) {
      const button = add(article, 'button', '✓ I read it', 'student-reply-read');
      button.type = 'button';
      button.setAttribute('aria-label', 'Mark teacher reply as read');
      const feedback = add(article, 'p', '', 'student-reply-muted');
      feedback.setAttribute('role', 'status');
      const until = Math.max(...unread.map(reply => reply.at));
      button.addEventListener('click', async () => {
        button.disabled = true;
        try { await onRead(item.id, until); }
        catch {
          feedback.textContent = 'Could not mark as read. Please try again.';
          button.disabled = false;
        }
      });
    }
  }
}
