"use strict";

const STORAGE_KEY = "melomind_mood_entries_v1";

const moods = {
  Happy: {
    emoji: "😊",
    score: 5,
    group: "happy",
    message: "Enjoy this moment. Notice what brought you joy today."
  },
  Calm: {
    emoji: "😌",
    score: 4,
    group: "happy",
    message: "Give yourself credit for finding a little peace today."
  },
  Okay: {
    emoji: "🙂",
    score: 3,
    group: "neutral",
    message: "It's okay to have an ordinary day. You don't need to feel amazing all the time."
  },
  Sad: {
    emoji: "😔",
    score: 2,
    group: "difficult",
    message: "It's okay to feel sad. Be gentle with yourself and consider talking to someone you trust."
  },
  Stressed: {
    emoji: "😣",
    score: 1,
    group: "difficult",
    message: "Take one small step at a time. A short pause or a slow breath may help."
  }
};

/* ELEMENTS */

const moodOptions = document.querySelectorAll(".mood-option");
const moodDate = document.getElementById("moodDate");
const moodNote = document.getElementById("moodNote");
const moodForm = document.getElementById("moodForm");

const feedbackMessage = document.getElementById("feedbackMessage");
const todayLabel = document.getElementById("todayLabel");
const charCount = document.getElementById("charCount");

const totalEntries = document.getElementById("totalEntries");
const mostCommon = document.getElementById("mostCommon");
const mostCommonIcon = document.getElementById("mostCommonIcon");
const reflectionText = document.getElementById("reflectionText");

const moodChart = document.getElementById("moodChart");
const moodHistory = document.getElementById("moodHistoryList");
const clearAllButton = document.getElementById("clearAll");

const dailyReminder = document.getElementById("dailyReminder");
const reminderIcon = document.getElementById("reminderIcon");
const reminderEyebrow = document.getElementById("reminderEyebrow");
const reminderTitle = document.getElementById("reminderTitle");
const reminderText = document.getElementById("reminderText");
const reminderButton = document.getElementById("reminderButton");

let selectedMood = null;
let entries = loadEntries();


/* DATE FUNCTIONS */

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(dateString) {
  return parseLocalDate(dateString).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}


/* LOAD SAVED ENTRIES */

function loadEntries() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(entry =>
      entry &&
      typeof entry.id === "string" &&
      typeof entry.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
      moods[entry.mood] &&
      typeof entry.note === "string"
    );

  } catch (error) {
    console.error("Could not load mood entries:", error);
    return [];
  }
}


/* SAVE ENTRIES */

function persistEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;

  } catch (error) {
    console.error("Could not save mood entries:", error);

    feedbackMessage.textContent =
      "Your browser could not save this entry. Check your browser storage settings.";

    feedbackMessage.className = "feedback-message error";

    return false;
  }
}


/* MOOD SELECTION */

