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
  (key) => {
    $("#part-info").textContent = parts[key];
    $("#hardware").dataset.part = key;
  },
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
  $("#hardware").dataset.state = "idle";
  lcd("Enter four digits");
}
function clock() {
  const remain = Math.ceil((until - Date.now()) / 1000);
  if (remain > 0) {
    $("#hardware").dataset.state = "locked";
    lcd("LOCKED · " + remain + " s");
  } else {
    until = 0;
    attempts = 0;
    clearInterval(timer);
    $("#hardware").dataset.state = "idle";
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
    $("#hardware").dataset.state = "granted";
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
  $("#hardware").dataset.state = "alarm";
  lcd("TAMPER ALARM · Restart required");
};
$("#restart").onclick = reset;
reset();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let traceToken = 0;
const stages = [...document.querySelectorAll(".flow li")];
function activateStage(stage) {
  stages.forEach(s=>s.classList.toggle("current",s===stage));
  const rail=stage.parentElement;
  if(rail.scrollWidth>rail.clientWidth){
    const offset=stage.getBoundingClientRect().left-rail.getBoundingClientRect().left;
    rail.scrollTo({left:rail.scrollLeft+offset,behavior:reduced.matches?"instant":"smooth"});
  }
}
$("#trace").onclick = async () => {
  const token = ++traceToken;
  for (const [i, stage] of stages.entries()) {
    if (token !== traceToken) return;
    activateStage(stage);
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
const points=[[23,19],[71,12],[84,49],[71,85],[26,84],[15,51]];
const nodes=$("#nodes");
const paths=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,2],[2,4],[1,5]];
nodes.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+paths.map(([a,b])=>{
 const [x,y]=points[a], [xx,yy]=points[b];
 return `<path data-ends="${a} ${b}" d="M${x} ${y} Q50 50 ${xx} ${yy}" fill="none" vector-effect="non-scaling-stroke"/>`;
}).join('')+'</svg>';
const pickDiscipline=choices(nodes, Object.keys(skills), (key) => {
  const i=Object.keys(skills).indexOf(key);
  const lensEl=$("#atlas-lens");
  lensEl.dataset.mode=String(i%3);
  lensEl.dataset.aimX=((points[i][0]-50)/50).toFixed(2);
  lensEl.dataset.aimY=((points[i][1]-50)/50).toFixed(2);
  nodes.querySelectorAll("path").forEach(path=>path.classList.toggle("linked",path.dataset.ends.split(" ").includes(String(i))));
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
  skills: "Systems atlas",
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
const lenses=[
  {name:"Systems",category:"Programming",hint:"Follow the software connections"},
  {name:"Security",category:"Cybersecurity",hint:"Explore authentication and binary analysis"},
  {name:"AI",category:"Local AI",hint:"Inspect the local inference path"}
];
const lensLink=document.createElement("a");lensLink.href="#skills";lensLink.className="lens-path";
$("#lens-name").replaceWith(lensLink);lensLink.id="lens-name";
choices($("#lenses"),lenses.map(l=>l.name),name=>{
  const index=lenses.findIndex(l=>l.name===name),lens=lenses[index];
  $("#sculpture").dataset.mode=index;
  lensLink.textContent=lens.category+" atlas";lensLink.title=lens.hint;
  lensLink.onclick=()=>pickDiscipline(lens.category);
});
const lightweight=matchMedia("(max-width: 700px), (prefers-reduced-motion: reduce)");
let loading=false;
async function startScenes(){
 if(loading||lightweight.matches||navigator.connection?.saveData)return;
 loading=true;
 try{const {mountObservatory}=await import("./scenes.js");mountObservatory(pickPart)}catch{document.documentElement.classList.add("static-optics")}
}
const nearScene=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))startScenes()});
["#sculpture","#hardware","#atlas-lens"].forEach(id=>nearScene.observe($(id)));
lightweight.addEventListener("change",startScenes);
if(!reduced.matches)import("./motion.js");
const scrollFill=$("#scroll-fill");
if(scrollFill){
  let scrollQueued=false;
  const syncScroll=()=>{
    scrollQueued=false;
    const max=document.documentElement.scrollHeight-innerHeight;
    scrollFill.style.width=(max>0?Math.min(100,Math.max(0,(scrollY/max)*100)):0).toFixed(2)+"%";
  };
  addEventListener("scroll",()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(syncScroll)}},{passive:true});
  syncScroll();
}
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
    activateStage(stage);
    $("#trace-status").textContent =
      i + 1 + " / 4 · " + stage.querySelector("p").textContent;
  };
});
