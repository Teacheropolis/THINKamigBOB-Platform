export function updateStudentEntryMode(form, input) {
  const methods = [...form.querySelectorAll("[data-entry-mode]")];
  if (methods.length) {
    const mode = input?.dataset.entryMode || "";
    form.elements.mode.value = mode;
    methods.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.entryMode === mode)));
    form.querySelector("[data-picture-private-code]").hidden = mode !== "code";
    form.querySelector("[data-entry-picture-choices]").hidden = mode !== "sign-in";
    form.querySelector('[type="submit"]').disabled = !mode || !form.elements.studentId.value;
    form.elements.studentCode.value = "";
    form.querySelector("[data-error]").hidden = true;
    for (const choice of form.querySelectorAll("[data-picture-label]:checked")) choice.checked = false;
    for (const label of form.querySelectorAll("[data-picture-selected]")) label.textContent = "";
    form.querySelectorAll(".platform-picture-category").forEach((group, i) => group.open = i === 0);
    if (mode === "code") form.elements.studentCode.focus();
    return;
  }
  const code = form.querySelector("[data-use-code]");
  const setup = form.querySelector("[data-setup-picture]");
  if (!setup) return;
  if (input !== setup) setup.checked = false;
  if (code && input !== code) code.checked = false;
  const mode = setup.checked ? "setup" : code?.checked ? "code" : "sign-in";
  form.elements.mode.value = mode;
  const title = form.querySelector("[data-entry-title]");
  title.hidden = mode === "code";
  title.textContent = mode === "setup" ? "Enter your code and choose a new picture" : "Choose your Secret Picture";
  form.querySelector('[type="submit"]').textContent = mode === "setup" ? "Save picture and sign in" : "Let’s go!";
  const details = form.querySelector("[data-picture-setup]");
  details.hidden = mode === "code";
  details.open = mode === "setup";
  form.querySelector("[data-picture-private-code]").hidden = mode === "sign-in";
  form.querySelector("[data-entry-picture-choices]").hidden = mode === "code";
  form.elements.studentCode.value = "";
  form.querySelector("[data-error]").hidden = true;
  for (const choice of form.querySelectorAll("[data-picture-label]:checked")) choice.checked = false;
  for (const label of form.querySelectorAll("[data-picture-selected]")) label.textContent = "";
  form.querySelectorAll(".platform-picture-category").forEach((group, i) => { group.open = i === 0; });
}

export const demoClassCode = "apple42";
export const demoStudentCode = "123";
export const demoStudentName = "Sample Student";

