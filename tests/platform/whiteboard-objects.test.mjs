import test from "node:test";
import assert from "node:assert/strict";
import { createWhiteboardObject, duplicateWhiteboardObject, hitTestObjects, moveWhiteboardObject, objectBounds, resizeWhiteboardObject, expandWhiteboardSelection, whiteboardObjectsInArea, duplicateWhiteboardSelection } from "../../platform/scripts/whiteboard-objects.mjs";

test("whiteboard objects can be selected, moved, resized, and duplicated", () => {
  const rectangle = createWhiteboardObject("rectangle", { x: 20, y: 30, width: 100, height: 80 });
  assert.equal(hitTestObjects([rectangle], { x: 50, y: 50 }).id, rectangle.id);
  assert.equal(moveWhiteboardObject(rectangle, 10, 15).x, 30);
  assert.equal(resizeWhiteboardObject(rectangle, 160, 120).width, 160);
  const duplicate = duplicateWhiteboardObject(rectangle);
  assert.notEqual(duplicate.id, rectangle.id);
  assert.equal(duplicate.x, rectangle.x + 24);
});

test("freehand paths retain editable bounds", () => {
  const path = createWhiteboardObject("path", { points: [{ x: 10, y: 20 }, { x: 50, y: 70 }] });
  assert.deepEqual(objectBounds(path), { x: 10, y: 20, width: 40, height: 50 });
  assert.equal(moveWhiteboardObject(path, 5, 7).points[0].x, 15);
  assert.equal(resizeWhiteboardObject(path, 80, 100).points[1].x, 90);
});

test("workshop 3D shapes use the shared editable object model", () => {
  for (const type of ["cube", "rectangular-prism", "cylinder", "cone", "pyramid", "sphere"]) {
    const shape = createWhiteboardObject(type, { x: 10, y: 20, width: 120, height: 90 });
    assert.equal(shape.type, type);
    assert.equal(resizeWhiteboardObject(shape, 180, 140).height, 140);
  }
});

test("CAD dimensions remain movable and resizable objects", () => {
  const dimension = createWhiteboardObject("dimension", { x: 20, y: 30, width: 200, height: 0, label: "Width", unit: "cm" });
  assert.equal(dimension.type, "dimension");
  assert.equal(moveWhiteboardObject(dimension, 10, 5).x, 30);
  assert.equal(resizeWhiteboardObject(dimension, 250, 20).width, 250);
  assert.ok(objectBounds({ ...dimension, annotationOffset: 80 }).height >= 80);
  assert.ok(objectBounds(dimension).width >= 240);
});


test("rotated whiteboard shapes are selectable along their visible bounds", () => {
  const shape = createWhiteboardObject("triangle", { x: 100, y: 100, width: 100, height: 20, rotation: Math.PI / 2 });
  assert.equal(hitTestObjects([shape], { x: 150, y: 148 }), shape);
  assert.equal(hitTestObjects([shape], { x: 108, y: 110 }), null);
  shape.rotation = Math.PI;
  assert.equal(hitTestObjects([shape], { x: 108, y: 110 }), shape);
});

test("marquee selection expands to include all members of a whiteboard group", () => {
  const first = createWhiteboardObject("rectangle", { x: 10, y: 10, width: 20, height: 20, groupId: "group" });
  const second = createWhiteboardObject("text", { x: 60, y: 20, width: 30, height: 20, groupId: "group", locked: true });
  const outside = createWhiteboardObject("triangle", { x: 105, y: 20, width: 30, height: 20 });
  const eraser = createWhiteboardObject("path", { points: [{ x: 15, y: 15 }], strokeStyle: "eraser" });
  const objects = [first, second, outside, eraser];
  const hits = whiteboardObjectsInArea(objects, { x: 32, y: 32 }, { x: 5, y: 5 });
  assert.deepEqual(hits, [first]);
  assert.deepEqual(expandWhiteboardSelection(objects, hits.map(({ id }) => id)), [first, second]);
  assert.deepEqual(expandWhiteboardSelection(objects, [outside.id]), [outside]);
});

test("duplicating grouped objects keeps the copies together without joining the original group", () => {
  const original = [
    createWhiteboardObject("rectangle", { x: 10, y: 10, width: 20, height: 20, groupId: "original", locked: true }),
    createWhiteboardObject("text", { x: 60, y: 20, width: 30, height: 20, groupId: "original" }),
  ];
  const copies = duplicateWhiteboardSelection(original);
  assert.notEqual(copies[0].groupId, "original");
  assert.equal(copies[0].groupId, copies[1].groupId);
  assert.equal(copies[1].x - copies[0].x, original[1].x - original[0].x);
  assert.equal(copies[0].locked, undefined);
  assert.equal(original[0].locked, true);
});
