export const WHITEBOARD_OBJECT_TYPES = Object.freeze(["path", "line", "dimension", "rectangle", "ellipse", "triangle", "diamond", "pentagon", "hexagon", "star", "arrow", "cube", "rectangular-prism", "triangular-prism", "hexagonal-prism", "cylinder", "cone", "pyramid", "sphere", "hemisphere", "shape-fragment", "text", "image", "youtube"]);

export function createWhiteboardObject(type, values = {}) {
  if (!WHITEBOARD_OBJECT_TYPES.includes(type)) return null;
  return { id: globalThis.crypto?.randomUUID?.() ?? `object-${Date.now()}-${Math.random().toString(16).slice(2)}`, type, ...values };
}

export function objectBounds(object) {
  if (!object) return null;
  if (object.type === "path") {
    const xs = object.points.map((point) => point.x), ys = object.points.map((point) => point.y);
    return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(12, Math.max(...xs) - Math.min(...xs)), height: Math.max(12, Math.max(...ys) - Math.min(...ys)) };
  }
  if (object.type === "dimension") {
    const angle = Math.atan2(object.height ?? 0, object.width ?? 0);
    const offset = Number(object.annotationOffset ?? 18);
    const offsetX = -Math.sin(angle) * offset, offsetY = Math.cos(angle) * offset;
    const labelX = object.x + (object.width ?? 0) / 2 + offsetX, labelY = object.y + (object.height ?? 0) / 2 + offsetY;
    const xs = [object.x, object.x + (object.width ?? 0), object.x + offsetX, object.x + (object.width ?? 0) + offsetX, labelX - 120, labelX + 120];
    const ys = [object.y, object.y + (object.height ?? 0), object.y + offsetY, object.y + (object.height ?? 0) + offsetY, labelY - 28, labelY + 28];
    return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(12, Math.max(...xs) - Math.min(...xs)), height: Math.max(12, Math.max(...ys) - Math.min(...ys)) };
  }
  return { x: Math.min(object.x, object.x + (object.width ?? 0)), y: Math.min(object.y, object.y + (object.height ?? 0)), width: Math.max(12, Math.abs(object.width ?? 0)), height: Math.max(12, Math.abs(object.height ?? 0)) };
}

export function rotateWhiteboardPoint(point, center, angle) {
  const x = point.x - center.x, y = point.y - center.y;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  return { x: center.x + x * cosine - y * sine, y: center.y + x * sine + y * cosine };
}

export function hitTestObjects(objects, point) {
  return [...objects].reverse().find((object) => {
    const bounds = objectBounds(object);
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const local = object.rotation && object.type !== "dimension" && object.type !== "youtube"
      ? rotateWhiteboardPoint(point, center, -object.rotation) : point;
    const padding = 10;
    return local.x >= bounds.x - padding && local.x <= bounds.x + bounds.width + padding &&
      local.y >= bounds.y - padding && local.y <= bounds.y + bounds.height + padding;
  }) ?? null;
}

export function moveWhiteboardObject(object, dx, dy) {
  if (object.type === "path") return { ...object, points: object.points.map((point) => ({ x: point.x + dx, y: point.y + dy })) };
  return { ...object, x: object.x + dx, y: object.y + dy };
}

export function resizeWhiteboardObject(object, width, height) {
  if (object.type === "path") {
    const bounds = objectBounds(object), sx = Math.max(12, width) / bounds.width, sy = Math.max(12, height) / bounds.height;
    return { ...object, points: object.points.map((point) => ({ x: bounds.x + (point.x - bounds.x) * sx, y: bounds.y + (point.y - bounds.y) * sy })) };
  }
  return { ...object, width: Math.max(12, width), height: Math.max(12, height) };
}

export function duplicateWhiteboardObject(object, offset = 24) {
  const copy = structuredClone(object);
  copy.id = globalThis.crypto?.randomUUID?.() ?? `object-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return moveWhiteboardObject(copy, offset, offset);
}

export function expandWhiteboardSelection(objects, ids) {
  const selected = new Set(ids);
  const groups = new Set(objects.filter((object) => selected.has(object.id) && object.groupId).map(({ groupId }) => groupId));
  return objects.filter((object) => selected.has(object.id) || groups.has(object.groupId));
}

export function whiteboardObjectsInArea(objects, start, end) {
  const left = Math.min(start.x, end.x), right = Math.max(start.x, end.x);
  const top = Math.min(start.y, end.y), bottom = Math.max(start.y, end.y);
  return objects.filter((object) => {
    if (object.strokeStyle === "eraser") return false;
    const { x, y, width, height } = objectBounds(object);
    const angle = object.type === "dimension" || object.type === "youtube" ? 0 : object.rotation ?? 0;
    const center = { x: x + width / 2, y: y + height / 2 };
    const halfWidth = (Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * height) / 2;
    const halfHeight = (Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * height) / 2;
    return center.x + halfWidth >= left && center.x - halfWidth <= right &&
      center.y + halfHeight >= top && center.y - halfHeight <= bottom;
  });
}

export function duplicateWhiteboardSelection(objects) {
  const groupIds = new Map();
  return objects.map((object) => {
    const copy = duplicateWhiteboardObject(object);
    delete copy.locked;
    if (object.groupId) {
      if (!groupIds.has(object.groupId)) groupIds.set(object.groupId, copy.id);
      copy.groupId = groupIds.get(object.groupId);
    }
    return copy;
  });
}
