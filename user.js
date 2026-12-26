let selectedMood = "";

const moodButtons = document.querySelectorAll(".mood");

moodButtons.forEach(button => {

    button.addEventListener("click", () => {

        moodButtons.forEach(btn => {
            btn.classList.remove("selected");
        });

        button.classList.add("selected");

        selectedMood = button.dataset.mood;

    });

});


document
    .getElementById("profileForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const name = document.getElementById("name").value;
        const age = document.getElementById("age").value;
        const interest = document.getElementById("interest").value;
        const about = document.getElementById("about").value;

        const profile = {
            name: name,
            age: age,
            mood: selectedMood,
            interest: interest,
            about: about
        };

        localStorage.setItem(
            "melomindProfile",
            JSON.stringify(profile)
        );

        document.getElementById("welcomeText").textContent =
            "Welcome, " + name + " ♡";

        alert("Your Melomind profile has been saved!");

    });


/* Load previously saved profile */

window.addEventListener("load", () => {

    const savedProfile =
        localStorage.getItem("melomindProfile");

    if (!savedProfile) return;

    const profile = JSON.parse(savedProfile);

    document.getElementById("name").value =
        profile.name || "";

    document.getElementById("age").value =
        profile.age || "";

    document.getElementById("interest").value =
        profile.interest || "";

    document.getElementById("about").value =
        profile.about || "";

    if (profile.mood) {

        selectedMood = profile.mood;

        moodButtons.forEach(button => {

            if (button.dataset.mood === profile.mood) {
                button.classList.add("selected");
            }

        });

    }

    if (profile.name) {
        document.getElementById("welcomeText").textContent =
            "Welcome, " + profile.name + " ♡";
    }

});