(() => {
  "use strict";

  // ==========================================
  // MELOMIND - GESTURE SPACE
  // Camera + Mood Mirror + Supportive Chatbot
  // Wellness Activity Confirmation
  // ==========================================

  const $ = (id) => document.getElementById(id);

  const video = $("cameraVideo");
  const canvas = $("cameraCanvas");
  const cameraPlaceholder = $("cameraPlaceholder");
  const cameraLiveLabel = $("cameraLiveLabel");
  const cameraHint = $("cameraHint");
  const detectedGestureLabel = $("detectedGesture");
  const trackingStatus = $("trackingStatus");
  const startButton = $("startCamera");
  const stopButton = $("stopCamera");

  const orbStage = $("orbStage");
  const moodLabel = $("moodLabel");
  const moodSubtitle = $("moodSubtitle");
  const moodMessage = $("moodMessage");

  const chatMessages = $("chatMessages");
  const chatForm = $("chatForm");
  const chatInput = $("chatInput");
  const robotSpeech = $("robotSpeech");

  const gestureButtons =
    document.querySelectorAll(".gesture-btn");

  const moodButtons =
    document.querySelectorAll(".mood-option");

  if (!video || !canvas || !startButton || !stopButton) {
    console.error("MeloMind camera elements not found.");
    return;
  }

  const ctx = canvas.getContext("2d");

  let stream = null;
  let hands = null;
  let cameraRunning = false;
  let processingFrame = false;
  let animationFrame = null;

  let gestureCandidate = "";
  let gestureCandidateSince = 0;
  let lastGestureActionAt = 0;
  let lastSuggestedGesture = "";
  let activeGesture = "";

  // NEW: Stores unanswered wellness suggestion
  let pendingWellnessGesture = "";
  let pendingWellnessRow = null;

  const HOLD_DURATION_MS = 1500;
  const GESTURE_COOLDOWN_MS = 2200;

  const conversationHistory = [];

  // ==========================================
  // MOOD MIRROR CONTENT
  // ==========================================

  const moodContent = {
    calm: {
      label: "Calm & centered",
      subtitle: "Your moment to breathe",
      message:
        "Let's take a gentle pause together. 🌿 Relax your shoulders and take a comfortable breath. You don't have to solve everything right now.",
      css: "mood-neutral"
    },

    happy: {
      label: "A little brighter",
      subtitle: "Let this moment shine",
      message:
        "Your happiness deserves room to grow. ✨ Allow yourself to enjoy the little things that make your day brighter.",
      css: "mood-happy"
    },

    love: {
      label: "Wrapped in kindness",
      subtitle: "Offer yourself some care",
      message:
        "You deserve patience, care and kindness. 💗 Speak to yourself as gently as you would speak to someone you love.",
      css: "mood-love"
    },

    brave: {
      label: "Quietly courageous",
      subtitle: "One small step is enough",
      message:
        "Being brave doesn't mean having no fear. 🌟 Taking one small step is already a wonderful achievement.",
      css: "mood-brave"
    },

    support: {
      label: "You are not alone",
      subtitle: "It is okay to ask for support",
      message:
        "You don't have to carry everything by yourself. 💜 Take your time and remember that asking for help is a sign of strength.",
      css: "mood-support"
    }
  };

  // ==========================================
  // GESTURE CONTENT
  // ==========================================

  const gestureContent = {
    "Open Palm": {
      mood: "calm",
      reply:
        "Hey, I'm here with you. 💜 Let's take a little pause together. How are you really feeling right now?"
    },

    "Thumbs Up": {
      mood: "happy",
      reply:
        "That's lovely! ✨ I'm glad to share this little moment with you. What made your day feel good today?"
    },

    "Peace": {
      mood: "love",
      reply:
        "Let's make a little space for kindness. 💗 You deserve a peaceful moment for yourself."
    },

    "Thumbs Down": {
      mood: "support",
      reply:
        "It's okay to have difficult moments. 💜 You don't have to go through them silently. Would you like to tell me what's been bothering you?"
    },

    "Fist": {
      mood: "brave",
      reply:
        "You are stronger than you may realize. 🌟 But remember, you don't always have to be strong. Taking care of yourself matters too."
    },

    "OK": {
      mood: "calm",
      reply:
        "Let's slow down for a moment. 🌿 Relax your shoulders and take a gentle breath."
    },

    "Shaka": {
      mood: "happy",
      reply:
        "A little positive energy for you! 🤙 Even small moments of joy matter. What's something that makes you smile?"
    }
  };

  // ==========================================
  // WELLNESS ACTIVITY SUGGESTIONS
  // ==========================================

  const wellnessSuggestions = {
    "Open Palm": {
      name: "Mindful Breathing",
      emoji: "🌬️",
      question:
        "Would you like to try a little mindful breathing together? It might help you feel more relaxed.",
      description:
        "Let's take a small pause and focus on your breathing. Give yourself a quiet moment.",
      link: "wellness.html?activity=breathing"
    },

    "Thumbs Up": {
      name: "Gratitude Moment",
      emoji: "✨",
      question:
        "Would you like to take a moment to appreciate something positive in your life?",
      description:
        "Even the smallest happy moment matters. Let's celebrate something you are grateful for.",
      link: "wellness.html?activity=gratitude"
    },

    "Peace": {
      name: "Relaxation Break",
      emoji: "🌿",
      question:
        "Would you like to enjoy a little relaxation break and give your mind some peaceful time?",
      description:
        "Give yourself permission to slow down, relax your shoulders and enjoy a peaceful break.",
      link: "wellness.html?activity=relaxation"
    },

    "Thumbs Down": {
      name: "Mood Check-In",
      emoji: "💜",
      question:
        "Would you like to try a small Mood Check-In to understand your feelings better?",
      description:
        "Let's understand how you are feeling. Remember, every emotion is valid.",
      link: "wellness.html?activity=mood"
    },

    "Fist": {
      name: "Self-Care Checklist",
      emoji: "🌸",
      question:
        "Would you like to complete one small self-care activity together?",
      description:
        "Being strong also means taking care of yourself. Let's start with one small step.",
      link: "wellness.html?activity=selfcare"
    },

    "OK": {
      name: "Mindful Breathing",
      emoji: "🧘",
      question:
        "Would you like to take a gentle breathing break with me?",
      description:
        "Take a comfortable breath and give your mind a moment to settle.",
      link: "wellness.html?activity=breathing"
    },

    "Shaka": {
      name: "Talk It Out",
      emoji: "💬",
      question:
        "Would you like to talk a little more about what's on your mind?",
      description:
        "Sometimes sharing your thoughts can feel helpful. I'm here to listen whenever you want to talk.",
      link: "chatbot.html"
    }
  };

  // ==========================================
  // CAMERA STATUS
  // ==========================================

  function setCameraStatus(message, isError = false) {
    if (trackingStatus) {
      trackingStatus.textContent = message;
      trackingStatus.style.color =
        isError ? "#b4235a" : "";
    }

    if (cameraHint) {
      cameraHint.textContent = message;
    }
  }

  function setLiveBadge(isLive) {
    if (!cameraLiveLabel) return;

    cameraLiveLabel.innerHTML = isLive
      ? '<span class="status-dot"></span> CAMERA ON'
      : '<span class="status-dot"></span> CAMERA OFF';

    cameraLiveLabel.classList.toggle(
      "live",
      isLive
    );
  }

  function setCanvasSize() {
    if (!video.videoWidth || !video.videoHeight) {
      return;
    }

    if (
      canvas.width !== video.videoWidth ||
      canvas.height !== video.videoHeight
    ) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
  }

  function clearCanvas() {
    ctx.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );
  }

  function showCameraError(message) {
    setCameraStatus(message, true);

    if (cameraPlaceholder) {
      cameraPlaceholder.style.display = "flex";

      const paragraph =
        cameraPlaceholder.querySelector("p");

      if (paragraph) {
        paragraph.textContent = message;
      }
    }

    setLiveBadge(false);

    startButton.disabled = false;
    stopButton.disabled = true;
  }

  // ==========================================
  // START CAMERA
  // ==========================================

  async function startCamera() {
    if (cameraRunning) return;

    if (
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      showCameraError(
        "Camera access is unavailable. Open MeloMind through localhost."
      );
      return;
    }

    startButton.disabled = true;

    setCameraStatus("Starting camera...");

    try {
      stream =
        await navigator.mediaDevices.getUserMedia({
          audio: false,

          video: {
            facingMode: "user",
            width: { ideal: 960 },
            height: { ideal: 720 }
          }
        });

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await video.play();

      hands = await createHandsDetector();

      cameraRunning = true;

      if (cameraPlaceholder) {
        cameraPlaceholder.style.display = "none";
      }

      setLiveBadge(true);

      setCameraStatus(
        "Camera on — show a hand gesture"
      );

      startButton.disabled = true;
      stopButton.disabled = false;

      setCanvasSize();
      processVideoFrame();

    } catch (error) {
      console.error("Camera error:", error);

      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
      }

      video.srcObject = null;

      let message =
        "Could not start the camera. Please try again.";

      if (error.name === "NotAllowedError") {
        message =
          "Camera permission blocked. Allow camera access in Chrome.";
      } else if (error.name === "NotFoundError") {
        message = "No camera was found.";
      } else if (error.name === "NotReadableError") {
        message =
          "Your camera may already be used by another application.";
      } else if (error.message) {
        message = error.message;
      }

      showCameraError(message);
    }
  }

  // ==========================================
  // MEDIAPIPE HAND DETECTION
  // ==========================================

  async function createHandsDetector() {
    if (typeof window.Hands !== "function") {
      throw new Error(
        "Hand detection could not load. Check your internet connection."
      );
    }

    const detector = new window.Hands({
      locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    detector.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.55
    });

    detector.onResults(handleHandResults);

    return detector;
  }

  async function processVideoFrame() {
    if (!cameraRunning || !hands) return;

    if (
      video.readyState >= 2 &&
      !processingFrame
    ) {
      processingFrame = true;

      try {
        setCanvasSize();

        await hands.send({
          image: video
        });

      } catch (error) {
        console.error(
          "Hand tracking error:",
          error
        );

      } finally {
        processingFrame = false;
      }
    }

    if (cameraRunning) {
      animationFrame =
        requestAnimationFrame(
          processVideoFrame
        );
    }
  }

  // ==========================================
  // HANDLE HAND RESULTS
  // ==========================================

  function handleHandResults(results) {
    if (!cameraRunning) return;

    clearCanvas();

    const landmarks =
      results.multiHandLandmarks &&
      results.multiHandLandmarks[0];

    if (!landmarks) {
      gestureCandidate = "";
      gestureCandidateSince = 0;

      if (detectedGestureLabel) {
        detectedGestureLabel.textContent =
          "No hand detected";
      }

      return;
    }

    const gesture = classifyGesture(landmarks);

    if (!gesture) {
      gestureCandidate = "";
      gestureCandidateSince = 0;

      if (detectedGestureLabel) {
        detectedGestureLabel.textContent =
          "Gesture not recognized";
      }

      return;
    }

    if (detectedGestureLabel) {
      detectedGestureLabel.textContent = gesture;
    }

    setCameraStatus(
      `Tracking hand — ${gesture}`
    );

    if (gesture !== gestureCandidate) {
      gestureCandidate = gesture;
      gestureCandidateSince = Date.now();
      return;
    }

    const heldLongEnough =
      Date.now() - gestureCandidateSince >=
      HOLD_DURATION_MS;

    const cooldownFinished =
      Date.now() - lastGestureActionAt >=
      GESTURE_COOLDOWN_MS;

    if (heldLongEnough && cooldownFinished) {
      lastGestureActionAt = Date.now();

      applyGesture(gesture, true);
    }
  }

  // ==========================================
  // CLASSIFY SEVEN HAND GESTURES
  // ==========================================

  function classifyGesture(p) {
    const indexUp = p[8].y < p[6].y;
    const middleUp = p[12].y < p[10].y;
    const ringUp = p[16].y < p[14].y;
    const pinkyUp = p[20].y < p[18].y;

    const thumbTip = p[4];
    const thumbIP = p[3];
    const thumbMCP = p[2];
    const palmCenter = p[9];

    const thumbFarFromPalm =
      Math.hypot(
        thumbTip.x - palmCenter.x,
        thumbTip.y - palmCenter.y
      ) > 0.20;

    const thumbUp =
      thumbTip.y < thumbIP.y - 0.04 &&
      thumbTip.y < thumbMCP.y - 0.06;

    const thumbDown =
      thumbTip.y > thumbIP.y + 0.04 &&
      thumbTip.y > thumbMCP.y + 0.04;

    const thumbIndexDistance =
      Math.hypot(
        p[4].x - p[8].x,
        p[4].y - p[8].y
      );

    const allFourUp =
      indexUp &&
      middleUp &&
      ringUp &&
      pinkyUp;

    const allFourDown =
      !indexUp &&
      !middleUp &&
      !ringUp &&
      !pinkyUp;

    if (
      thumbIndexDistance < 0.055 &&
      middleUp &&
      ringUp &&
      pinkyUp
    ) {
      return "OK";
    }

    if (allFourUp && thumbFarFromPalm) {
      return "Open Palm";
    }

    if (thumbUp && allFourDown) {
      return "Thumbs Up";
    }

    if (thumbDown && allFourDown) {
      return "Thumbs Down";
    }

    if (
      indexUp &&
      middleUp &&
      !ringUp &&
      !pinkyUp
    ) {
      return "Peace";
    }

    if (
      thumbFarFromPalm &&
      pinkyUp &&
      !indexUp &&
      !middleUp &&
      !ringUp
    ) {
      return "Shaka";
    }

    if (
      allFourDown &&
      !thumbFarFromPalm
    ) {
      return "Fist";
    }

    return "";
  }

  // ==========================================
  // UPDATE MOOD MIRROR
  // ==========================================

  function applyMood(moodKey) {
    const mood = moodContent[moodKey];

    if (!mood) return;

    document.body.dataset.mood = moodKey;

    if (moodLabel) {
      moodLabel.textContent = mood.label;
    }

    if (moodSubtitle) {
      moodSubtitle.textContent = mood.subtitle;
    }

    if (moodMessage) {
      moodMessage.textContent = mood.message;
    }

    if (orbStage) {
      orbStage.classList.remove(
        "mood-neutral",
        "mood-happy",
        "mood-love",
        "mood-brave",
        "mood-support"
      );

      orbStage.classList.add(mood.css);
    }

    moodButtons.forEach(button => {
      const selected =
        button.dataset.mood === moodKey;

      button.classList.toggle(
        "selected",
        selected
      );

      button.setAttribute(
        "aria-pressed",
        String(selected)
      );
    });
  }

  // ==========================================
  // APPLY DETECTED GESTURE
  // ==========================================

  function applyGesture(
    gesture,
    announce = false
  ) {
    const info = gestureContent[gesture];

    if (!info) return;

    activeGesture = gesture;

    gestureButtons.forEach(button => {
      const selected =
        button.dataset.gesture === gesture;

      button.classList.toggle(
        "selected",
        selected
      );

      button.setAttribute(
        "aria-pressed",
        String(selected)
      );
    });

    applyMood(info.mood);

    if (cameraHint) {
      cameraHint.textContent =
        `${gesture} detected — Mood Mirror updated 💜`;
    }

    if (
      announce &&
      lastSuggestedGesture !== gesture
    ) {
      lastSuggestedGesture = gesture;

      addChatMessage(info.reply, "bot");

      // Ask permission before suggesting
      // any wellness activity.

      askWellnessActivity(gesture);
    }
  }

  // ==========================================
  // ADD CHAT MESSAGE
  // ==========================================

  function addChatMessage(message, sender) {
    if (!chatMessages) return null;

    const row = document.createElement("div");

    row.className =
      sender === "user"
        ? "message-row user-row"
        : "message-row bot-row";

    const avatar =
      document.createElement("div");

    avatar.className = "message-avatar";

    avatar.textContent =
      sender === "user" ? "You" : "♡";

    const bubble =
      document.createElement("div");

    bubble.className = "message-bubble";
    bubble.textContent = message;

    row.append(avatar, bubble);

    chatMessages.appendChild(row);

    chatMessages.scrollTop =
      chatMessages.scrollHeight;

    if (sender === "bot" && robotSpeech) {
      robotSpeech.textContent = message;
    }

    return row;
  }

  // ==========================================
  // NEW FEATURE:
  // ASK BEFORE SUGGESTING WELLNESS ACTIVITY
  // ==========================================

  function askWellnessActivity(gesture) {
    const activity =
      wellnessSuggestions[gesture];

    if (!activity || !chatMessages) return;

    // Prevent multiple unanswered questions.

    if (pendingWellnessGesture) return;

    pendingWellnessGesture = gesture;

    const row =
      document.createElement("div");

    row.className = "message-row bot-row";

    pendingWellnessRow = row;

    const avatar =
      document.createElement("div");

    avatar.className = "message-avatar";
    avatar.textContent = "♡";

    const bubble =
      document.createElement("div");

    bubble.className = "message-bubble";

    const question =
      document.createElement("p");

    question.textContent =
      activity.question;

    const buttons =
      document.createElement("div");

    buttons.style.display = "flex";
    buttons.style.flexWrap = "wrap";
    buttons.style.gap = "8px";
    buttons.style.marginTop = "10px";

    const yesButton =
      document.createElement("button");

    yesButton.type = "button";

    yesButton.textContent =
      "Yes, let's try 💜";

    const laterButton =
      document.createElement("button");

    laterButton.type = "button";

    laterButton.textContent =
      "Maybe later";

    [yesButton, laterButton].forEach(button => {
      button.style.borderRadius = "20px";
      button.style.padding = "8px 14px";
      button.style.cursor = "pointer";
      button.style.fontFamily = "inherit";
      button.style.fontSize = "13px";
      button.style.transition = "0.2s ease";
    });

    yesButton.style.background = "#8e65c5";
    yesButton.style.color = "#ffffff";
    yesButton.style.border = "none";

    laterButton.style.background = "transparent";
    laterButton.style.color = "#8055b5";
    laterButton.style.border = "1px solid #cbb6e8";

    yesButton.addEventListener("click", () => {
      respondToWellnessActivity(true);
    });

    laterButton.addEventListener("click", () => {
      respondToWellnessActivity(false);
    });

    buttons.append(
      yesButton,
      laterButton
    );

    bubble.append(
      question,
      buttons
    );

    row.append(
      avatar,
      bubble
    );

    chatMessages.appendChild(row);

    chatMessages.scrollTop =
      chatMessages.scrollHeight;

    if (robotSpeech) {
      robotSpeech.textContent =
        activity.question;
    }
  }

  // ==========================================
  // HANDLE YES / MAYBE LATER
  // ==========================================

  function respondToWellnessActivity(accepted) {
    if (!pendingWellnessGesture) return;

    const gesture = pendingWellnessGesture;

    if (pendingWellnessRow) {
      const buttons =
        pendingWellnessRow.querySelectorAll("button");

      buttons.forEach(button => {
        button.disabled = true;
        button.style.opacity = "0.55";
        button.style.cursor = "default";
      });

      const selectedButton =
        buttons[accepted ? 0 : 1];

      if (selectedButton) {
        selectedButton.style.opacity = "1";
        selectedButton.style.fontWeight = "600";
      }
    }

    pendingWellnessGesture = "";
    pendingWellnessRow = null;

    if (accepted) {
      addChatMessage(
        "I'm glad you're giving yourself a little time. Let's take this one step at a time. 💜",
        "bot"
      );

      suggestWellnessActivity(gesture);

    } else {
      addChatMessage(
        "Of course. There's no pressure at all. I'm here whenever you're ready. 💜",
        "bot"
      );
    }
  }

  // ==========================================
  // SHOW WELLNESS ACTIVITY AFTER CONFIRMATION
  // ==========================================

  function suggestWellnessActivity(gesture) {
    const activity =
      wellnessSuggestions[gesture];

    if (!activity || !chatMessages) return;

    const row =
      document.createElement("div");

    row.className = "message-row bot-row";

    const avatar =
      document.createElement("div");

    avatar.className = "message-avatar";
    avatar.textContent = "♡";

    const bubble =
      document.createElement("div");

    bubble.className = "message-bubble";

    const heading =
      document.createElement("strong");

    heading.textContent =
      "✨ Wellness suggestion";

    const description =
      document.createElement("p");

    description.textContent =
      activity.description;

    const link =
      document.createElement("a");

    link.href = activity.link;
    link.className = "primary-button";

    link.textContent =
      `${activity.emoji} ${activity.name} →`;

    link.style.display = "inline-block";
    link.style.marginTop = "10px";
    link.style.textDecoration = "none";

    bubble.append(
      heading,
      description,
      link
    );

    row.append(
      avatar,
      bubble
    );

    chatMessages.appendChild(row);

    chatMessages.scrollTop =
      chatMessages.scrollHeight;
  }

  // ==========================================
  // RECOMMEND BASED ON USER MESSAGE
  // ==========================================

  function recommendFromMessage(message) {
    const text = message.toLowerCase();

    let gesture = "";

    if (
      /stress|anxious|panic|nervous|overthink|overwhelmed/.test(text)
    ) {
      gesture = "Open Palm";

    } else if (
      /sad|lonely|cry|upset|hurt|unhappy/.test(text)
    ) {
      gesture = "Thumbs Down";

    } else if (
      /tired|exhausted|burnout|pressure/.test(text)
    ) {
      gesture = "Peace";

    } else if (
      /happy|excited|grateful|proud/.test(text)
    ) {
      gesture = "Thumbs Up";

    } else if (
      /motivation|confidence|self care|take care/.test(text)
    ) {
      gesture = "Fist";

    } else if (
      /talk|share|listen/.test(text)
    ) {
      gesture = "Shaka";
    }

    if (gesture) {
      askWellnessActivity(gesture);
    }
  }

  // ==========================================
  // SEND MESSAGE TO FLASK CHATBOT
  // ==========================================

  async function sendChatMessage(message) {
    const trimmed = message.trim();

    if (!trimmed) return;

    addChatMessage(trimmed, "user");

    if (chatInput) {
      chatInput.value = "";
    }

    // Allow the user to answer the activity
    // confirmation by typing as well.

    if (pendingWellnessGesture) {
      const answer = trimmed.toLowerCase();

      if (
        /^(yes|yeah|yep|sure|okay|ok|let's try|i want to try)[.! ]*$/.test(answer)
      ) {
        respondToWellnessActivity(true);
        return;
      }

      if (
        /^(no|nope|not now|maybe later|later|skip)[.! ]*$/.test(answer)
      ) {
        respondToWellnessActivity(false);
        return;
      }
    }

    const pendingRow = addChatMessage(
      "I'm thinking... 💜",
      "bot"
    );

    const pendingBubble =
      pendingRow.querySelector(
        ".message-bubble"
      );

    try {
      const previousConversation =
        conversationHistory
          .slice(-8)
          .map(item =>
            `${item.role}: ${item.text}`
          )
          .join("\n");

      const supportivePrompt = `
You are MeloMind, a friendly mental wellness companion.

Make the user feel heard, understood and supported.

Respond naturally, warmly and in simple language.

Rules:
- Do not sound robotic.
- Do not repeat the same advice.
- Understand what the user actually says.
- Validate their feelings.
- Ask one gentle follow-up question when appropriate.
- Keep responses short and meaningful.
- Do not assume a hand gesture proves how the user feels.
- Do not diagnose mental health conditions.
- Do not replace professional support.
- If someone is in immediate danger, encourage them to contact local emergency services or a trusted person.

Current hand gesture: ${activeGesture || "None"}

Previous conversation:
${previousConversation}

User's current message:
${trimmed}
`;

      const response = await fetch("/api/chat", {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: supportivePrompt
        })
      });

      let data = {};

      try {
        data = await response.json();
      } catch (error) {
        throw new Error(
          "Invalid server response"
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          `Request failed (${response.status})`
        );
      }

      const reply =
        data.reply ||
        data.response ||
        data.message ||
        data.text ||
        data.answer;

      if (
        !reply ||
        typeof reply !== "string"
      ) {
        throw new Error(
          "No chatbot response received"
        );
      }

      pendingBubble.textContent = reply;

      if (robotSpeech) {
        robotSpeech.textContent = reply;
      }

      conversationHistory.push(
        {
          role: "User",
          text: trimmed
        },
        {
          role: "MeloMind",
          text: reply
        }
      );

      if (conversationHistory.length > 12) {
        conversationHistory.splice(
          0,
          conversationHistory.length - 12
        );
      }

      // Ask before recommending an activity
      // based on the user's actual message.

      recommendFromMessage(trimmed);

    } catch (error) {
      console.error("Chatbot error:", error);

      pendingBubble.textContent =
        "I'm having a little trouble connecting right now. 💜 Please try again.";

      if (robotSpeech) {
        robotSpeech.textContent =
          "I'm still here with you. 💜";
      }
    }

    chatMessages.scrollTop =
      chatMessages.scrollHeight;
  }

  // ==========================================
  // STOP CAMERA
  // ==========================================

  function stopCamera() {
    cameraRunning = false;
    processingFrame = false;

    gestureCandidate = "";
    gestureCandidateSince = 0;
    lastSuggestedGesture = "";

    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    if (stream) {
      stream.getTracks().forEach(
        track => track.stop()
      );

      stream = null;
    }

    video.pause();
    video.srcObject = null;

    if (hands) {
      try {
        hands.close();
      } catch (error) {
        console.debug(error);
      }

      hands = null;
    }

    clearCanvas();

    if (cameraPlaceholder) {
      cameraPlaceholder.style.display = "flex";
    }

    setLiveBadge(false);
    setCameraStatus("Camera stopped");

    if (detectedGestureLabel) {
      detectedGestureLabel.textContent =
        "Waiting...";
    }

    startButton.disabled = false;
    stopButton.disabled = true;
  }

  // ==========================================
  // BUTTON EVENTS
  // ==========================================

  startButton.addEventListener(
    "click",
    startCamera
  );

  stopButton.addEventListener(
    "click",
    stopCamera
  );

  gestureButtons.forEach(button => {
    button.setAttribute(
      "aria-pressed",
      String(
        button.classList.contains("selected")
      )
    );

    button.addEventListener("click", () => {
      const gesture =
        button.dataset.gesture;

      if (gestureContent[gesture]) {
        applyGesture(gesture, false);
      }

      if (cameraHint) {
        cameraHint.textContent =
          `Selected ${gesture}. Show it to the camera for automatic detection.`;
      }
    });
  });

  moodButtons.forEach(button => {
    button.setAttribute(
      "aria-pressed",
      String(
        button.classList.contains("selected")
      )
    );

    button.addEventListener("click", () => {
      applyMood(button.dataset.mood);
    });
  });

  if (chatForm) {
    chatForm.addEventListener(
      "submit",
      event => {
        event.preventDefault();

        sendChatMessage(
          chatInput ? chatInput.value : ""
        );
      }
    );
  }

  window.addEventListener(
    "beforeunload",
    stopCamera
  );

  // ==========================================
  // INITIAL PAGE STATE
  // ==========================================

  setLiveBadge(false);

  if (trackingStatus) {
    trackingStatus.textContent =
      "Camera not started";
  }

  if (cameraHint) {
    cameraHint.textContent =
      "Start the camera and show a hand gesture to MeloMind. 💜";
  }

  if (detectedGestureLabel) {
    detectedGestureLabel.textContent =
      "Waiting...";
  }

  startButton.disabled = false;
  stopButton.disabled = true;

  applyMood("calm");

})();