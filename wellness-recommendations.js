(function () {
    "use strict";

    const activities = {
        breathing: {
            title: "Mindful Breathing 🌿",
            description: "Take a gentle breathing break and slow things down.",
            url: "wellness.html?activity=breathing"
        },

        relaxation: {
            title: "Relaxation Break 🦋",
            description: "Give your mind a peaceful moment to rest.",
            url: "wellness.html?activity=relaxation"
        },

        selfcare: {
            title: "Self-Care Checklist 🌸",
            description: "Try a few small acts of kindness towards yourself.",
            url: "wellness.html?activity=selfcare"
        },

        mood: {
            title: "Mood Check-In 💜",
            description: "Pause and check in with how you're feeling.",
            url: "wellness.html?activity=mood"
        },

        gratitude: {
            title: "Gratitude Moment ✨",
            description: "Think about one little thing that made your day better.",
            url: "wellness.html?activity=gratitude"
        }
    };

    function getWellnessRecommendations(message) {
        const text = (message || "").toLowerCase();

        if (
            /\b(happy|excited|joyful|great|wonderful|amazing|good day|smiling|proud)\b/.test(text)
        ) {
            return [
                activities.gratitude,
                activities.mood
            ];
        }

        if (
            /\b(sad|lonely|alone|crying|heartbroken|upset|hurt|down)\b/.test(text)
        ) {
            return [
                activities.breathing,
                activities.relaxation,
                activities.mood
            ];
        }

        if (
            /\b(stress|stressed|anxious|anxiety|overthinking|worried|pressure|panic)\b/.test(text)
        ) {
            return [
                activities.breathing,
                activities.relaxation,
                activities.selfcare
            ];
        }

        if (
            /\b(angry|anger|frustrated|irritated|annoyed|mad)\b/.test(text)
        ) {
            return [
                activities.breathing,
                activities.relaxation,
                activities.selfcare
            ];
        }

        if (
            /\b(tired|exhausted|lazy|unmotivated|drained|burnt out|burnout)\b/.test(text)
        ) {
            return [
                activities.selfcare,
                activities.relaxation,
                activities.mood
            ];
        }

        if (
            /\b(calm|peaceful|okay|fine|better|relaxed)\b/.test(text)
        ) {
            return [
                activities.mood,
                activities.gratitude
            ];
        }

        // Gentle default suggestions when the feeling is unclear.
        return [
            activities.breathing,
            activities.mood,
            activities.gratitude
        ];
    }

    window.getWellnessRecommendations = getWellnessRecommendations;
})();