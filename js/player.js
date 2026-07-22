const playerContainer =
    document.getElementById("player-container");

const playerToggle =
    document.getElementById("player-toggle");

function setPlayerVisibility(isVisible) {
    playerContainer.classList.toggle(
        "is-hidden",
        !isVisible
    );

    playerToggle.classList.toggle(
        "is-active",
        isVisible
    );

    playerToggle.setAttribute(
        "aria-expanded",
        String(isVisible)
    );

    playerToggle.setAttribute(
        "aria-label",
        isVisible
            ? "음악 플레이어 닫기"
            : "음악 플레이어 열기"
    );
}

function togglePlayer() {
    const isCurrentlyHidden =
        playerContainer.classList.contains("is-hidden");

    setPlayerVisibility(isCurrentlyHidden);
}

playerToggle.addEventListener(
    "click",
    togglePlayer
);

setPlayerVisibility(false);

/* ==========================================
   Audio
========================================== */

const audio = new Audio();

audio.volume = 1;

let currentSong = null;
let isPlaying = false;

let isDraggingProgress = false;
let isDraggingVolume = false;

let coverTransitionId = 0;

const playButton =
    document.getElementById("play-btn");

const musicTitle =
    document.getElementById("music-title");

const musicArtist =
    document.getElementById("music-artist");

const coverImage =
    document.getElementById("cover-image");

const albumCover =
    document.getElementById("album-cover");

const progressContainer =
    document.getElementById("progress-container");

const progressFill =
    document.getElementById("progress-fill");

const progressThumb =
    document.getElementById("progress-thumb");

const currentTimeText =
    document.getElementById("current-time");

const durationText =
    document.getElementById("duration");

const volumeBar =
    document.getElementById("volume-bar");

const volumeFill =
    document.getElementById("volume-fill");

function updatePlayButton() {
    playButton.textContent =
        isPlaying ? "⏸" : "▶";

    playButton.setAttribute(
        "aria-label",
        isPlaying
            ? "일시정지"
            : "재생"
    );
    
}

