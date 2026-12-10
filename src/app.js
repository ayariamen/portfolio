import { labs } from "./experiments.js";
const $ = (s) => document.querySelector(s);
function choices(host, items, onPick) {
  const buttons = items.map((name) => {
    const button = document.createElement("button");
    button.textContent = name;
    host.append(button);
    return button;
  });
  function pick(name) {
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.textContent === name)),
    );
    onPick(name);
  }
  buttons.forEach((b) => (b.onclick = () => pick(b.textContent)));
  pick(items[0]);
  return pick;
}
const parts = {
  "Arduino Uno":
    "The Uno reads each input, compares the four digits and tracks attempts.",
  Keypad:
    "The 4 × 4 matrix supplies digits. Star clears the entry and hash submits it.",
  LCD: "The display reports exact and misplaced matches after a guess.",
  Buzzer: "The buzzer signals authentication events and the tamper alarm.",
  "Tilt sensor":
    "A tilt event latches the alarm until the controller restarts.",
};
const pickPart = choices(
  $("#parts"),
  Object.keys(parts),
  (key) => ($("#part-info").textContent = parts[key]),
);
let pin, entry, attempts, alarm, until, timer, granted;
const lcd = (msg) => ($("#lcd").textContent = msg);
function reset() {
  clearInterval(timer);
  pin = Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) =>
    String(n % 10),
  ).join("");
  entry = "";
  attempts = 0;
  alarm = false;
  until = 0;
  granted = false;
  lcd("Enter four digits");
}
function clock() {
  const remain = Math.ceil((until - Date.now()) / 1000);
  if (remain > 0) lcd("LOCKED · " + remain + " s");
  else {
    until = 0;
    attempts = 0;
    clearInterval(timer);
    lcd("Unlocked · Enter four digits");
  }
}
function key(k) {
  if (alarm || granted) return;
  if (until) {
    clock();
    if (until) return;
  }
  if (k === "*") {
    entry = "";
    lcd("Entry cleared");
    return;
  }
  if (/^\d$/.test(k)) {
    if (entry.length < 4) entry += k;
    lcd("PIN · " + entry.padEnd(4, "_"));
    return;
  }
  if (k !== "#") return;
  if (entry.length !== 4) {
    lcd("Enter all four digits");
    return;
  }
  if (entry === pin) {
    granted = true;
    lcd("ACCESS GRANTED · Restart to replay");
    return;
  }
  let hot = 0;
  const remaining = [],
    guesses = [];
  [...pin].forEach((n, i) => {
    if (n === entry[i]) hot++;
    else {
      remaining.push(n);
      guesses.push(entry[i]);
    }
  });
  let cold = 0;
  guesses.forEach((n) => {
    const i = remaining.indexOf(n);
    if (i !== -1) {
      cold++;
      remaining.splice(i, 1);
    }
  });
  entry = "";
  attempts++;
  if (attempts === 3) {
    until = Date.now() + 30000;
    clock();
    timer = setInterval(clock, 200);
  } else
    lcd(
      "HOT " +
        hot +
        " · COLD " +
        cold +
        " · " +
        (3 - attempts) +
        " attempts left",
    );
}
for (const k of "123A456B789C*0#D") {
  const b = document.createElement("button");
  b.textContent = k;
  b.disabled = /[A-D]/.test(k);
  b.onclick = () => key(k);
  $("#keypad").append(b);
}
$("#keypad").addEventListener("keydown", (e) => {
  const k = e.key === "Backspace" ? "*" : e.key;
  if ("0123456789*#".includes(k) && k.length === 1) {
    e.preventDefault();
    key(k);
  }
});
$("#tamper").onclick = () => {
  clearInterval(timer);
  alarm = true;
  lcd("TAMPER ALARM · Restart required");
};
$("#restart").onclick = reset;
reset();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let traceToken = 0;
const stages = [...document.querySelectorAll(".flow li")];
$("#trace").onclick = async () => {
  const token = ++traceToken;
  for (const [i, stage] of stages.entries()) {
    if (token !== traceToken) return;
    stages.forEach((s) => s.classList.toggle("current", s === stage));
    $("#trace-status").textContent =
      i + 1 + " / 4 · " + stage.querySelector("strong").textContent;
    await new Promise((resolve) =>
      setTimeout(resolve, reduced.matches ? 250 : 850),
    );
  }
};
const tutor = {
  "Students & groups": [
    "Organize students and groups",
    "Review the size of the roster before planning a group lesson.",
    "tutorflow-groups.png",
    "Student and group summary cards in the original TutorFlow dashboard",
  ],
  Sessions: [
    "Record a session",
    "Use Record Session from the dashboard to log a tutoring session.",
    "tutorflow-workspace.png",
    "TutorFlow navigation and Record Session action",
  ],
  "Progress & grades": [
    "Review learning progress",
    "Record a grade and open Progress & Grades to review a student’s progress before the next lesson.",
    "tutorflow-workspace.png",
    "TutorFlow navigation and Record Grade action",
  ],
};
choices($("#tutor-modes"), Object.keys(tutor), (name) => {
  const [title, desc, img, alt] = tutor[name];
  $("#tutor-view").innerHTML =
    "<h4>" +
    title +
    "</h4><p>" +
    desc +
    '</p><div class="tutor-crop"><img loading="lazy" src="assets/' +
    img +
    '" alt="' +
    alt +
    '"></div>';
  $("#tutor-view").dataset.mode = name;
});
choices($("#labs"), Object.keys(labs), (key) => {
  const panel = $("#lab-view");
  panel.replaceChildren();
  labs[key](panel);
});
const skills = {
  Programming: {
    "C / Arduino C++": [
      "Read a matrix keypad and implement authentication states on the Uno.",
      "arduino",
    ],
    "JavaScript / React": [
      "Build the interface that sends chat requests and displays the coach’s replies.",
      "aegis",
    ],
    Python: [
      "Implement backend application logic for the local AI coach.",
      "aegis",
    ],
  },
  Cybersecurity: {
    Authentication: [
      "Explore how feedback and rate limits affect a four-digit PIN controller.",
      "arduino",
    ],
    "Binary analysis": [
      "Study compiled program behavior through disassembly and debugging.",
      "journey",
    ],
  },
  "Local AI": {
    Ollama: [
      "Generate a coach response locally from the prompt and recent chat history.",
      "aegis",
    ],
    FastAPI: [
      "Connect the React interface to conversation storage and the local model.",
      "aegis",
    ],
  },
  Networking: {
    Linux: [
      "Practice Linux and Ubuntu fundamentals through controlled challenges and guided labs.",
      "journey",
    ],
    "Networking fundamentals": [
      "Study how systems communicate during CTF practice and guided labs.",
      "journey",
    ],
  },
  "Dev tools": {
    "Git / GitHub": [
      "Track and share the source for embedded and software projects.",
      "work",
    ],
    GDB: [
      "Inspect program execution while learning binary analysis.",
      "journey",
    ],
    objdump: [
      "Examine disassembly to connect compiled instructions with program behavior.",
      "journey",
    ],
  },
  Databases: {
    SQL: [
      "Use joins and aggregation in Business Computing coursework.",
      "journey",
    ],
    SQLite: [
      "Store conversations and retrieve recent messages for the local AI coach.",
      "aegis",
    ],
  },
};
const relatedWork = {
  arduino: "Arduino Access Control Simulator",
  aegis: "Aegis OS & Aegis Coach",
  journey: "Learning by testing",
  work: "Selected projects",
};
const points = [
    [20, 19],
    [72, 13],
    [52, 48],
    [20, 78],
    [78, 82],
    [82, 49],
  ],
  nodes = $("#nodes");
