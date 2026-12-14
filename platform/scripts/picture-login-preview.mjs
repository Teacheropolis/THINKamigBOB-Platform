const COSTUMES = [
  ["Astronaut Bob", 0], ["Pirate Bob", 1], ["Wizard Bob", 2], ["Detective Bob", 3],
  ["Chef Bob", 4], ["Firefighter Bob", 5], ["Scientist Bob", 7], ["Inventor Bob", 8],
  ["Gardener Bob", 9], ["Mail Carrier Bob", 10], ["Reader Bob", 11], ["Artist Bob", 12],
  ["Rock Star Bob", 13], ["Pilot Bob", 14],
];
const PETS = [
  ["owl"], ["fox"], ["turtle"], ["octopus"], ["penguin"],
  ["rabbit"], ["giraffe"], ["dolphin"], ["koala"], ["monkey"],
  ["zebra"], ["panda"], ["otter"], ["frog"], ["eagle"], ["beaver"],
];
const PLACES = [
  ["treehouse", "in the treehouse"], ["beach", "at the beach"],
  ["library", "in the library"], ["moon", "on the moon"],
  ["castle", "at the castle"], ["garden", "in the garden"],
  ["cave", "in the cave"], ["island", "on the island"],
  ["mountain", "on the mountain"], ["museum", "at the museum"],
  ["waterfall", "at the waterfall"], ["playground", "at the playground"],
  ["desert", "in the desert"], ["forest", "in the forest"],
  ["lighthouse", "at the lighthouse"], ["spaceship", "in the spaceship"],
];

const groups = [
  { title: "Dress Bob", options: COSTUMES },
  { title: "Pick Bob’s pet", options: PETS },
  { title: "Pick a place", options: PLACES },
];

const bobSheet = { width: 1536, height: 1024 };
const bobRows = [
  [0, 344, [0, 300, 608, 916, 1208, 1536]],
  [345, 657, [0, 345, 603, 915, 1201, 1536]],
  [665, 974, [0, 310, 608, 915, 1248, 1536]],
];

function bobArt(cell) {
  const column = cell % 5;
  const [top, bottom, boundaries] = bobRows[Math.floor(cell / 5)];
  const left = boundaries[column];
  const width = boundaries[column + 1] - left;
  const height = bottom - top;
  const horizontalSize = 100 * bobSheet.width / width;
  const verticalSize = 100 * bobSheet.height / height;
  const horizontalPosition = 100 * left / (bobSheet.width - width);
  const verticalPosition = 100 * top / (bobSheet.height - height);
  return `<span class="picture-bob" aria-hidden="true" style="aspect-ratio:${width}/${height};background-size:${horizontalSize}% ${verticalSize}%;background-position:${horizontalPosition}% ${verticalPosition}%"></span>`;
}

function tileArt(kind, index) {
  return `<span class="picture-${kind}" aria-hidden="true" style="background-position:${index % 4 / 3 * 100}% ${Math.floor(index / 4) / 3 * 100}%"></span>`;
}

const optionArt = (group, option, index) => group === 0 ? bobArt(option[1]) : tileArt(group === 1 ? "pet" : "place", index);

export function teacherPictureMarkup(student) {
  if (!student.picture) return student.pictureIsSet ? "Reset picture to print" : "Not set";
  const tiles = groups.map((group, category) => {
    const index = group.options.findIndex((option, i) => (category === 0 ? option[1] : i) === student.picture[category]);
    if (index < 0) return null;
    const option = group.options[index];
    return `<span class="tile">${optionArt(category, option, index)}${option[0]}</span>`;
  });
  return tiles.includes(null) ? "Reset picture to print" : `<div class="sequence">${tiles.join("")}</div>`;
}

export function studentPictureChoicesMarkup(picture = []) {
  return groups.map((group, category) => {
    const current = group.options.find((option, index) => (category === 0 ? option[1] : index) === picture[category]);
    return `<details class="platform-picture-category"${category === 0 ? " open" : ""}>
    <summary>${category + 1}. ${group.title}<span data-picture-selected>${current ? ` · ${current[0]}` : ""}</span></summary>
    <div class="platform-picture-options">${group.options.map((option, index) => `<label><input type="radio" name="picture-${category}" value="${category === 0 ? option[1] : index}" data-picture-label="${option[0]}"${(category === 0 ? option[1] : index) === picture[category] ? " checked" : ""}>${optionArt(category, option, index)}<span>${option[0]}</span></label>`).join("")}</div>
  </details>`;
  }).join("");
}

const panel = document.querySelector("[data-picture-panel]");
const scene = document.querySelector("[data-picture-scene]");
const title = document.querySelector("[data-picture-title]");
const status = document.querySelector("[data-picture-status]");
let selections = [];
let practicePicture = null;
let step = 0;

function showChoices({ focus = false } = {}) {
  const group = groups[step];
  const costume = COSTUMES[selections[0]];
  const pet = PETS[selections[1]];
  const place = PLACES[selections[2]];
  scene.dataset.place = place?.[0] || "";
  scene.innerHTML = `${place ? tileArt("place", selections[2]) : ""}<div class="picture-scene-characters">${costume ? bobArt(costume[1]) : ""}${pet ? tileArt("pet", selections[1]) : ""}</div>`;
  if (!group) {
    title.textContent = practicePicture ? "How did you do?" : "Remember your Secret Picture";
    if (practicePicture) {
      const correct = practicePicture.every((choice, index) => choice === selections[index]);
      status.textContent = correct ? "You rebuilt your Secret Picture!" : "That picture was different. Try again.";
      panel.innerHTML = '<button type="button" data-picture-retry>Try Again</button> <button type="button" data-picture-reset>Make a New Picture</button>';
    } else {
      status.textContent = `${costume[0]} and the ${pet[0]} ${place[1]}.`;
      panel.innerHTML = '<button type="button" data-picture-practice>Practice My Sign-In</button> <button type="button" data-picture-back>Back</button>';
    }
  } else {
    title.textContent = `${step + 1}. ${group.title}`;
    status.textContent = practicePicture ? "Rebuild the picture you just made." : "Choose one picture.";
    panel.innerHTML = `<div class="picture-options">${group.options.map((option, index) => `<button type="button" data-picture-choice="${index}" aria-pressed="${selections[step] === index}">${optionArt(step, option, index)}<span>${option[0]}</span></button>`).join("")}</div>${step ? '<button type="button" data-picture-back>Back</button>' : ""}`;
  }
  if (focus) title.focus();
}

panel?.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-picture-choice")) {
    selections[step] = Number(button.dataset.pictureChoice);
    step += 1;
  } else if (button.hasAttribute("data-picture-back")) {
    step -= 1;
    selections.length = step;
  } else {
    if (button.hasAttribute("data-picture-practice")) practicePicture = [...selections];
    if (button.hasAttribute("data-picture-reset")) practicePicture = null;
    selections = [];
    step = 0;
  }
  showChoices({ focus: true });
});

if (panel) showChoices();
