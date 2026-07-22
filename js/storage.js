/* ==========================================
   Bon Voyage Storage
========================================== */

const BON_VOYAGE_STORAGE_KEY =
    "bon-voyage-player-state-v1";

const DEFAULT_PLAYER_STATE = {
    currentIndex: 0,
    currentTime: 0,
    volume: 1,
    shuffleEnabled: false,
    repeatMode: "off",
    playlistOpen: false,
    playerVisible: false
};

let isRestoringPlayerState = false;
let lastTimeSaveAt = 0;

/* ==========================================
   Validate Stored State
========================================== */

function getValidStoredIndex(value) {

    const index =
        Number.parseInt(value, 10);

    if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= playlist.length
    ) {
        return DEFAULT_PLAYER_STATE.currentIndex;
    }

    return index;

}

function getValidStoredTime(value) {

    const time =
        Number(value);

    if (
        !Number.isFinite(time) ||
        time < 0
    ) {
        return DEFAULT_PLAYER_STATE.currentTime;
    }

    return time;

}

function getValidStoredVolume(value) {

    const volume =
        Number(value);

    if (!Number.isFinite(volume)) {
        return DEFAULT_PLAYER_STATE.volume;
    }

    return Math.max(
        0,
        Math.min(volume, 1)
    );

}

function getValidRepeatMode(value) {

    const allowedModes = [
        "off",
        "all",
        "one"
    ];

    return allowedModes.includes(value)
        ? value
        : DEFAULT_PLAYER_STATE.repeatMode;

}

/* ==========================================
   Read State
========================================== */

function readPlayerState() {

    try {

        const storedValue =
            localStorage.getItem(
                BON_VOYAGE_STORAGE_KEY
            );

        if (!storedValue) {
            return {
                ...DEFAULT_PLAYER_STATE
            };
        }

        const parsedState =
            JSON.parse(storedValue);

        if (
            !parsedState ||
            typeof parsedState !== "object"
        ) {
            return {
                ...DEFAULT_PLAYER_STATE
            };
        }

        return {
            currentIndex:
                getValidStoredIndex(
                    parsedState.currentIndex
                ),

            currentTime:
                getValidStoredTime(
                    parsedState.currentTime
                ),

            volume:
                getValidStoredVolume(
                    parsedState.volume
                ),

            shuffleEnabled:
                parsedState.shuffleEnabled === true,

            repeatMode:
                getValidRepeatMode(
                    parsedState.repeatMode
                ),

            playlistOpen:
                parsedState.playlistOpen === true,

            playerVisible:
                parsedState.playerVisible === true
        };

    } catch (error) {

        console.warn(
            "저장된 플레이어 상태를 불러오지 못했습니다.",
            error
        );

        return {
            ...DEFAULT_PLAYER_STATE
        };

    }

}

/* ==========================================
   Create Current State
========================================== */

function createCurrentPlayerState() {

    const playlistPanel =
        document.getElementById(
            "playlist-panel"
        );

    const isPlaylistOpen =
        playlistPanel?.classList.contains(
            "is-open"
        ) === true;

    const isPlayerVisible =
        !playerContainer.classList.contains(
            "is-hidden"
        );

    return {
        currentIndex,
        currentTime:
            Number.isFinite(audio.currentTime)
                ? audio.currentTime
                : 0,

        volume: audio.volume,

        shuffleEnabled:
            isShuffleEnabled,

        repeatMode,

        playlistOpen:
            isPlaylistOpen,

        playerVisible:
            isPlayerVisible
    };

}

/* ==========================================
   Save State
========================================== */

function savePlayerState() {

    if (isRestoringPlayerState) {
        return;
    }

    try {

        const state =
            createCurrentPlayerState();

        localStorage.setItem(
            BON_VOYAGE_STORAGE_KEY,
            JSON.stringify(state)
        );

    } catch (error) {

        console.warn(
            "플레이어 상태를 저장하지 못했습니다.",
            error
        );

    }

}

/* ==========================================
   Restore Playlist Panel
========================================== */

