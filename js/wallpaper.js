/* ==========================================
   Background Mouse Parallax
========================================== */

const backgroundVideo =
    document.getElementById(
        "background-video"
    );

if (backgroundVideo) {

    const backgroundParallax = {
        maximumMovement: 28,
        smoothing: 0.04
    };

    let targetX = 0;
    let targetY = 0;

    let currentX = 0;
    let currentY = 0;

    function onMouseMove(event) {

        const x =
            event.clientX /
            window.innerWidth;

        const y =
            event.clientY /
            window.innerHeight;

        targetX =
            (0.5 - x) *
            backgroundParallax.maximumMovement;

        targetY =
            (0.5 - y) *
            backgroundParallax.maximumMovement;

    }

    function animate() {

        currentX +=
            (targetX - currentX) *
            backgroundParallax.smoothing;

        currentY +=
            (targetY - currentY) *
            backgroundParallax.smoothing;

        backgroundVideo.style.setProperty(
            "--background-move-x",
            `${currentX}px`
        );

        backgroundVideo.style.setProperty(
            "--background-move-y",
            `${currentY}px`
        );

        requestAnimationFrame(
            animate
        );

    }

    window.addEventListener(
        "mousemove",
        onMouseMove
    );

    animate();

}