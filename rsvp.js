// =============================
// FIREBASE CONNECTION
// =============================

import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    collection,
    query,
    where,
    onSnapshot,
    runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAc_ufkH9vHzlGA3ZjL72EkKjxZfo7TIqg",
    authDomain: "holiday-party-1f2f6.firebaseapp.com",
    projectId: "holiday-party-1f2f6",
    storageBucket: "holiday-party-1f2f6.firebasestorage.app",
    messagingSenderId: "551013895953",
    appId: "1:551013895953:web:0ea9296037e69fc8fd46b0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


// =============================
// WEBSITE ELEMENTS
// =============================

const overlay = document.getElementById("rsvp-overlay");
const closeButton = document.getElementById("rsvp-close");
const openButton = document.querySelector(".rsvp-button");

const passwordScreen = document.getElementById("password-screen");
const formScreen = document.getElementById("rsvp-form-screen");
const confirmationScreen = document.getElementById("confirmation-screen");

const passwordForm = document.getElementById("password-form");
const guestForm = document.getElementById("guest-form");

const passwordInput = document.getElementById("party-password");
const passwordMessage = document.getElementById("password-message");
const formMessage = document.getElementById("form-message");

const guestName = document.getElementById("guest-name");
const guestDish = document.getElementById("guest-dish");

const contributionSection = document.getElementById("contribution-section");
const dishSection = document.getElementById("dish-section");

const clearContribution = document.getElementById("clear-contribution");
const editButton = document.getElementById("edit-rsvp");
const submitButton = document.getElementById("submit-rsvp");

const attendanceOptions = document.querySelectorAll(
    'input[name="attendance"]'
);

const contributionOptions = document.querySelectorAll(
    'input[name="contribution"]'
);


// =============================
// RSVP SETTINGS
// =============================

const LIMITS = {
    desserts: 6,
    drinks: 4
};

let currentUser = null;
let savedRsvp = null;

let counts = {
    desserts: 0,
    drinks: 0
};

let stopCounts = null;
let stopGuestbook = null;
let previousFocus = null;

const authReady = new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
        auth,
        user => {
            unsubscribe();
            resolve(user);
        },
        reject
    );
});


// =============================
// SCREEN CONTROLS
// =============================

function showScreen(screen) {

    passwordScreen.hidden = screen !== "password";
    formScreen.hidden = screen !== "form";
    confirmationScreen.hidden = screen !== "confirmation";

}

function stopListeners() {

    if (stopCounts) {
        stopCounts();
        stopCounts = null;
    }

    if (stopGuestbook) {
        stopGuestbook();
        stopGuestbook = null;
    }

}

function closeRsvp() {

    overlay.hidden = true;
    document.body.style.overflow = "";

    stopListeners();

    if (previousFocus) {
        previousFocus.focus();
    }

}

openButton.addEventListener("click", async () => {

    previousFocus = document.activeElement;

    overlay.hidden = false;
    document.body.style.overflow = "hidden";

    showScreen("password");

    passwordMessage.textContent = "Loading...";
    passwordInput.disabled = true;

    try {

        await authReady;

        if (!auth.currentUser) {
            await signInAnonymously(auth);
        }

        currentUser = auth.currentUser;

        const member = await getDoc(
            doc(db, "members", currentUser.uid)
        );

        if (member.exists()) {

            await loadRsvp();

        } else {

            passwordMessage.textContent = "";
            passwordInput.disabled = false;
            passwordInput.focus();

        }

    } catch (error) {

        console.error(error);

        passwordMessage.textContent =
            "Unable to connect. Please try again.";

    }

});

closeButton.addEventListener("click", closeRsvp);

overlay.addEventListener("click", event => {

    if (event.target === overlay) {
        closeRsvp();
    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape" && !overlay.hidden) {
        closeRsvp();
    }

});


// =============================
// PARTY PASSWORD
// =============================

passwordForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!currentUser) return;

    const password = passwordInput.value;

    const button = passwordForm.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    passwordMessage.textContent = "Checking...";

    const memberRef = doc(
        db,
        "members",
        currentUser.uid
    );

    try {

        const existingMember = await getDoc(memberRef);

        if (!existingMember.exists()) {

            await setDoc(memberRef, {
                verified: true,
                password: password
            });

        }

        // Remove the submitted password
        // from the membership document.

        await setDoc(memberRef, {
            verified: true
        });

        passwordInput.value = "";
        passwordMessage.textContent = "";

        await loadRsvp();

    } catch (error) {

        console.error(error);

        passwordMessage.textContent =
            error.code === "permission-denied"
                ? "That's not quite right. Try again!"
                : "Unable to connect. Please try again.";

    } finally {

        button.disabled = false;

    }

});


// =============================
// LOAD EXISTING RSVP
// =============================

async function loadRsvp() {

    const rsvpRef = doc(
        db,
        "rsvps",
        currentUser.uid
    );

    const snapshot = await getDoc(rsvpRef);

    savedRsvp = snapshot.exists()
        ? snapshot.data()
        : null;

    if (overlay.hidden) return;

    listenToCounts();

    if (savedRsvp) {

        showConfirmation();

    } else {

        guestForm.reset();
        updateForm();
        showScreen("form");

    }

}


// =============================
// FORM BEHAVIOR
// =============================

function selectedAttendance() {

    return document.querySelector(
        'input[name="attendance"]:checked'
    )?.value;

}

function selectedContribution() {

    return document.querySelector(
        'input[name="contribution"]:checked'
    )?.value || "";

}

function updateForm() {

    const attending = selectedAttendance() === "yes";
    const category = selectedContribution();

    contributionSection.hidden = !attending;
    dishSection.hidden = !attending || !category;

    guestDish.required = attending && !!category;

}

attendanceOptions.forEach(option => {

    option.addEventListener("change", updateForm);

});

contributionOptions.forEach(option => {

    option.addEventListener("change", updateForm);

});

clearContribution.addEventListener("click", () => {

    contributionOptions.forEach(option => {

        option.checked = false;

    });

    guestDish.value = "";

    updateForm();

});


// =============================
// LIVE POTLUCK AVAILABILITY
// =============================

function listenToCounts() {

    if (stopCounts) stopCounts();

    stopCounts = onSnapshot(
        doc(db, "potluck", "counts"),

        snapshot => {

            if (!snapshot.exists()) return;

            counts = snapshot.data();

            updateAvailability();

        },

        error => {

            console.error(error);

            formMessage.textContent =
                "Unable to check contribution availability.";

        }
    );

}

function updateAvailability() {

    ["desserts", "drinks"].forEach(category => {

        const option = document.querySelector(
            `input[name="contribution"][value="${category}"]`
        );

        const alreadyReserved =
            savedRsvp?.attending === true &&
            savedRsvp?.category === category;

        const unavailable =
            counts[category] >= LIMITS[category] &&
            !alreadyReserved;

        option.disabled = unavailable;

        option.closest("label").classList.toggle(
            "unavailable",
            unavailable
        );

        if (unavailable && option.checked) {

            option.checked = false;
            guestDish.value = "";

        }

    });

    updateForm();

}


// =============================
// SAVE OR UPDATE RSVP
// =============================

guestForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!currentUser) return;

    const attending = selectedAttendance() === "yes";

    const category = attending
        ? selectedContribution()
        : "";

    const newRsvp = {
        name: guestName.value.trim(),
        attending: attending,
        category: category,
        dish: category ? guestDish.value.trim() : ""
    };

    if (!newRsvp.name) {

        formMessage.textContent = "Please enter your name.";
        return;

    }

    if (category && !newRsvp.dish) {

        formMessage.textContent =
            "Please enter what you're bringing.";

        return;

    }

    submitButton.disabled = true;
    formMessage.textContent = "Saving your RSVP...";

    try {

        await runTransaction(db, async transaction => {

            const rsvpRef = doc(
                db,
                "rsvps",
                currentUser.uid
            );

            const countsRef = doc(
                db,
                "potluck",
                "counts"
            );

            const oldSnapshot =
                await transaction.get(rsvpRef);

            const countsSnapshot =
                await transaction.get(countsRef);

            const oldRsvp = oldSnapshot.exists()
                ? oldSnapshot.data()
                : null;

            const updatedCounts = {
                ...countsSnapshot.data()
            };

            // Release the previous contribution.

            if (
                oldRsvp?.attending &&
                oldRsvp.category in LIMITS
            ) {

                updatedCounts[oldRsvp.category]--;

            }

            // Reserve the new contribution.

            if (
                newRsvp.attending &&
                newRsvp.category in LIMITS
            ) {

                updatedCounts[newRsvp.category]++;

            }

            // Prevent exceeding either limit.

            for (const category in LIMITS) {

                if (
                    updatedCounts[category] >
                    LIMITS[category]
                ) {

                    throw new Error("CATEGORY_UNAVAILABLE");

                }

            }

            transaction.set(rsvpRef, newRsvp);

            transaction.update(
                countsRef,
                updatedCounts
            );

        });

        savedRsvp = newRsvp;

        formMessage.textContent = "";

        showConfirmation();

    } catch (error) {

        console.error(error);

        formMessage.textContent =
            error.message === "CATEGORY_UNAVAILABLE"
                ? "Please choose another contribution."
                : "Unable to save your RSVP. Please try again.";

    } finally {

        submitButton.disabled = false;

    }

});


// =============================
// CONFIRMATION SCREEN
// =============================

function showConfirmation() {

    if (!savedRsvp || overlay.hidden) return;

    document.getElementById(
        "confirmation-title"
    ).textContent = savedRsvp.attending
        ? "See you at 406!"
        : "You'll be missed!";

    const summary = document.getElementById(
        "my-rsvp-summary"
    );

    summary.replaceChildren();

    const name = document.createElement("p");
    name.textContent = savedRsvp.name;

    summary.appendChild(name);

    const attendance = document.createElement("p");

    attendance.textContent = savedRsvp.attending
        ? "Attending"
        : "Unable to attend";

    summary.appendChild(attendance);

    if (savedRsvp.attending && savedRsvp.dish) {

        const dish = document.createElement("p");

        dish.textContent = "Bringing: " + savedRsvp.dish;

        summary.appendChild(dish);

    }

    showScreen("confirmation");

    listenToGuestbook();

}


// =============================
// LIVE GUESTBOOK
// =============================

function listenToGuestbook() {

    if (stopGuestbook) stopGuestbook();

    const guestQuery = query(
        collection(db, "rsvps"),
        where("attending", "==", true)
    );

    stopGuestbook = onSnapshot(

        guestQuery,

        snapshot => {

            const guests = snapshot.docs.map(
                document => document.data()
            );

            guests.sort(
                (a, b) => a.name.localeCompare(b.name)
            );

            document.getElementById(
                "guest-count"
            ).textContent =
                `${guests.length} guest${guests.length === 1 ? "" : "s"} attending`;

            const list = document.getElementById(
                "guest-list"
            );

            list.replaceChildren();

            guests.forEach(guest => {

                const entry = document.createElement("div");

                entry.className = "guest-entry";

                const name = document.createElement("span");

                name.className = "guest-name";
                name.textContent = guest.name;

                entry.appendChild(name);

                if (guest.dish) {

                    const dish = document.createElement("span");

                    dish.className = "guest-dish";
                    dish.textContent = guest.dish;

                    entry.appendChild(dish);

                }

                list.appendChild(entry);

            });

        },

        error => {

            console.error(error);

            document.getElementById(
                "guest-count"
            ).textContent =
                "Unable to load the guestbook.";

        }

    );

}


// =============================
// EDIT EXISTING RSVP
// =============================

editButton.addEventListener("click", () => {

    if (!savedRsvp) return;

    guestForm.reset();

    guestName.value = savedRsvp.name;
    guestDish.value = savedRsvp.dish;

    attendanceOptions.forEach(option => {

        option.checked =
            option.value ===
            (savedRsvp.attending ? "yes" : "no");

    });

    contributionOptions.forEach(option => {

        option.checked =
            option.value === savedRsvp.category;

    });

    submitButton.textContent = "Save my changes";

    formMessage.textContent = "";

    updateAvailability();
    updateForm();

    showScreen("form");

});
