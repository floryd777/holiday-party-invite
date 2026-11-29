
// Find our website elements

const envelope = document.getElementById("envelope");
const untie = document.getElementById("untie");

const openEnvelope = document.getElementById("open-envelope");
const envelopePocket = document.getElementById("envelope-pocket");
const laceCard = document.getElementById("lace-card");

const titleSection = document.getElementById("title-section");
const stationery = document.getElementById("stationery");

let hasOpened = false;


// Accessibility preference

const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;


// Animation timing helper

function wait(milliseconds) {
    return new Promise(resolve => {
        setTimeout(
            resolve,
            reduceMotion ? 0 : milliseconds
        );
    });
}


// Main opening animation

async function openInvitation() {

    if (hasOpened) return;

    hasOpened = true;

    envelope.disabled = true;
    untie.disabled = true;


    // Hide the opening instruction

    untie.classList.add("disappear");


    // Reveal the open envelope and front pocket

    openEnvelope.classList.add("visible");
    envelopePocket.classList.add("visible");

    envelope.classList.add("disappear");

    await wait(850);

    envelope.hidden = true;
    untie.hidden = true;


    // Slide the invitation between the two layers

    laceCard.classList.add("emerging");

    await wait(1800);


    // Remove the duplicate front pocket

    envelopePocket.hidden = true;


    // Settle into our final arrangement

    openEnvelope.classList.add("settled");
    laceCard.classList.add("settled");

    stationery.classList.add("finished");


    // Reveal our beautiful holiday title

    await wait(300);

    titleSection.classList.add("visible");


    // Enable invitation controls

    await wait(1500);

    laceCard.removeAttribute("inert");
    laceCard.setAttribute("aria-hidden", "false");

}


// Listen for clicks

envelope.addEventListener("click", openInvitation);
untie.addEventListener("click", openInvitation);

// =============================
// GIRL DINNER & CHRISTMAS MUSIC
// =============================

let musicStarted = false;
let youtubePlayer = null;
let playerReady = false;

const vinylButton =
    document.getElementById("vinyl-button");

const vinylStatus =
    document.getElementById("vinyl-status");

const musicFooter =
    document.getElementById("music-footer");

const girlDinner =
    document.getElementById("girl-dinner");


// Position record beside the invitation

document.getElementById("stationery")
    .appendChild(vinylButton);


// Connect the YouTube player

function createChristmasPlayer() {

    if (youtubePlayer) return;

    youtubePlayer = new YT.Player("christmas-music", {

        height: "200",
        width: "240",

        videoId: "J_uxQOBHsMc",

        playerVars: {
            autoplay: 0,
            loop: 1,
            playlist: "J_uxQOBHsMc",
            playsinline: 1,
            controls: 1
        },

        events: {

            onReady: function(event) {

                playerReady = true;

             event.target.setVolume(35);

    if (musicStarted) {
    event.target.playVideo();
    }
},

            onStateChange: function(event) {

                const playing =
                    event.data === YT.PlayerState.PLAYING;

                vinylButton.classList.toggle(
                    "playing",
                    playing
                );

                vinylStatus.textContent =
                    playing ? "Ⅱ Pause" : "▶ Play";

                vinylButton.setAttribute(
                    "aria-label",
                    playing
                        ? "Pause Christmas music"
                        : "Play Christmas music"
                );

            },

            onError: function() {

                vinylButton.classList.remove("playing");
                vinylStatus.textContent = "Unavailable";

            }

        }

    });

}


// Wait for YouTube API

window.onYouTubeIframeAPIReady = function() {

    createChristmasPlayer();

};

if (window.YT && window.YT.Player) {
    createChristmasPlayer();
}


// Reveal everything after opening

function revealHolidayExtras() {

    if (musicStarted) return;

    musicStarted = true;

    musicFooter.hidden = false;

  if (playerReady) {

    youtubePlayer.playVideo();

} else if (window.YT && window.YT.Player) {

    createChristmasPlayer();

}

    const delay = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches ? 0 : 4450;

    setTimeout(() => {

        girlDinner.hidden = false;
        vinylButton.hidden = false;

    }, delay);

}


// Click record to play or pause

vinylButton.addEventListener("click", () => {

    if (!playerReady) return;

    const state = youtubePlayer.getPlayerState();

    if (state === YT.PlayerState.PLAYING) {

        youtubePlayer.pauseVideo();

    } else {

        youtubePlayer.playVideo();

    }

});


// Start when invitation opens

document.getElementById("envelope")
    .addEventListener("click", revealHolidayExtras);

document.getElementById("untie")
    .addEventListener("click", revealHolidayExtras);
