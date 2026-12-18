import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import lottie from "lottie-web";

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis();
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

const config = {
    viewWidth: 1400,
    viewHeight: 5200,
    strokeWidth: 16,
    pathSampleCount: 800,
    wordOffset: 4.5,
    iconPlaybackSpeed: 1.75,
    pathPoints: [
        [1260, 160],
        [1080, 450],
        [900, 780],
        [600, 1120],
        [420, 1500],
        [520, 1900],
        [800, 2200],
        [1000, 2550],
        [900, 2950],
        [650, 3250],
        [500, 3600],
        [650, 3950],
        [950, 4250],
        [800, 4600],
        [480, 4850],
        [150, 5050],
        [10, 5120],
    ],
};

const timelineSvg = document.querySelector(".timeline-svg");
const trackPath = document.querySelector(".timeline-track");
const progressPath = document.querySelector(".timeline-progress")
const anchorPoint = document.querySelector(".timeline-anchor")
const serviceElements = document.querySelectorAll(".service");

function getPathData(points) {
    let pathData = `M ${points[0][0]} ${points[0][1]}`;

    for (let i = 0; i < points.length - 1; i++) {
        const previous = points[i - 1] || points[i];
        const current = points[i];
        const next = points[i + 1];
        const afterNext = points[i + 2] || next;

        const control1X = current[0] + (next[0] - previous[0]) / 6;
        const control1Y = current[1] + (next[1] - previous[1]) / 6;
        const control2X = next[0] - (afterNext[0] - current[0]) / 6;
        const control2Y = next[1] - (afterNext[1] - current[1]) / 6;

        pathData += ` C ${control1X} ${control1Y}, ${control2X} ${control2Y}, ${next[0]} ${next[1]}`;
    }

    return pathData;
}


timelineSvg.setAttribute(
  "viewBox",
  `0 0 ${config.viewWidth} ${config.viewHeight}`,
);

const pathData = getPathData(config.pathPoints);

[trackPath, progressPath].forEach((path) => {
  path.setAttribute("d", pathData);
  path.setAttribute("stroke-width", config.strokeWidth);
});

const [anchorX, anchorY] = config.pathPoints[0];
anchorPoint.setAttribute("cx", anchorX);
anchorPoint.setAttribute("cy", anchorY);
anchorPoint.setAttribute("r", config.strokeWidth * 1.2);

const pathLength = progressPath.getTotalLength();
const pathSamples = [];

for (let i = 0; i <= config.pathSampleCount; i++) {
  const length = (i / config.pathSampleCount) * pathLength;
  const point = progressPath.getPointAtLength(length);
  pathSamples.push({ height: point.y, length });
}

gsap.set(progressPath, {
  strokeDasharray: pathLength,
  strokeDashoffset: pathLength,
});

for ( let i = 0; i <= config.pathSampleCount; i++){
    const length = (i/config.pathSampleCount) + pathLength;
    const point = progressPath.getPointAtLength(length);
    pathSamples.push({ length, height: point.y });
};


function getLengthAtHeight(height) {
  const nextIndex = pathSamples.findIndex((sample) => sample.height >= height);

  if (nextIndex === -1) return pathLength;
  if (nextIndex === 0) return 0;

  const before = pathSamples[nextIndex - 1];
  const after = pathSamples[nextIndex];
  const blend = (height - before.height) / (after.height - before.height);

  return before.length + (after.length - before.length) * blend;
};

gsap.set(progressPath, {
    strokeDasharray: pathLength,
    strokeDashOffset: pathLength,
});

const services = [...serviceElements].map((element) => {
  const [x, y] = config.pathPoints[element.dataset.point];

  element.style.left = `${(x / config.viewWidth) * 100}%`;
  element.style.top = `${(y / config.viewHeight) * 100}%`;

  const icon = element.querySelector(".service-icon");

  const iconAnimation = lottie.loadAnimation({
    container: icon,
    renderer: "svg",
    loop: false,
    autoplay: false,
    path: icon.dataset.lottie,
  });

  iconAnimation.setSpeed(config.iconPlaybackSpeed);

  const leftWord = element.querySelector(".service-word-left");
  const rightWord = element.querySelector(".service-word-right");

  return {
    element,
    icon,
    iconAnimation,
    leftWord,
    rightWord,
    words: [leftWord, rightWord],
    triggerHeight: y,
    isActive: false,
  };
});

const closedWordOffset = `${config.wordOffset}vw`;

gsap.set(".service-icon", { scale: 0, rotate: -20 });
gsap.set(".service-word-left", { x: closedWordOffset });
gsap.set(".service-word-right", { x: `-${closedWordOffset}` });


function showService(service) {
  gsap.to(service.words, {
    x: 0,
    duration: 0.9,
    ease: "elastic.out(1, 0.5)",
    overwrite: true,
  });

  gsap.to(service.icon, {
    scale: 1,
    rotate: 0,
    duration: 0.6,
    delay: 0.1,
    ease: "back.out(2)",
    overwrite: true,
    onStart: () => service.iconAnimation.goToAndPlay(0, true),
  });
}


function hideService(service) {
  gsap.to(service.icon, {
    scale: 0,
    rotate: -20,
    duration: 0.3,
    ease: "power2.in",
    overwrite: true,
    onComplete: () => service.iconAnimation.goToAndStop(0, true),
  });

  const closeWords = {
    duration: 0.4,
    delay: 0.25,
    ease: "power2.inOut",
    overwrite: true,
  };

  gsap.to(service.leftWord, { x: closedWordOffset, ...closeWords });
  gsap.to(service.rightWord, { x: `-${closedWordOffset}`, ...closeWords });
}

ScrollTrigger.create({
  trigger: ".timeline",
  start: "top center",
  end: "bottom center",
  onUpdate: (self) => {
    const currentHeight = self.progress * config.viewHeight;

    gsap.set(progressPath, {
      strokeDashoffset: pathLength - getLengthAtHeight(currentHeight),
    });

    services.forEach((service) => {
      const shouldBeActive = currentHeight >= service.triggerHeight;
      if (shouldBeActive === service.isActive) return;

      service.isActive = shouldBeActive;

      if (shouldBeActive) {
        showService(service);
      } else {
        hideService(service);
      }
    });
  },
});
