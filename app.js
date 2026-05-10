const STORAGE_KEYS = {
  users: "twotter_sunstone_users",
  twotts: "twotter_sunstone_twotts",
  session: "twotter_sunstone_session"
};

const starterTwotts = [
  {
    id: crypto.randomUUID(),
    username: "sunstone_staff",
    name: "Sunstone Staff",
    role: "Staff",
    text: "Welcome to Twotter, the official Sunstone RolePlay social hub. Create an account and start sharing RP updates!",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    likes: [],
    replies: []
  },
  {
    id: crypto.randomUUID(),
    username: "dispatch",
    name: "Dispatch",
    role: "Law Enforcement",
    text: "Reminder: keep scenes realistic, respectful, and fun for everyone in the community.",
    createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
    likes: [],
    replies: []
  }
];

let state = {
  currentView: "home",
  currentUser: null,
  users: [],
  twotts: []
};

const $ = (id) => document.getElementById(id);

function loadState() {
  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || "[]");
  let twotts = JSON.parse(localStorage.getItem(STORAGE_KEYS.twotts) || "null");
  const session = JSON.parse(localStorage.getItem(STORAGE_KEYS.session) || "null");

  if (!twotts) {
    twotts = starterTwotts;
    localStorage.setItem(STORAGE_KEYS.twotts, JSON.stringify(twotts));
  }

  state.users = users;
  state.twotts = twotts;
  state.currentUser = session ? users.find(u => u.username === session.username) || null : null;
}

function saveUsers() {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(state.users));
}

function saveTwotts() {
  localStorage.setItem(STORAGE_KEYS.twotts, JSON.stringify(state.twotts));
}

function setSession(user) {
  state.currentUser = user;
  if (user) {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ username: user.username }));
  } else {
    localStorage.removeItem(STORAGE_KEYS.session);
  }
  renderAll();
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2800);
}

function sanitizeUsername(username) {
  return username.toLowerCase().trim().replace(/[^a-z0-9_]/g, "");
}

function formatTime(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function avatarLetters(name) {
  return name.split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase();
}

function renderSidebar() {
  const box = $("sidebarUser");
  const logoutBtn = $("logoutBtn");

  if (!state.currentUser) {
    box.innerHTML = `<p class="muted">Not signed in</p><p class="small muted">Sign in to create Twotts, like posts, and view your profile.</p>`;
    logoutBtn.hidden = true;
    return;
  }

  box.innerHTML = `
    <div class="profile-head">
      <div class="avatar">${avatarLetters(state.currentUser.name)}</div>
      <div>
        <strong>${state.currentUser.name}</strong>
        <p class="muted small">@${state.currentUser.username}</p>
      </div>
    </div>
    <span class="badge">${state.currentUser.role}</span>
  `;
  logoutBtn.hidden = false;
}

function setView(view) {
  state.currentView = view;
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });
  renderContent();
}

function renderContent() {
  const content = $("content");
  const pageTitle = $("pageTitle");
  const pageSubtitle = $("pageSubtitle");

  if (state.currentView === "home") {
    pageTitle.textContent = "Home";
    pageSubtitle.textContent = "Latest Twotts from Sunstone RolePlay members.";
    renderFeed();
  }

  if (state.currentView === "profile") {
    pageTitle.textContent = "My Profile";
    pageSubtitle.textContent = "View your posts and account information.";
    renderProfile();
  }

  if (state.currentView === "members") {
    pageTitle.textContent = "Members";
    pageSubtitle.textContent = "Registered Sunstone RolePlay Twotter users.";
    renderMembers();
  }

  if (state.currentView === "rules") {
    pageTitle.textContent = "Twotter Rules";
    pageSubtitle.textContent = "Community social posting guidelines.";
    content.innerHTML = `
      <div class="rules-list">
        <div class="rule-item"><strong>1.</strong> Keep all Twotts respectful and community-friendly.</div>
        <div class="rule-item"><strong>2.</strong> No harassment, threats, hate speech, or drama baiting.</div>
        <div class="rule-item"><strong>3.</strong> Keep posts related to Sunstone RolePlay, RP scenes, announcements, or community activity.</div>
        <div class="rule-item"><strong>4.</strong> Do not post private information, IP grabbers, unsafe links, or harmful content.</div>
        <div class="rule-item"><strong>5.</strong> Staff may remove posts that break community standards.</div>
      </div>
    `;
  }
}

function renderFeed(filter = "") {
  const content = $("content");
  const query = filter.toLowerCase().trim();
  const twotts = [...state.twotts]
    .filter(t => !query || t.text.toLowerCase().includes(query) || t.name.toLowerCase().includes(query) || t.username.toLowerCase().includes(query))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (!twotts.length) {
    content.innerHTML = `<div class="empty card">No Twotts found.</div>`;
    return;
  }

  content.innerHTML = `<div class="feed">${twotts.map(renderTwott).join("")}</div>`;
  bindTwottActions();
}

function renderTwott(t) {
  const liked = state.currentUser && t.likes.includes(state.currentUser.username);
  const canDelete = state.currentUser && (state.currentUser.username === t.username || state.currentUser.role === "Staff");
  return `
    <article class="twott card">
      <div class="twott-top">
        <div class="avatar">${avatarLetters(t.name)}</div>
        <div class="twott-meta">
          <h4>${t.name} <span class="badge">${t.role}</span></h4>
          <span class="handle">@${t.username} · ${formatTime(t.createdAt)}</span>
        </div>
      </div>
      <p class="twott-text">${escapeHTML(t.text)}</p>
      <div class="twott-actions">
        <button class="action-btn like-btn" data-id="${t.id}">${liked ? "♥" : "♡"} ${t.likes.length}</button>
        <button class="action-btn copy-btn" data-id="${t.id}">Copy</button>
        ${canDelete ? `<button class="action-btn delete-btn" data-id="${t.id}">Delete</button>` : ""}
      </div>
    </article>
  `;
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[m]));
}