function formatTime(seconds) {
    if (!Number.isFinite(seconds)) {
        return "00:00";
    }

    const minutes =
        Math.floor(seconds / 60);

    const remainSeconds =
        Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(remainSeconds).padStart(2, "0")}`;
}

function updateProgressBar() {
    if (!audio.duration || isDraggingProgress) {
        return;
    }

    const percent =
        (audio.currentTime / audio.duration) * 100;

    progressFill.style.width =
        `${percent}%`;

    progressThumb.style.left =
        `${percent}%`;

    currentTimeText.textContent =
        formatTime(audio.currentTime);

    durationText.textContent =
        formatTime(audio.duration);
}

function updateVolume(clientX) {
    const rect =
        volumeBar.getBoundingClientRect();

    const position =
        clientX - rect.left;

    const percent =
        Math.max(
            0,
            Math.min(position / rect.width, 1)
        );

    audio.volume = percent;

    volumeFill.style.width =
        `${percent * 100}%`;
}

function seek(clientX) {
    if (!audio.duration) {
        return;
    }

    const rect =
        progressContainer.getBoundingClientRect();

    const position =
        clientX - rect.left;

    const percent =
        Math.max(
            0,
            Math.min(position / rect.width, 1)
        );

    progressFill.style.width =
        `${percent * 100}%`;

    progressThumb.style.left =
        `${percent * 100}%`;

    audio.currentTime =
        percent * audio.duration;

    currentTimeText.textContent =
        formatTime(audio.currentTime);
}

/* ==========================================
   Album Cover Transition
========================================== */

function preloadImage(imageSource) {

    return new Promise(resolve => {

        if (!imageSource) {
            resolve(false);
            return;
        }

        const image =
            new Image();

        image.onload =
            () => resolve(true);

        image.onerror =
            () => resolve(false);

        image.src =
            imageSource;

    });

}

function wait(milliseconds) {

    return new Promise(resolve => {

        window.setTimeout(
            resolve,
            milliseconds
        );

    });

}

async function changeAlbumCover(song) {

    if (
        !coverImage ||
        !albumCover
    ) {
        return;
    }

    const transitionId =
        ++coverTransitionId;

    const newCoverSource =
        song.cover || "";

    const currentCoverSource =
        coverImage.getAttribute("src") || "";

    if (
        newCoverSource &&
        currentCoverSource === newCoverSource
    ) {

        coverImage.alt =
            `${song.title || "Unknown Title"} Album Cover`;

        coverImage.hidden = false;

        return;

    }

    albumCover.classList.remove(
        "is-cover-entering",
        "is-cover-revealing"
    );

    albumCover.classList.add(
        "is-cover-leaving"
    );

    await Promise.all([
        preloadImage(newCoverSource),
        wait(260)
    ]);

    if (
        transitionId !==
        coverTransitionId
    ) {
        return;
    }

    albumCover.classList.remove(
        "is-cover-leaving"
    );

    albumCover.classList.add(
        "is-cover-entering"
    );

    if (newCoverSource) {

        coverImage.src =
            newCoverSource;

        coverImage.alt =
            `${song.title || "Unknown Title"} Album Cover`;

        coverImage.hidden = false;

    } else {

        coverImage.removeAttribute(
            "src"
        );

        coverImage.alt = "";
        coverImage.hidden = true;

    }

    await new Promise(resolve => {

        requestAnimationFrame(() => {

            requestAnimationFrame(
                resolve
            );

        });

    });

    if (
        transitionId !==
        coverTransitionId
    ) {
        return;
    }

    albumCover.classList.remove(
        "is-cover-entering"
    );

    albumCover.classList.add(
        "is-cover-revealing"
    );

    window.setTimeout(
        () => {

            if (
                transitionId !==
                coverTransitionId
            ) {
                return;
            }

            albumCover.classList.remove(
                "is-cover-revealing"
            );

        },
        720
    );

}

function loadSong(song) {
    currentSong = song;

    audio.src = song.src;
    audio.load();

    musicTitle.textContent =
        song.title || "Unknown Title";

    musicArtist.textContent =
        song.artist || "";

    changeAlbumCover(song);

    isPlaying = false;

    progressFill.style.width = "0%";
    progressThumb.style.left = "0%";

    currentTimeText.textContent = "00:00";
    durationText.textContent = "00:00";

    updatePlayButton();
}

async function playSong() {
    if (!currentSong) {
        return;
    }

    try {
        await audio.play();

        isPlaying = true;
        updatePlayButton();
    } catch (error) {
        console.error(
            "음악을 재생하지 못했습니다.",
            error
        );
    }
}

function pauseSong() {
    audio.pause();

    isPlaying = false;

    updatePlayButton();
}

playButton.addEventListener("click", () => {
    if (isPlaying) {
        pauseSong();
    } else {
        playSong();
    }
});

audio.addEventListener("play", () => {
    isPlaying = true;
    updatePlayButton();
});

audio.addEventListener("pause", () => {
    isPlaying = false;
    updatePlayButton();
});

audio.addEventListener(
    "timeupdate",
    updateProgressBar
);

audio.addEventListener(
    "loadedmetadata",
    () => {
        durationText.textContent =
            formatTime(audio.duration);
    }
);

audio.addEventListener(
    "ended",
    () => {
        isPlaying = false;
        updatePlayButton();
    }
);

volumeBar.addEventListener(
    "mousedown",
    (event) => {

        isDraggingVolume = true;

        updateVolume(event.clientX);

    }
);

document.addEventListener(
    "mousemove",
    (event) => {

        if (!isDraggingVolume) {
            return;
        }

        updateVolume(event.clientX);

    }
);

document.addEventListener(
    "mouseup",
    () => {

        isDraggingVolume = false;

    }
);

progressContainer.addEventListener(
    "mousedown",
    (event) => {

        isDraggingProgress = true;

        seek(event.clientX);

    }
);

document.addEventListener(
    "mousemove",
    (event) => {

        if (!isDraggingProgress) {
            return;
        }

        seek(event.clientX);

    }
);

document.addEventListener(
    "mouseup",
    () => {
        if (!isDraggingProgress) {
            return;
        }

        isDraggingProgress = false;
        updateProgressBar();
    }
);

volumeFill.style.width = "100%";

updatePlayButton();