function restorePlaylistPanel(isOpen) {

    const playlistPanel =
        document.getElementById(
            "playlist-panel"
        );

    const playlistToggle =
        document.getElementById(
            "playlist-toggle"
        );

    if (
        !playlistPanel ||
        !playlistToggle
    ) {
        return;
    }

    playlistPanel.classList.toggle(
        "is-open",
        isOpen
    );

    playlistToggle.classList.toggle(
        "is-active",
        isOpen
    );

    playlistToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
    );

}

/* ==========================================
   Restore Playback Position
========================================== */

function restorePlaybackPosition(
    savedTime
) {

    function applySavedTime() {

        if (!Number.isFinite(audio.duration)) {
            return;
        }

        const safeTime =
            Math.min(
                savedTime,
                Math.max(
                    audio.duration - 0.1,
                    0
                )
            );

        audio.currentTime =
            safeTime;

        currentTimeText.textContent =
            formatTime(safeTime);

        updateProgressBar();

    }

    if (audio.readyState >= 1) {

        applySavedTime();

    } else {

        audio.addEventListener(
            "loadedmetadata",
            applySavedTime,
            {
                once: true
            }
        );

    }

}

/* ==========================================
   Restore State
========================================== */

function restorePlayerState() {

    isRestoringPlayerState = true;

    const savedState =
        readPlayerState();

    currentIndex =
        savedState.currentIndex;

    isShuffleEnabled =
        savedState.shuffleEnabled;

    repeatMode =
        savedState.repeatMode;

    audio.volume =
        savedState.volume;

    volumeFill.style.width =
        `${savedState.volume * 100}%`;

    loadCurrentSong();

    updateShuffleButton();
    updateRepeatButton();

    restorePlaylistPanel(
        savedState.playlistOpen
    );

    setPlayerVisibility(
        savedState.playerVisible
    );

    restorePlaybackPosition(
        savedState.currentTime
    );

    window.setTimeout(
        () => {

            isRestoringPlayerState = false;

            savePlayerState();

        },
        300
    );

}

/* ==========================================
   Time Save Throttle
========================================== */

function savePlaybackTimeThrottled() {

    const now =
        Date.now();

    if (
        now - lastTimeSaveAt <
        3000
    ) {
        return;
    }

    lastTimeSaveAt = now;

    savePlayerState();

}

/* ==========================================
   Storage Events
========================================== */

function connectStorageEvents() {

    const playlistToggle =
        document.getElementById(
            "playlist-toggle"
        );

    const playlistClose =
        document.getElementById(
            "playlist-close"
        );

    const shuffleButton =
        document.getElementById(
            "shuffle-btn"
        );

    const repeatButton =
        document.getElementById(
            "repeat-btn"
        );

    const previousButton =
        document.getElementById(
            "prev-btn"
        );

    const nextButton =
        document.getElementById(
            "next-btn"
        );

    const playlistList =
        document.getElementById(
            "playlist-list"
        );

    audio.addEventListener(
        "timeupdate",
        savePlaybackTimeThrottled
    );

    audio.addEventListener(
        "volumechange",
        savePlayerState
    );

    audio.addEventListener(
        "seeked",
        savePlayerState
    );

    audio.addEventListener(
        "play",
        savePlayerState
    );

    audio.addEventListener(
        "pause",
        savePlayerState
    );

    audio.addEventListener(
        "ended",
        savePlayerState
    );

    playerToggle?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    playlistToggle?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    playlistClose?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    shuffleButton?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    repeatButton?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    previousButton?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    nextButton?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    playlistList?.addEventListener(
        "click",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    document.addEventListener(
        "mouseup",
        () => {
            window.setTimeout(
                savePlayerState,
                0
            );
        }
    );

    window.addEventListener(
        "pagehide",
        savePlayerState
    );

    window.addEventListener(
        "beforeunload",
        savePlayerState
    );

}

/* ==========================================
   Initialize Storage
========================================== */

restorePlayerState();
connectStorageEvents();