export function mountStudentSignInDemo(page, { recoveryAnswers, validRecoveryAnswers, randomNameBobChoices }) {
  const entry = page.querySelector("[data-demo-student-entry]");
  const dashboard = page.querySelector("[data-demo-student-dashboard]");
  const classForm = entry.querySelector('[data-form="find-production-class"]');
  const roster = entry.querySelector('[data-form="production-student-entry"]');
  const credentials = roster.querySelector("[data-entry-credentials]");
  const signIn = roster.querySelector('[type="submit"]');
  let picture = null;
  let answers = null;
  let bobName = "";

  function report(container, message) {
    // querySelector with a comma-separated selector uses document order.
    // The recovery status is inside a collapsed details element, so sign-in
    // feedback must explicitly prefer the visible form error.
    const error = container.querySelector("[data-error]");
    const output = error || container.querySelector("[data-recovery-status], [data-student-bob-status]");
    if (!output) return;
    output.textContent = message;
    output.hidden = false;
    if (error) {
      error.focus();
      error.scrollIntoView({ block: "nearest" });
    }
  }

  function showEntry() {
    entry.hidden = false;
    dashboard.hidden = true;
    classForm.elements.classCode.focus();
  }

  function showDashboard() {
    entry.hidden = true;
    dashboard.hidden = false;
    const heading = dashboard.querySelector("#student-orientation-title");
    if (heading) { heading.tabIndex = -1; heading.focus(); }
  }

  page.addEventListener("change", (event) => {
    const input = event.target;
    if (input.matches("[data-entry-student-picker]")) {
      roster.querySelector("[data-error]").hidden = true;
      credentials.hidden = !input.value;
      signIn.disabled = !input.value;
      updateStudentEntryMode(roster);
    } else if (input.matches("[data-use-code], [data-setup-picture]")) {
      updateStudentEntryMode(roster, input);
    } else if (input.matches("[data-picture-label]")) {
      const category = input.closest(".platform-picture-category");
      category.querySelector("[data-picture-selected]").textContent = " · " + input.dataset.pictureLabel;
      if (category.nextElementSibling) category.nextElementSibling.open = true;
    } else if (input.matches('[data-form="weekly-reflection"] [name="activityChoice"]')) {
      const other = input.form.querySelector("[data-reflection-other-activity]");
      other.hidden = input.value !== "__other__";
      other.querySelector("input").required = !other.hidden;
    }
  });

  page.addEventListener("submit", (event) => {
    const form = event.target;
    if (![classForm, roster].includes(form) && form.dataset.form !== "save-student-recovery") return;
    event.preventDefault();
    const data = new FormData(form);
    if (form === classForm) {
      if (String(data.get("classCode")).trim().toLowerCase() !== demoClassCode) {
        report(form, "For this demo, use class code " + demoClassCode + ".");
        return;
      }
      form.hidden = true;
      roster.hidden = false;
      roster.elements.studentId.focus();
      return;
    }

    if (form === roster) {
      const mode = data.get("mode");
      if (!data.get("studentId") || !mode) return;
      if (mode !== "sign-in" && data.get("studentCode") !== demoStudentCode) {
        report(form, "For this demo, use private code " + demoStudentCode + ".");
        return;
      }
      const selected = [0, 1, 2].map((index) => data.get("picture-" + index));
      if (mode !== "code" && selected.some((value) => value === null)) {
        report(form, "Choose a Bob, a pet, and a place.");
        return;
      }
      if (mode === "sign-in" && (!picture || picture.some((value, index) => value !== selected[index]))) {
        report(form, picture ? "Those pictures didn’t match. Try the same three you saved before, or use Student Code." : "You haven’t saved Secret Pictures yet. Choose Set Up My Pictures, then use the practice Student Code 123 once.");
        return;
      }
      if (mode === "setup") picture = selected;
      form.querySelector("[data-error]").hidden = true;
      form.reset();
      form.querySelectorAll("[data-picture-selected]").forEach((label) => { label.textContent = ""; });
      credentials.hidden = true;
      updateStudentEntryMode(roster);
      signIn.disabled = true;
      if (mode === "code" && !picture) {
        // Authentication succeeded in this fictional preview. Keep the entry
        // frame visible while the optional, separate picture setup runs.
        roster.hidden = true;
        classForm.hidden = true;
        const panel=page.createElement("section");
        panel.className="platform-panel platform-class-entry-roster";
        panel.dataset.demoPictureEnrollment="";
        const source=roster.querySelector("[data-entry-picture-choices]");
        panel.innerHTML='<form><h2>Make Your Secret Pictures</h2><p>You’re signed in! Pick three pictures for next time.</p>'+source.innerHTML+'<p role="status"></p><div class="platform-actions"><button type="submit" class="platform-button platform-button-primary">Save My Secret Pictures</button><button type="button" data-later class="platform-button platform-button-secondary">Later</button></div></form>';
        entry.append(panel);
        panel.querySelector(".platform-picture-first-time")?.remove();
        const finish=()=>{ panel.remove(); showDashboard(); };
        panel.querySelector("[data-later]").addEventListener("click",finish);
        panel.querySelector("form").addEventListener("submit",e=>{
          e.preventDefault();
          const data=new FormData(e.target), choices=[0,1,2].map(i=>data.get("picture-"+i));
          if(choices.some(value=>value===null)){panel.querySelector('[role="status"]').textContent="Pick one of each.";return}
          picture=choices;finish();
        });
      } else showDashboard();
      return;
    }

    const selection = recoveryAnswers(data);
    if (!validRecoveryAnswers(selection)) { report(form, "Choose all three recovery answers."); return; }
    answers = selection;
    report(form, "Recovery answers saved for this demo.");
  });

  page.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    switch (button?.dataset.action) {
      case "choose-student-entry-mode": updateStudentEntryMode(roster, button); break;
      case "start-picture-enrollment": {
        const code = roster.querySelector('[data-entry-mode="code"]');
        if (code) updateStudentEntryMode(roster, code);
        break;
      }
      case "demo-first-sign-in":
        entry.querySelector("[data-demo-picture-enrollment]")?.remove();
        roster.hidden = true;
        classForm.hidden = false;
        showEntry();
        break;
      case "demo-return-dashboard": showDashboard(); break;
      case "change-student-entry-class":
        roster.hidden = true;
        classForm.hidden = false;
        showEntry();
        break;
      case "request-student-recovery": {
        const selection = recoveryAnswers(new FormData(roster));
        const container = button.closest("details");
        container.querySelector('[data-action="demo-reset-picture"]')?.remove();
        if (answers && Object.keys(answers).every((key) => answers[key] === selection[key])) {
          report(container, "In a real class, your teacher would receive a reset request. No request was sent in this demo.");
          const reset = page.createElement("button");
          reset.type = "button";
          reset.dataset.action = "demo-reset-picture";
          reset.textContent = "Practice an Approved Reset";
          container.append(reset);
        } else report(container, answers ? "The answers don’t match the demo choices. Try again." : "Save your recovery answers on the demo dashboard first.");
        break;
      }
      case "demo-reset-picture":
        picture = null;
        const setup = roster.querySelector("[data-setup-picture]");
        if (setup) { setup.checked = true; updateStudentEntryMode(roster, setup); }
        else updateStudentEntryMode(roster, roster.querySelector('[data-entry-mode="code"]'));
        roster.querySelectorAll("[data-picture-label]:checked").forEach((input) => { input.checked = false; });
        roster.querySelectorAll("[data-picture-selected]").forEach((label) => { label.textContent = ""; });
        button.closest("details").open = false;
        button.remove();
        roster.elements.studentCode.focus();
        break;
      case "generate-student-bob-name": {
        const container = button.closest("[data-student-bob-name]");
        const choices = container.querySelector("[data-student-bob-choices]");
        choices.replaceChildren(...randomNameBobChoices(demoStudentName).map((name) => {
          const choice = page.createElement("button");
          choice.type = "button";
          choice.dataset.action = "save-student-bob-name";
          choice.dataset.demoBobName = name;
          choice.textContent = name;
          return choice;
        }));
        break;
      }
      case "save-student-bob-name": {
        const container = button.closest("[data-student-bob-name]");
        const choice = button.dataset.demoBobName || "";
        if (bobName && choice !== bobName) {
          report(container, "A real Bob Name change would go to your teacher for approval. This was a practice request.");
          break;
        }
        bobName = choice;
        dashboard.querySelector("#student-orientation-title").textContent = bobName || demoStudentName;
        const option = roster.elements.studentId.options[1];
        option.textContent = bobName ? demoStudentName + " · " + bobName : demoStudentName;
        report(container, bobName ? "Demo Bob Name saved." : "Using the demo roster name.");
        break;
      }
    }
  });
}
