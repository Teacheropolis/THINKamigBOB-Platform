const COSTUMES = [
  ["Astronaut Bob", 0], ["Pirate Bob", 1], ["Wizard Bob", 2], ["Detective Bob", 3],
  ["Chef Bob", 4], ["Firefighter Bob", 5], ["Scientist Bob", 7], ["Inventor Bob", 8],
  ["Gardener Bob", 9], ["Mail Carrier Bob", 10], ["Reader Bob", 11], ["Artist Bob", 12],
  ["Rock Star Bob", 13], ["Pilot Bob", 14],
];
const PETS = [
  ["owl", "🦉"], ["fox", "🦊"], ["turtle", "🐢"], ["octopus", "🐙"], ["penguin", "🐧"],
  ["rabbit", "🐇"], ["giraffe", "🦒"], ["dolphin", "🐬"], ["koala", "🐨"], ["monkey", "🐒"],
  ["zebra", "🦓"], ["panda", "🐼"], ["otter", "🦦"], ["frog", "🐸"], ["eagle", "🦅"], ["beaver", "🦫"],
];
const PLACES = [
  ["treehouse", "🏡", "in the treehouse"], ["beach", "🏖️", "at the beach"],
  ["library", "📚", "in the library"], ["moon", "🌕", "on the moon"],
  ["castle", "🏰", "at the castle"], ["garden", "🌻", "in the garden"],
  ["cave", "🪨", "in the cave"], ["island", "🏝️", "on the island"],
  ["mountain", "🏔️", "on the mountain"], ["museum", "🏛️", "at the museum"],
  ["waterfall", "🏞️", "at the waterfall"], ["playground", "🛝", "at the playground"],
  ["desert", "🏜️", "in the desert"], ["forest", "🌲", "in the forest"],
  ["lighthouse", "🌊", "at the lighthouse"], ["spaceship", "🚀", "in the spaceship"],
];

const groups = [
  { title: "Dress Bob", options: COSTUMES },
  { title: "Pick Bob’s pet", options: PETS },
  { title: "Pick a place", options: PLACES },
];

const sprite = (cell) => `<span class="picture-bob" aria-hidden="true" style="background-position:${cell % 5 * 25}% ${Math.floor(cell / 5) * 25}%"></span>`;
const icon = (symbol) => `<span class="picture-icon" aria-hidden="true">${symbol}</span>`;
const optionArt = (group, option) => group === 0 ? sprite(option[1]) : icon(option[1]);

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
  scene.innerHTML = `<div class="picture-scene-place">${place ? icon(place[1]) : ""}</div><div class="picture-scene-characters">${costume ? sprite(costume[1]) : ""}${pet ? icon(pet[1]) : ""}</div>`;
  if (!group) {
    title.textContent = practicePicture ? "How did you do?" : "Remember your Secret Picture";
    if (practicePicture) {
      const correct = practicePicture.every((choice, index) => choice === selections[index]);
      status.textContent = correct ? "You rebuilt your Secret Picture!" : "That picture was different. Try again.";
      panel.innerHTML = '<button type="button" data-picture-retry>Try Again</button> <button type="button" data-picture-reset>Make a New Picture</button>';
    } else {
      status.textContent = `${costume[0]} and the ${pet[0]} ${place[2]}.`;
      panel.innerHTML = '<button type="button" data-picture-practice>Practice My Sign-In</button> <button type="button" data-picture-back>Back</button>';
    }
  } else {
    title.textContent = `${step + 1}. ${group.title}`;
    status.textContent = practicePicture ? "Rebuild the picture you just made." : "Choose one picture.";
    panel.innerHTML = `<div class="picture-options">${group.options.map((option, index) => `<button type="button" data-picture-choice="${index}" aria-pressed="${selections[step] === index}">${optionArt(step, option)}<span>${option[0]}</span></button>`).join("")}</div>${step ? '<button type="button" data-picture-back>Back</button>' : ""}`;
  }
  if (focus) title.focus();
}

panel.addEventListener("click", (event) => {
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

showChoices();