function bindTwottActions() {
  document.querySelectorAll(".like-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!state.currentUser) return showToast("Sign in to like Twotts.");
      const twott = state.twotts.find(t => t.id === btn.dataset.id);
      if (!twott) return;
      const index = twott.likes.indexOf(state.currentUser.username);
      if (index >= 0) twott.likes.splice(index, 1);
      else twott.likes.push(state.currentUser.username);
      saveTwotts();
      renderContent();
    });
  });

  document.querySelectorAll(".copy-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const twott = state.twotts.find(t => t.id === btn.dataset.id);
      if (!twott) return;
      await navigator.clipboard.writeText(`${twott.name} (@${twott.username}): ${twott.text}`);
      showToast("Twott copied.");
    });
  });

  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.twotts = state.twotts.filter(t => t.id !== btn.dataset.id);
      saveTwotts();
      renderContent();
      showToast("Twott deleted.");
    });
  });
}

function renderProfile() {
  const content = $("content");

  if (!state.currentUser) {
    content.innerHTML = `<div class="empty card">Sign in to view your profile.</div>`;
    return;
  }

  const myTwotts = state.twotts.filter(t => t.username === state.currentUser.username);
  content.innerHTML = `
    <section class="profile-banner">
      <h2>${state.currentUser.name}</h2>
      <p class="muted">@${state.currentUser.username}</p>
      <span class="badge">${state.currentUser.role}</span>
      <p>${myTwotts.length} Twott${myTwotts.length === 1 ? "" : "s"} posted</p>
    </section>
    ${myTwotts.length ? `<div class="feed">${myTwotts.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).map(renderTwott).join("")}</div>` : `<div class="empty card">You have not posted any Twotts yet.</div>`}
  `;
  bindTwottActions();
}

function renderMembers() {
  const content = $("content");
  if (!state.users.length) {
    content.innerHTML = `<div class="empty card">No member accounts have been created yet.</div>`;
    return;
  }

  content.innerHTML = `
    <div class="member-grid">
      ${state.users.map(user => `
        <div class="member-card card">
          <div class="profile-head">
            <div class="avatar">${avatarLetters(user.name)}</div>
            <div>
              <h3>${user.name}</h3>
              <p class="muted small">@${user.username}</p>
            </div>
          </div>
          <span class="badge">${user.role}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderAll() {
  renderSidebar();
  renderContent();
}

function setupEvents() {
  $("authToggle").addEventListener("click", () => $("authPanel").classList.toggle("hidden"));

  $("openComposer").addEventListener("click", () => {
    if (!state.currentUser) {
      $("authPanel").classList.remove("hidden");
      showToast("Sign in or create an account first.");
      return;
    }
    $("composer").classList.remove("hidden");
    $("twottText").focus();
  });

  $("closeComposer").addEventListener("click", () => $("composer").classList.add("hidden"));

  $("twottText").addEventListener("input", () => {
    $("charCount").textContent = `${$("twottText").value.length} / 280`;
  });

  $("postTwott").addEventListener("click", () => {
    if (!state.currentUser) return showToast("Sign in to post.");
    const text = $("twottText").value.trim();
    if (!text) return showToast("Your Twott cannot be empty.");

    state.twotts.push({
      id: crypto.randomUUID(),
      username: state.currentUser.username,
      name: state.currentUser.name,
      role: state.currentUser.role,
      text,
      createdAt: new Date().toISOString(),
      likes: [],
      replies: []
    });

    $("twottText").value = "";
    $("charCount").textContent = "0 / 280";
    $("composer").classList.add("hidden");
    saveTwotts();
    setView("home");
    showToast("Twott posted.");
  });

  $("registerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("regName").value.trim();
    const username = sanitizeUsername($("regUsername").value);
    const password = $("regPassword").value;
    const role = $("regRole").value;

    if (!username || username.length < 3) return showToast("Username must be at least 3 characters.");
    if (state.users.some(u => u.username === username)) return showToast("That username is already taken.");

    const user = { name, username, password, role, createdAt: new Date().toISOString() };
    state.users.push(user);
    saveUsers();
    setSession(user);
    $("registerForm").reset();
    $("authPanel").classList.add("hidden");
    showToast("Account created. You are signed in.");
  });

  $("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const username = sanitizeUsername($("loginUsername").value);
    const password = $("loginPassword").value;
    const user = state.users.find(u => u.username === username && u.password === password);

    if (!user) return showToast("Incorrect username or password.");
    setSession(user);
    $("loginForm").reset();
    $("authPanel").classList.add("hidden");
    showToast("Signed in.");
  });

  $("logoutBtn").addEventListener("click", () => {
    setSession(null);
    showToast("Signed out.");
  });

  $("searchInput").addEventListener("input", (e) => {
    state.currentView = "home";
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.view === "home"));
    $("pageTitle").textContent = "Home";
    $("pageSubtitle").textContent = "Search results from Twotter.";
    renderFeed(e.target.value);
  });

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      $("searchInput").value = "";
      setView(btn.dataset.view);
    });
  });
}

loadState();
setupEvents();
renderAll();