nodes.innerHTML =
  '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
  [
    [0, 2],
    [0, 3],
    [0, 1],
    [1, 2],
    [1, 5],
    [2, 3],
    [2, 4],
    [2, 5],
    [3, 4],
    [4, 5],
  ]
    .map(
      ([a, b]) =>
        '<line x1="' +
        points[a][0] +
        '" y1="' +
        points[a][1] +
        '" x2="' +
        points[b][0] +
        '" y2="' +
        points[b][1] +
        '" stroke="#41585b" vector-effect="non-scaling-stroke"/>',
    )
    .join("") +
  "</svg>";
choices(nodes, Object.keys(skills), (key) => {
  const detail = $("#skill-detail");
  detail.innerHTML =
    "<h4>" +
    key +
    '</h4><div class="chips skill-picks"></div><p class="skill-note"></p><a class="inline-link"></a>';
  choices(detail.querySelector(".chips"), Object.keys(skills[key]), (skill) => {
    const [description, destination] = skills[key][skill];
    detail.querySelector(".skill-note").textContent = description;
    const link = detail.querySelector("a");
    link.href = "#" + destination;
    link.textContent = relatedWork[destination];
  });
});
nodes.querySelectorAll("button").forEach((b, i) => {
  b.style.left = points[i][0] + "%";
  b.style.top = points[i][1] + "%";
});
const palette = $("#palette"),
  filter = $("#filter");
