// Only copy changed fields. False, empty strings and empty arrays are meaningful.
export function changes(before, after) {
  return Object.fromEntries(Object.entries(after).filter(([key, value]) =>
    JSON.stringify(before?.[key]) !== JSON.stringify(value)));
}

export function mergeChoices(before, after, destination) {
  const removed = new Set(before.filter(item => !after.includes(item)));
  return [...new Set([...destination.filter(item => !removed.has(item)), ...after.filter(item => !before.includes(item))])];
}

export async function copiedStepId(target, sourceId) {
  const bytes = new TextEncoder().encode(JSON.stringify([target, sourceId]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return "shared-" + Array.from(new Uint8Array(digest).slice(0, 16), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function offerCopy(label, open) {
  document.querySelector(".class-copy-offer")?.remove();
  const notice = document.createElement("aside");
  notice.className = "class-copy-offer";
  notice.innerHTML = `<span role="status"></span><button type="button">Copy to other classes</button><button type="button" aria-label="Dismiss copy option">×</button>`;
  notice.firstChild.textContent = label;
  notice.querySelector("button").onclick = () => { notice.remove(); open(); };
  notice.lastChild.onclick = () => notice.remove();
  document.body.append(notice);
  // Stay above the whiteboard and other full-screen editors without taking focus.
  if (notice.showPopover) {
    notice.popover = "manual";
    notice.showPopover();
  }
}
