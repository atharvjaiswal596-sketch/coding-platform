const API_BASE = "http://localhost:5000/api";
let token = localStorage.getItem("token");
let editor;
let timerInterval;
let seconds = 0;
let currentProblemId = null;

/* ---------------- ROUTING ---------------- */

function showSection(sectionId) {
  ["authSection", "problemListSection", "problemDetailSection", "dashboardSection"]
    .forEach(id => document.getElementById(id).classList.add("d-none"));
  document.getElementById(sectionId).classList.remove("d-none");
}

/* ---------------- AUTH ---------------- */

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = loginEmail.value;
  const password = loginPassword.value;

  const res = await axios.post(`${API_BASE}/login`, { email, password });
  token = res.data.token;
  localStorage.setItem("token", token);

  alert("Login successful");
  loadProblems();
});

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = registerName.value;
  const email = registerEmail.value;
  const password = registerPassword.value;

  await axios.post(`${API_BASE}/register`, { name, email, password });
  alert("Registered successfully");
});


// Toggle between login & register
document.getElementById("showRegister").addEventListener("click", () => {
  document.getElementById("loginBox").classList.add("d-none");
  document.getElementById("registerBox").classList.remove("d-none");
});

document.getElementById("showLogin").addEventListener("click", () => {
  document.getElementById("registerBox").classList.add("d-none");
  document.getElementById("loginBox").classList.remove("d-none");
});

/* ---------------- PROBLEMS ---------------- */

async function loadProblems() {
  showSection("problemListSection");

  const res = await axios.get(`${API_BASE}/problems`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  const list = document.getElementById("problemList");
  list.innerHTML = "";

  res.data.forEach(problem => {
    const item = document.createElement("a");
    item.className = "list-group-item list-group-item-action";
    item.innerText = problem.title;
    item.onclick = () => openProblem(problem);
    list.appendChild(item);
  });
}

function openProblem(problem) {
  currentProblemId = problem.id;
  showSection("problemDetailSection");

  problemTitle.innerText = problem.title;
  problemDescription.innerText = problem.description;

  initEditor();
  startTimer();
}

function initEditor() {
  require.config({ paths: { 'vs': 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs' }});
  require(["vs/editor/editor.main"], function () {
    editor = monaco.editor.create(document.getElementById("editor"), {
      value: localStorage.getItem(`code_${currentProblemId}`) || "",
      language: "javascript",
      theme: "vs-dark"
    });

    editor.onDidChangeModelContent(() => {
      localStorage.setItem(`code_${currentProblemId}`, editor.getValue());
    });
  });
}

/* ---------------- TIMER ---------------- */

function startTimer() {
  seconds = 0;
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    seconds++;
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    timer.innerText = `${mins}:${secs}`;
  }, 1000);
}

/* ---------------- SUBMIT ---------------- */

submitBtn.onclick = async () => {
  const code = editor.getValue();

  const res = await axios.post(`${API_BASE}/submit`, {
    problemId: currentProblemId,
    code,
    timeSpent: seconds
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });

  displayResults(res.data);
};

function displayResults(data) {
  results.innerHTML = `
    <h5>Execution Results</h5>
    <pre>${JSON.stringify(data, null, 2)}</pre>
  `;
}

/* ---------------- ANALYZE ---------------- */

analyzeBtn.onclick = async () => {
  const res = await axios.post(`${API_BASE}/analysis`, {
    problemId: currentProblemId
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });

  results.innerHTML = `
    <h5>Analysis</h5>
    <pre>${JSON.stringify(res.data, null, 2)}</pre>
  `;
};

/* ---------------- DASHBOARD ---------------- */

document.getElementById("navDashboard").onclick = async () => {
  showSection("dashboardSection");

  const res = await axios.get(`${API_BASE}/dashboard`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  solvedCount.innerText = res.data.solved;
  recentActivity.innerHTML = "";
  res.data.recent.forEach(item => {
    const li = document.createElement("li");
    li.innerText = item;
    recentActivity.appendChild(li);
  });
};

/* ---------------- NAVIGATION ---------------- */

document.getElementById("navProblems").onclick = loadProblems;

document.getElementById("logoutBtn").onclick = () => {
  localStorage.removeItem("token");
  location.reload();
};

/* ---------------- AUTO LOGIN ---------------- */

if (token) loadProblems();

/*playground*/
const playgroundBtn = document.getElementById("playgroundBtn");

playgroundBtn.addEventListener("click", () => {
  // Save playground start time
  localStorage.setItem("playgroundStart", Date.now());

  // Open Monaco Playground
  window.open("https://microsoft.github.io/monaco-editor/playground.html", "_blank");
});

/*site timer*/
let totalSeconds = 0

const siteTimeDisplay = document.getElementById("siteTime");

function updateSiteTimer() {
  totalSeconds++;
  localStorage.setItem("siteSeconds", totalSeconds);

  let minutes = Math.floor(totalSeconds / 60);
  let seconds = totalSeconds % 60;

  siteTimeDisplay.textContent =
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0");
}

setInterval(updateSiteTimer, 1000);

/*timer user return to site*/
window.addEventListener("focus", () => {
  const start = localStorage.getItem("playgroundStart");

  if (start) {
    const spent = Math.floor((Date.now() - start) / 1000);

    let previous = localStorage.getItem("playgroundSeconds")
      ? parseInt(localStorage.getItem("playgroundSeconds"))
      : 0;

    localStorage.setItem("playgroundSeconds", previous + spent);
    localStorage.removeItem("playgroundStart");

    alert("Time spent on Monaco Playground: " + spent + " seconds");
  }
});

/*coding editor auto save*/
editor.onDidChangeModelContent(() => {
  const code = editor.getValue();
  localStorage.setItem("autosaveCode", code);
});

/*restore saved codes*/
const savedCode = localStorage.getItem("autosaveCode");
if (savedCode) {
  editor.setValue(savedCode);
}