function setSelectedMood(moodName) {
  selectedMood = moodName;

  moodOptions.forEach(button => {
    const isSelected = button.dataset.mood === moodName;

    button.classList.toggle("selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });

  if (moodName && moods[moodName]) {
    feedbackMessage.textContent = moods[moodName].message;
    feedbackMessage.className = "feedback-message";
  }
}


function resetForm() {
  selectedMood = null;

  moodNote.value = "";
  charCount.textContent = "0/500";

  moodOptions.forEach(button => {
    button.classList.remove("selected");
    button.setAttribute("aria-pressed", "false");
  });
}


/* SAVE MOOD ENTRY */

function saveMoodEntry() {

  if (!selectedMood) {
    feedbackMessage.textContent =
      "Choose a mood first, then save your check-in.";

    feedbackMessage.className = "feedback-message error";
    return;
  }

  const date = moodDate.value;
  const note = moodNote.value.trim();

  if (!date) {
    feedbackMessage.textContent = "Please choose an entry date.";
    feedbackMessage.className = "feedback-message error";
    moodDate.focus();
    return;
  }

  const chosenDate = parseLocalDate(date);
  const todayDate = parseLocalDate(localDateString());

  if (Number.isNaN(chosenDate.getTime())) {
    feedbackMessage.textContent = "Please enter a valid date.";
    feedbackMessage.className = "feedback-message error";
    return;
  }

  if (chosenDate > todayDate) {
    feedbackMessage.textContent =
      "You cannot save a mood entry for a future date.";

    feedbackMessage.className = "feedback-message error";
    moodDate.focus();
    return;
  }

  const existingIndex = entries.findIndex(
    entry => entry.date === date
  );

  const newEntry = {
    id: existingIndex >= 0
      ? entries[existingIndex].id
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,

    date,
    mood: selectedMood,
    note,
    updatedAt: new Date().toISOString()
  };

  const previousEntries = [...entries];

  if (existingIndex >= 0) {
    entries[existingIndex] = newEntry;
  } else {
    entries.push(newEntry);
  }

  entries.sort((a, b) => b.date.localeCompare(a.date));

  if (!persistEntries()) {
    entries = previousEntries;
    return;
  }

  feedbackMessage.textContent = existingIndex >= 0
    ? `Your mood entry for ${formatDate(date)} has been updated.`
    : `Your ${selectedMood.toLowerCase()} mood has been saved. Take care of yourself!`;

  feedbackMessage.className = "feedback-message success";

  resetForm();
  renderDashboard();
}


/* DASHBOARD */

function renderDashboard() {
  renderSummary();
  renderChart();
  renderHistory();
  renderDailyReminder();
}


/* DAILY REMINDER */

function renderDailyReminder() {

  const today = localDateString();

  const todayEntry = entries.find(
    entry => entry.date === today
  );

  if (todayEntry) {

    dailyReminder.classList.add("completed");

    reminderIcon.textContent = "✓";

    reminderEyebrow.textContent =
      "TODAY'S CHECK-IN COMPLETE";

    reminderTitle.textContent =
      "Thank you for checking in! 💜";

    reminderText.textContent =
      `You recorded feeling ${todayEntry.mood.toLowerCase()} today. Remember to be kind to yourself.`;

    reminderButton.textContent = "View my mood";

  } else {

    dailyReminder.classList.remove("completed");

    reminderIcon.textContent = "♡";

    reminderEyebrow.textContent =
      "A LITTLE REMINDER";

    reminderTitle.textContent =
      "Have you checked in with yourself today?";

    reminderText.textContent =
      "Take a few seconds for yourself. Your feelings matter, and MeloMind is here to listen.";

    reminderButton.innerHTML =
      'Check in now <span>→</span>';
  }
}


/* REMINDER BUTTON */

reminderButton.addEventListener("click", () => {

  const todayEntry = entries.find(
    entry => entry.date === localDateString()
  );

  if (todayEntry) {

    document.getElementById("moodHistory").scrollIntoView({
      behavior: "smooth"
    });

    return;
  }

  document.getElementById("moodOptions").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  const firstMoodButton = document.querySelector(".mood-option");

  if (firstMoodButton) {
    firstMoodButton.focus({ preventScroll: true });
  }
});


/* SUMMARY */

function renderSummary() {

  totalEntries.textContent = entries.length;

  if (entries.length === 0) {

    mostCommon.textContent = "—";
    mostCommonIcon.textContent = "✿";

    reflectionText.textContent =
      "Your feelings matter. Start by checking in with yourself today.";

    return;
  }

  const counts = {};

  entries.forEach(entry => {
    counts[entry.mood] = (counts[entry.mood] || 0) + 1;
  });

  const highestCount = Math.max(...Object.values(counts));

  const commonMoods = Object.keys(counts).filter(
    mood => counts[mood] === highestCount
  );

  mostCommon.textContent = commonMoods.length === 1
    ? `${moods[commonMoods[0]].emoji} ${commonMoods[0]}`
    : "Mixed";

  const today = localDateString();

  const todayEntry = entries.find(
    entry => entry.date === today
  );

  const latestEntry = [...entries].sort(
    (a, b) => b.date.localeCompare(a.date)
  )[0];

  if (todayEntry) {

    reflectionText.textContent =
      `Today you logged ${todayEntry.mood.toLowerCase()}. ${moods[todayEntry.mood].message}`;

  } else {

    reflectionText.textContent =
      `Your latest check-in was ${formatDate(latestEntry.date)}. Remember, every feeling deserves space.`;
  }
}


/* SEVEN-DAY CHART */

function renderChart() {

  moodChart.replaceChildren();

  const today = parseLocalDate(localDateString());

  const days = [];

  for (let offset = 6; offset >= 0; offset--) {

    const day = new Date(today);

    day.setDate(today.getDate() - offset);

    const dateKey = localDateString(day);

    const entry = entries.find(
      item => item.date === dateKey
    );

    days.push({
      date: dateKey,
      label: day.toLocaleDateString(undefined, {
        weekday: "short"
      }),
      entry
    });
  }

  days.forEach(day => {

    const column = document.createElement("div");
    column.className = "chart-day";

    const emoji = document.createElement("span");
    emoji.className = "chart-emoji";

    emoji.textContent = day.entry
      ? moods[day.entry.mood].emoji
      : "·";

    const barArea = document.createElement("div");
    barArea.className = "chart-bar-area";

    const bar = document.createElement("div");
    bar.className = "chart-bar";

    if (day.entry) {

      const mood = moods[day.entry.mood];

      bar.classList.add(mood.group);
      bar.style.height = `${mood.score * 18}px`;

      bar.title = `${day.date}: ${day.entry.mood}`;

      bar.setAttribute(
        "aria-label",
        `${day.entry.mood} on ${day.date}`
      );

    } else {

      bar.style.height = "5px";
      bar.style.opacity = "0.25";
      bar.title = "No entry";
    }

    barArea.appendChild(bar);

    const label = document.createElement("span");
    label.className = "chart-day-label";
    label.textContent = day.label;

    column.append(emoji, barArea, label);

    moodChart.appendChild(column);
  });
}


/* MOOD HISTORY */

function renderHistory() {

  moodHistory.replaceChildren();

  const sortedEntries = [...entries].sort(
    (a, b) => b.date.localeCompare(a.date)
  );

  if (sortedEntries.length === 0) {

    const empty = document.createElement("div");
    empty.className = "empty-state";

    const icon = document.createElement("span");
    icon.textContent = "🌱";

    const message = document.createElement("div");

    message.textContent =
      "Your mood journal starts here. Save your first check-in to see it appear here.";

    empty.append(icon, message);

    moodHistory.appendChild(empty);

    return;
  }

  sortedEntries.forEach(entry => {

    const mood = moods[entry.mood];

    const card = document.createElement("article");
    card.className = "history-entry";

    const emoji = document.createElement("div");
    emoji.className = "entry-emoji";
    emoji.textContent = mood.emoji;
    emoji.setAttribute("aria-hidden", "true");

    const content = document.createElement("div");
    content.className = "entry-content";

    const topline = document.createElement("div");
    topline.className = "entry-topline";

    const title = document.createElement("strong");
    title.textContent = entry.mood;

    const date = document.createElement("span");
    date.className = "entry-date";
    date.textContent = formatDate(entry.date);

    topline.append(title, date);
    content.appendChild(topline);

    const note = document.createElement("p");
    note.className = "entry-note";
    note.textContent = entry.note || "No note added.";

    content.appendChild(note);

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-entry";
    deleteButton.textContent = "Delete";

    deleteButton.setAttribute(
      "aria-label",
      `Delete ${entry.mood} entry from ${formatDate(entry.date)}`
    );

    deleteButton.addEventListener("click", () => {
      deleteEntry(entry.id);
    });

    card.append(emoji, content, deleteButton);

    moodHistory.appendChild(card);
  });
}


/* DELETE ONE ENTRY */

function deleteEntry(id) {

  const previousEntries = [...entries];

  entries = entries.filter(entry => entry.id !== id);

  if (!persistEntries()) {
    entries = previousEntries;
    return;
  }

  feedbackMessage.textContent = "Mood entry deleted.";
  feedbackMessage.className = "feedback-message success";

  renderDashboard();
}


/* CLEAR ALL ENTRIES */

function clearAllEntries() {

  if (entries.length === 0) {

    feedbackMessage.textContent =
      "There are no entries to clear.";

    return;
  }

  const confirmed = window.confirm(
    "Delete all your saved mood entries? This cannot be undone."
  );

  if (!confirmed) return;

  const previousEntries = [...entries];

  entries = [];

  if (!persistEntries()) {
    entries = previousEntries;
    return;
  }

  feedbackMessage.textContent =
    "All mood entries have been cleared.";

  feedbackMessage.className = "feedback-message success";

  renderDashboard();
}


/* EVENT LISTENERS */

moodOptions.forEach(button => {

  button.addEventListener("click", () => {
    setSelectedMood(button.dataset.mood);
  });

});

moodNote.addEventListener("input", () => {
  charCount.textContent = `${moodNote.value.length}/500`;
});

moodForm.addEventListener("submit", (event) => {

  event.preventDefault();

  saveMoodEntry();

});

clearAllButton.addEventListener("click", clearAllEntries);


/* INITIALIZE PAGE */

const today = localDateString();

moodDate.value = today;
moodDate.max = today;

todayLabel.textContent = new Date().toLocaleDateString(
  undefined,
  {
    weekday: "short",
    day: "numeric",
    month: "short"
  }
);

renderDashboard();