const sections = {
  top: "Home",
  work: "Selected projects",
  arduino: "Arduino simulator",
  aegis: "Aegis OS",
  tutor: "TutorFlow",
  lab: "Security lab",
  skills: "Skills constellation",
  journey: "Professional journey",
  certifications: "Credentials",
  about: "About",
  contact: "Contact",
};
Object.entries(sections).forEach(([id, name]) => {
  const a = document.createElement("a");
  a.href = "#" + id;
  a.textContent = name;
  a.onclick = () => {
    palette.close();
    const el = document.getElementById(id);
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  };
  $("#destinations").append(a);
});
filter.oninput = () => {
  let count = 0;
  $("#destinations")
    .querySelectorAll("a")
    .forEach((a) => {
      a.hidden = !a.textContent
        .toLowerCase()
        .includes(filter.value.trim().toLowerCase());
      if (!a.hidden) count++;
    });
  $("#no-results").hidden = count > 0;
};
$("#destinations").insertAdjacentHTML(
  "afterend",
  '<p id="no-results" hidden>No matching sections.</p>',
);
function openCommands() {
  if (palette.open) {
    palette.close();
    return;
  }
  palette.showModal();
  filter.value = "";
  filter.oninput();
  filter.focus();
}
$("#commands").onclick = openCommands;
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openCommands();
  }
});
palette.addEventListener("click", (e) => {
  if (e.target === palette) {
    const r = palette.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      palette.close();
  }
});
filter.onkeydown = (e) => {
  if (e.key === "Enter") $("#destinations a:not([hidden])")?.click();
  if (e.key === "ArrowDown") $("#destinations a:not([hidden])")?.focus();
};
for (const a of document.querySelectorAll(".mast nav a")) {
  const el = document.querySelector(a.hash);
  new IntersectionObserver(
    ([e]) => a.classList.toggle("active", e.isIntersecting),
    { rootMargin: "-10% 0px -45%" },
  ).observe(el);
}
function sceneWhenVisible(host, select) {
  const obs = new IntersectionObserver(async (entries) => {
    if (!entries[0].isIntersecting) return;
    obs.disconnect();
    if (reduced.matches) {
      if (select) host.hidden = true;
      return;
    }
    try {
      const { mount } = await import("./scenes.js");
      mount(host, select);
    } catch {
      if (select) host.hidden = true;
    }
  });
  obs.observe(host);
}
sceneWhenVisible($("#sculpture"));
sceneWhenVisible($("#hardware"), pickPart);
if (!reduced.matches) import("./motion.js");
const scope = document.querySelector(".scope");
if (!reduced.matches)
  scope.addEventListener("pointermove", (e) => {
    const r = scope.getBoundingClientRect();
    scope.style.setProperty(
      "--light-x",
      45 + (15 * (e.clientX - r.left)) / r.width + "%",
    );
    scope.style.setProperty(
      "--light-y",
      40 + (12 * (e.clientY - r.top)) / r.height + "%",
    );
  });
stages.forEach((stage, i) => {
  const title = stage.querySelector("strong"),
    b = document.createElement("button");
  b.textContent = title.textContent;
  title.replaceChildren(b);
  b.onclick = () => {
    traceToken++;
    stages.forEach((s) => s.classList.toggle("current", s === stage));
    $("#trace-status").textContent =
      i + 1 + " / 4 · " + stage.querySelector("p").textContent;
  };
});
