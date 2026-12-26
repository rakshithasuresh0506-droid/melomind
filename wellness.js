
"use strict";

// ======================================================
// MELOMIND WELLNESS - COMPLETE JAVASCRIPT
// ======================================================

// Safely access localStorage
function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.warn("Could not save data:", error);
    }
}

function loadData(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.warn("Could not load data:", error);
        return fallback;
    }
}

// ======================================================
// PANEL MANAGEMENT
// ======================================================

function openPanel(panelId) {
    closePanels();

    const panel = document.getElementById(panelId);

    if (panel) {
        panel.hidden = false;
        panel.classList.add("show");

        panel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function closePanels() {
    document.querySelectorAll(".exercise-panel").forEach(panel => {
        panel.classList.remove("show");
        panel.hidden = true;
    });

    stopBreathing();
    stopRelaxationTimer();
}

// ======================================================
// MINDFUL BREATHING
// ======================================================

let breathingInterval = null;
let breathingTimeout = null;
let breathingRun = 0;

function startBreathing() {
    stopBreathing();

    const circle = document.getElementById("breathingCircle");
    const instruction = document.getElementById("breathingInstruction");
    const button = document.getElementById("breathingButton");

    if (!circle || !instruction) {
        console.warn("Breathing elements were not found in wellness.html.");
        return;
    }

    const currentRun = breathingRun;

    if (button) {
        button.textContent = "Stop Breathing";
        button.onclick = stopBreathing;
    }

    const steps = [
        {
            text: "Breathe in slowly...",
            className: "inhale",
            duration: 4000
        },
        {
            text: "Hold gently...",
            className: "hold",
            duration: 4000
        },
        {
            text: "Breathe out slowly...",
            className: "exhale",
            duration: 6000
        }
    ];

    let stepIndex = 0;

    function runStep() {
        if (currentRun !== breathingRun) return;

        const step = steps[stepIndex];

        instruction.textContent = step.text;

        circle.classList.remove("inhale", "hold", "exhale");
        circle.classList.add(step.className);

        breathingTimeout = setTimeout(() => {
            if (currentRun !== breathingRun) return;

            stepIndex = (stepIndex + 1) % steps.length;
            runStep();
        }, step.duration);
    }

    runStep();
}

function stopBreathing() {
    breathingRun++;

    if (breathingInterval) {
        clearInterval(breathingInterval);
        breathingInterval = null;
    }

    if (breathingTimeout) {
        clearTimeout(breathingTimeout);
        breathingTimeout = null;
    }

    const circle = document.getElementById("breathingCircle");
    const instruction = document.getElementById("breathingInstruction");
    const button = document.getElementById("breathingButton");

    if (circle) {
        circle.classList.remove("inhale", "hold", "exhale");
    }

    if (instruction) {
        instruction.textContent = "Take a moment to breathe.";
    }

    if (button) {
        button.textContent = "Start Breathing";
        button.onclick = startBreathing;
    }
}

// ======================================================
// MOOD CHECK-IN
// ======================================================

function selectMood(mood) {
    saveData("melomind_wellness_mood", {
        mood: mood,
        date: new Date().toISOString()
    });

    const message = document.getElementById("moodMessage");

    const messages = {
        happy: "That's wonderful! Take a moment to enjoy this feeling. 💛",
        calm: "Enjoy this peaceful moment. Remember to be kind to yourself. 🌿",
        okay: "It's okay to feel just okay. Take today one step at a time. 💜",
        sad: "It's okay to feel sad. Be gentle with yourself and consider talking to someone you trust. 💙",
        stressed: "Pause, relax your shoulders, and take a few slow breaths. You don't have to do everything at once. 🌸",
        anxious: "Focus on the present moment. Breathe slowly and notice five things around you. 💗",
        angry: "Give yourself some space. Take a few breaths before deciding what to do next. 🌷",
        tired: "Rest is productive too. Give yourself permission to take a break. ☁️"
    };

    if (message) {
        message.textContent =
            messages[mood] ||
            "Thank you for checking in with yourself. Remember to be kind to yourself.";
        message.hidden = false;
    }

    document.querySelectorAll("[data-mood]").forEach(button => {
        const selected = button.dataset.mood === mood;

        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function initializeMood() {
    const savedMood = loadData("melomind_wellness_mood");

    if (!savedMood || !savedMood.mood) return;

    document.querySelectorAll("[data-mood]").forEach(button => {
        const selected = button.dataset.mood === savedMood.mood;

        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

// ======================================================
// SELF-CARE CHECKLIST
// ======================================================

function updateChecklist() {
    const checkboxes = document.querySelectorAll(
        'input[type="checkbox"][data-selfcare]'
    );

    const checkedCount = Array.from(checkboxes)
        .filter(checkbox => checkbox.checked)
        .length;

    const progress = document.getElementById("selfCareProgress");
    const progressText = document.getElementById("selfCareProgressText");

    if (progress) {
        const percentage = checkboxes.length
            ? Math.round((checkedCount / checkboxes.length) * 100)
            : 0;

        progress.value = percentage;
        progress.max = 100;
    }

    if (progressText) {
        progressText.textContent = checkboxes.length
            ? `${checkedCount} of ${checkboxes.length} completed`
            : `${checkedCount} completed`;
    }

    saveData(
        "melomind_wellness_checklist",
        Array.from(checkboxes).map((checkbox, index) => ({
            id: checkbox.id || checkbox.dataset.selfcare || String(index),
            checked: checkbox.checked
        }))
    );
}

function initializeChecklist() {
    const savedItems = loadData("melomind_wellness_checklist", []);

    const checkboxes = document.querySelectorAll(
        'input[type="checkbox"][data-selfcare]'
    );

    checkboxes.forEach((checkbox, index) => {
        const id = checkbox.id || checkbox.dataset.selfcare || String(index);

        const savedItem = savedItems.find(item => item.id === id);

        if (savedItem) {
            checkbox.checked = savedItem.checked;
        }

        checkbox.addEventListener("change", updateChecklist);
    });

    updateChecklist();
}

// ======================================================
// GRATITUDE JOURNAL
// ======================================================

function saveGratitude() {
    const input = document.getElementById("gratitudeInput");
    const message = document.getElementById("gratitudeMessage");

    if (!input) return;

    const note = input.value.trim();

    if (!note) {
        if (message) {
            message.textContent = "Write one thing you are grateful for first. 💜";
            message.hidden = false;
        }
        input.focus();
        return;
    }

    const notes = loadData("melomind_gratitude_notes", []);

    notes.unshift({
        text: note,
        date: new Date().toISOString()
    });

    saveData("melomind_gratitude_notes", notes.slice(0, 100));

    input.value = "";

    if (message) {
        message.textContent = "Your gratitude note has been saved. ✨";
        message.hidden = false;
    }

    renderGratitudeNotes();
}

function renderGratitudeNotes() {
    const list = document.getElementById("gratitudeList");

    if (!list) return;

    const notes = loadData("melomind_gratitude_notes", []);

    list.replaceChildren();

    if (!notes.length) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent =
            "Your gratitude notes will appear here.";
        list.appendChild(emptyMessage);
        return;
    }

    notes.forEach(note => {
        const item = document.createElement("div");
        item.className = "gratitude-note";

        const text = document.createElement("p");
        text.textContent = note.text;

        const date = document.createElement("small");

        const parsedDate = new Date(note.date);

        date.textContent = Number.isNaN(parsedDate.getTime())
            ? ""
            : parsedDate.toLocaleDateString();

        item.append(text, date);
        list.appendChild(item);
    });
}

// ======================================================
// RELAXATION TIMER
// ======================================================

let relaxationInterval = null;
let relaxationRemaining = 60;

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
        remainingSeconds
    ).padStart(2, "0")}`;
}

function updateRelaxationDisplay() {
    const display = document.getElementById("relaxationTimer");

    if (display) {
        display.textContent = formatTime(relaxationRemaining);
    }
}

function startRelaxationTimer() {
    stopRelaxationTimer();

    const durationInput = document.getElementById("relaxationDuration");
    const duration = durationInput
        ? Number(durationInput.value)
        : 60;

    relaxationRemaining =
        Number.isFinite(duration) && duration > 0
            ? Math.min(Math.floor(duration), 3600)
            : 60;

    updateRelaxationDisplay();

    const button = document.getElementById("relaxationButton");

    if (button) {
        button.textContent = "Pause / Stop";
        button.onclick = stopRelaxationTimer;
    }

    relaxationInterval = setInterval(() => {
        relaxationRemaining--;

        updateRelaxationDisplay();

        if (relaxationRemaining <= 0) {
            stopRelaxationTimer();

            const display = document.getElementById("relaxationTimer");
            if (display) display.textContent = "Time for a little rest! 💜";

            const message = document.getElementById("relaxationMessage");
            if (message) {
                message.textContent = "Your relaxation break is complete.";
                message.hidden = false;
            }
        }
    }, 1000);
}

function stopRelaxationTimer() {
    if (relaxationInterval) {
        clearInterval(relaxationInterval);
        relaxationInterval = null;
    }

    const button = document.getElementById("relaxationButton");

    if (button) {
        button.textContent = "Start Relaxation";
        button.onclick = startRelaxationTimer;
    }
}

// ======================================================
// POSITIVE QUOTES
// ======================================================

const wellnessQuotes = [
    {
        text: "You are allowed to take things one step at a time.",
        author: "A gentle reminder"
    },
    {
        text: "Small steps every day can lead to meaningful change.",
        author: "A gentle reminder"
    },
    {
        text: "Rest is not a reward. It is part of caring for yourself.",
        author: "A gentle reminder"
    },
    {
        text: "You do not have to be perfect to make progress.",
        author: "A gentle reminder"
    },
    {
        text: "Be as kind to yourself as you are to the people you love.",
        author: "A gentle reminder"
    },
    {
        text: "A difficult day does not mean you have a difficult life.",
        author: "A gentle reminder"
    },
    {
        text: "You can begin again, one breath at a time.",
        author: "A gentle reminder"
    },
    {
        text: "Your feelings matter, and you deserve time to care for yourself.",
        author: "A gentle reminder"
    }
];

let currentQuoteIndex = -1;

function showNewQuote() {
    let nextIndex;

    if (wellnessQuotes.length === 1) {
        nextIndex = 0;
    } else {
        do {
            nextIndex = Math.floor(Math.random() * wellnessQuotes.length);
        } while (nextIndex === currentQuoteIndex);
    }

    currentQuoteIndex = nextIndex;

    const quote = wellnessQuotes[currentQuoteIndex];

    const quoteText = document.getElementById("quoteText");
    const quoteAuthor = document.getElementById("quoteAuthor");

    if (quoteText) {
        quoteText.textContent = `“${quote.text}”`;
    }

    if (quoteAuthor) {
        quoteAuthor.textContent = `— ${quote.author}`;
    }
}

// ======================================================
// INITIALIZE THE WELLNESS PAGE
// ======================================================

document.addEventListener("DOMContentLoaded", () => {
    // Keep exercise panels hidden until the user opens one.
    document.querySelectorAll(".exercise-panel").forEach(panel => {
        panel.hidden = true;
        panel.classList.remove("show");
    });

    // Restore saved data.
    initializeMood();
    initializeChecklist();
    renderGratitudeNotes();

    // Set initial timer display.
    updateRelaxationDisplay();

    // Display an initial positive quote.
    showNewQuote();

    // Connect mood buttons.
    document.querySelectorAll("[data-mood]").forEach(button => {
        button.addEventListener("click", () => {
            selectMood(button.dataset.mood);
        });
    });

    // Connect checklist items.
    document.querySelectorAll(
        'input[type="checkbox"][data-selfcare]'
    ).forEach(checkbox => {
        // Avoid registering the same handler twice.
        checkbox.removeEventListener("change", updateChecklist);
        checkbox.addEventListener("change", updateChecklist);
    });
});
