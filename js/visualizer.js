const visualizerCanvas =
    document.getElementById("visualizer");

const visualizerContext =
    visualizerCanvas.getContext("2d");

const visualizerSettings = {
    barCount: 96,
    innerRadius: 126,
    minimumHeight: 3,
    maximumHeight: 27,
    lineWidth: 2,
    fftSize: 512,
    smoothing: 0.82,
    idleSpeed: 0.018
};

let visualizerSize = 340;
let animationTime = 0;
let visualizerEnergy = 0;

let audioContext = null;
let analyserNode = null;
let audioSourceNode = null;
let frequencyData = null;

let isAudioVisualizerReady = false;

/* ==========================================
   Canvas Size
========================================== */

function resizeVisualizer() {

    const container =
        visualizerCanvas.parentElement;

    const measuredSize =
        container
            ? Math.min(
                container.clientWidth,
                container.clientHeight
            )
            : 340;

    visualizerSize =
        measuredSize > 0
            ? measuredSize
            : 340;

    const pixelRatio =
        Math.min(
            window.devicePixelRatio || 1,
            2
        );

    visualizerCanvas.width =
        Math.round(
            visualizerSize * pixelRatio
        );

    visualizerCanvas.height =
        Math.round(
            visualizerSize * pixelRatio
        );

    visualizerCanvas.style.width =
        `${visualizerSize}px`;

    visualizerCanvas.style.height =
        `${visualizerSize}px`;

    visualizerContext.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
    );

}

/* ==========================================
   Audio Connection
========================================== */

function initializeAudioVisualizer() {

    if (isAudioVisualizerReady) {
        return;
    }

    if (
        typeof audio === "undefined" ||
        !audio
    ) {
        return;
    }

    const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioContextClass) {
        console.warn(
            "Web Audio API를 지원하지 않는 환경입니다."
        );

        return;
    }

    try {

        audioContext =
            new AudioContextClass();

        analyserNode =
            audioContext.createAnalyser();

        analyserNode.fftSize =
            visualizerSettings.fftSize;

        analyserNode.smoothingTimeConstant =
            visualizerSettings.smoothing;

        analyserNode.minDecibels = -90;
        analyserNode.maxDecibels = -10;

        audioSourceNode =
            audioContext.createMediaElementSource(
                audio
            );

        audioSourceNode.connect(
            analyserNode
        );

        analyserNode.connect(
            audioContext.destination
        );

        frequencyData =
            new Uint8Array(
                analyserNode.frequencyBinCount
            );

        isAudioVisualizerReady = true;

    } catch (error) {

        console.error(
            "오디오 비주얼라이저 초기화 실패:",
            error
        );

    }

}

async function resumeAudioVisualizer() {

    initializeAudioVisualizer();

    if (
        !audioContext ||
        audioContext.state !== "suspended"
    ) {
        return;
    }

    try {

        await audioContext.resume();

    } catch (error) {

        console.warn(
            "오디오 분석기 재개 실패:",
            error
        );

    }

}

/* ==========================================
   Dynamic Accent Color
========================================== */

function normalizeCssColor(colorValue) {

    if (!colorValue) {
        return "#b18cff";
    }

    const normalizedColor =
        colorValue.trim();

    return normalizedColor || "#b18cff";

}

function hexToRgb(hexColor) {

    const cleanHex =
        hexColor.replace("#", "").trim();

    const expandedHex =
        cleanHex.length === 3
            ? cleanHex
                .split("")
                .map(character =>
                    character + character
                )
                .join("")
            : cleanHex;

    if (expandedHex.length !== 6) {
        return null;
    }

    const parsedColor =
        Number.parseInt(
            expandedHex,
            16
        );

    if (
        !Number.isFinite(parsedColor)
    ) {
        return null;
    }

    return {
        red:
            (parsedColor >> 16) & 255,

        green:
            (parsedColor >> 8) & 255,

        blue:
            parsedColor & 255
    };

}

