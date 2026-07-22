// =========================================
// Bon Voyage Clock
// =========================================

const clockTime = document.getElementById("clock-time");
const clockDate = document.getElementById("clock-date");
const clockWeekday = document.getElementById("clock-weekday");

const weekdays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];

function updateClock() {

    const now = new Date();

    const hour = String(now.getHours()).padStart(2, "0");
    const minute = String(now.getMinutes()).padStart(2, "0");

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    clockTime.textContent = `${hour}:${minute}`;
    clockDate.textContent = `${year}.${month}.${day}`;
    clockWeekday.textContent = weekdays[now.getDay()];

}

updateClock();

setInterval(updateClock, 1000);