function getAccentRgb() {

    const rootStyle =
        getComputedStyle(
            document.documentElement
        );

    const accentColor =
        normalizeCssColor(
            rootStyle.getPropertyValue(
                "--accent"
            )
        );

    const parsedHexColor =
        accentColor.startsWith("#")
            ? hexToRgb(accentColor)
            : null;

    if (parsedHexColor) {
        return parsedHexColor;
    }

    const colorNumbers =
        accentColor.match(
            /[\d.]+/g
        );

    if (
        colorNumbers &&
        colorNumbers.length >= 3
    ) {
        return {
            red:
                Number(colorNumbers[0]),

            green:
                Number(colorNumbers[1]),

            blue:
                Number(colorNumbers[2])
        };
    }

    return {
        red: 177,
        green: 140,
        blue: 255
    };

}

function createRgbaColor(
    color,
    alpha
) {

    return (
        `rgba(` +
        `${color.red}, ` +
        `${color.green}, ` +
        `${color.blue}, ` +
        `${alpha}` +
        `)`
    );

}

/* ==========================================
   Frequency Analysis
========================================== */

function getFrequencyValue(
    barIndex
) {

    if (
        !isAudioVisualizerReady ||
        !frequencyData ||
        !analyserNode
    ) {
        return 0;
    }

    const normalizedPosition =
        barIndex /
        Math.max(
            1,
            visualizerSettings.barCount - 1
        );

    /*
        낮은 주파수에 더 많은 막대를 배분한다.
        음악 비주얼라이저가 저음에 더 자연스럽게
        반응하도록 제곱 곡선을 사용한다.
    */

    const curvedPosition =
        normalizedPosition *
        normalizedPosition;

    const maximumUsefulBin =
        Math.floor(
            frequencyData.length * 0.72
        );

    const frequencyIndex =
        Math.min(
            maximumUsefulBin - 1,
            Math.floor(
                curvedPosition *
                maximumUsefulBin
            )
        );

    const nearbyIndex =
        Math.min(
            frequencyData.length - 1,
            frequencyIndex + 1
        );

    const averagedValue =
        (
            frequencyData[frequencyIndex] +
            frequencyData[nearbyIndex]
        ) / 2;

    return averagedValue / 255;

}

function getIdleWave(
    barIndex
) {

    const firstWave =
        Math.sin(
            animationTime +
            barIndex * 0.21
        );

    const secondWave =
        Math.sin(
            animationTime * 0.63 -
            barIndex * 0.12
        );

    return (
        firstWave +
        secondWave +
        2
    ) / 4;

}

function getBarHeight(
    barIndex,
    frequencyValue,
    isPlaying
) {

    const idleWave =
        getIdleWave(
            barIndex
        );

    const idleHeight =
        visualizerSettings.minimumHeight +
        idleWave * 3.5;

    if (!isPlaying) {
        return idleHeight;
    }

    /*
        약한 소리도 보이도록 제곱근을 사용해
        작은 주파수 값을 살짝 강조한다.
    */

    const enhancedFrequency =
        Math.sqrt(
            Math.max(
                0,
                frequencyValue
            )
        );

    const audioHeight =
        visualizerSettings.minimumHeight +
        enhancedFrequency *
        (
            visualizerSettings.maximumHeight -
            visualizerSettings.minimumHeight
        );

    return Math.max(
        idleHeight,
        audioHeight
    );

}

/* ==========================================
   Drawing
========================================== */

function drawVisualizerBar(
    barIndex,
    barHeight,
    accentColor,
    opacity
) {

    const center =
        visualizerSize / 2;

    const angle =
        (
            Math.PI *
            2 *
            barIndex
        ) /
        visualizerSettings.barCount -
        Math.PI / 2;

    const radiusScale =
        visualizerSize / 340;

    const innerRadius =
        visualizerSettings.innerRadius *
        radiusScale;

    const scaledBarHeight =
        barHeight *
        radiusScale;

    const directionX =
        Math.cos(angle);

    const directionY =
        Math.sin(angle);

    const startX =
        center +
        directionX *
        innerRadius;

    const startY =
        center +
        directionY *
        innerRadius;

    const endX =
        center +
        directionX *
        (
            innerRadius +
            scaledBarHeight
        );

    const endY =
        center +
        directionY *
        (
            innerRadius +
            scaledBarHeight
        );

    const gradient =
        visualizerContext
            .createLinearGradient(
                startX,
                startY,
                endX,
                endY
            );

    gradient.addColorStop(
        0,
        createRgbaColor(
            accentColor,
            0.18 * opacity
        )
    );

    gradient.addColorStop(
        0.55,
        createRgbaColor(
            accentColor,
            0.76 * opacity
        )
    );

    gradient.addColorStop(
        1,
        createRgbaColor(
            accentColor,
            1 * opacity
        )
    );

    visualizerContext.beginPath();

    visualizerContext.moveTo(
        startX,
        startY
    );

    visualizerContext.lineTo(
        endX,
        endY
    );

    visualizerContext.strokeStyle =
        gradient;

    visualizerContext.lineWidth =
        visualizerSettings.lineWidth *
        radiusScale;

    visualizerContext.lineCap =
        "round";

    visualizerContext.shadowColor =
        createRgbaColor(
            accentColor,
            0.62 * opacity
        );

    visualizerContext.shadowBlur =
        8 * radiusScale;

    visualizerContext.stroke();

}

function drawVisualizer() {

    visualizerContext.clearRect(
        0,
        0,
        visualizerSize,
        visualizerSize
    );

    const hasAudio =
        isAudioVisualizerReady &&
        analyserNode &&
        frequencyData;

    if (hasAudio) {

        analyserNode.getByteFrequencyData(
            frequencyData
        );

    }

    const isPlaying =
        typeof audio !== "undefined" &&
        audio &&
        !audio.paused &&
        !audio.ended;

    const targetEnergy =
        isPlaying
            ? 1
            : 0.34;

    visualizerEnergy +=
        (
            targetEnergy -
            visualizerEnergy
        ) * 0.07;

    const accentColor =
        getAccentRgb();

    for (
        let barIndex = 0;
        barIndex <
        visualizerSettings.barCount;
        barIndex++
    ) {

        const frequencyValue =
            getFrequencyValue(
                barIndex
            );

        const barHeight =
            getBarHeight(
                barIndex,
                frequencyValue,
                isPlaying
            );

        drawVisualizerBar(
            barIndex,
            barHeight,
            accentColor,
            visualizerEnergy
        );

    }

    animationTime +=
        isPlaying
            ? 0.025
            : visualizerSettings.idleSpeed;

    window.requestAnimationFrame(
        drawVisualizer
    );

}

/* ==========================================
   Events
========================================== */

function connectVisualizerEvents() {

    if (
        typeof audio === "undefined" ||
        !audio
    ) {
        console.warn(
            "비주얼라이저가 audio 요소를 찾지 못했습니다."
        );

        return;
    }

    audio.addEventListener(
        "play",
        resumeAudioVisualizer
    );

    audio.addEventListener(
        "playing",
        resumeAudioVisualizer
    );

    /*
        일부 브라우저에서는 최초 사용자 입력이 있어야
        AudioContext를 시작할 수 있다.
    */

    document.addEventListener(
        "pointerdown",
        resumeAudioVisualizer,
        {
            once: true
        }
    );

    document.addEventListener(
        "keydown",
        resumeAudioVisualizer,
        {
            once: true
        }
    );

}

/* ==========================================
   Initialize
========================================== */

window.addEventListener(
    "load",
    () => {

        resizeVisualizer();
        connectVisualizerEvents();
        drawVisualizer();

    }
);

window.addEventListener(
    "resize",
    resizeVisualizer
);