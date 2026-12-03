import { defaultSettings, runSimulation } from "./simulation.js";
import { calculateStatistics } from "./statistics.js";


/* elements */

const form = document.getElementById("settings");
const status = document.getElementById("status");
const cacheBody = document.getElementById("cache-body");
const view = document.getElementById("view");
const speed = document.getElementById("speed");
const playButton = document.getElementById("play");

let settings = { ...defaultSettings };
let trace = [];
let currentStep = -1;
let playbackTimer = null;


/* Cache display */

function describeAccess(entry) {
    let result = "MISS";

    if (entry.hit) {
        result = "HIT";
    }

    let message = "Step " + entry.step + " | Block " + entry.blockNumber
        + " | Set " + entry.setIndex
        + " | Cache block " + entry.wayIndex
        + " | " + result;

    if (entry.evictedBlock !== null) {
        message += " | Evicted block " + entry.evictedBlock;
    }

    return message;
}


function render() {
    const entry = trace[currentStep];

    let cache = Array.from(
        { length: settings.cacheBlocks / 4 },
        () => [null, null, null, null]
    );

    if (entry) {
        cache = entry.cache;
    }

    cacheBody.replaceChildren();

    cache.forEach((ways, setIndex) => {
        const row = document.createElement("tr");
        const heading = document.createElement("th");

        heading.scope = "row";
        heading.textContent = setIndex;
        row.append(heading);

        ways.forEach((block, wayIndex) => {
            const cell = document.createElement("td");
            cell.textContent = "Empty";

            if (block !== null) {
                cell.textContent = block;
            }

            if (entry && entry.setIndex === setIndex && entry.wayIndex === wayIndex) {
                cell.classList.add("current-access");
            }

            row.append(cell);
        });

        cacheBody.append(row);
    });

    const access = document.getElementById("access");

    if (entry) {
        access.textContent = "Access " + (currentStep + 1) + " of " + trace.length + " - " + describeAccess(entry);
    } else {
        access.textContent = "Initial state - " + trace.length + " accesses loaded";
    }

    document.getElementById("previous").disabled = currentStep < 0;
    document.getElementById("next").disabled = currentStep >= trace.length - 1;
    document.getElementById("reset").disabled = trace.length === 0;
    playButton.disabled = trace.length === 0;

    renderStatistics();
}


function renderStatistics() {
    let stats = calculateStatistics(
        0, 0, settings.blockSize, settings.readPolicy,
        settings.cacheLatency, settings.memoryLatency
    );

    if (trace[currentStep]) {
        stats = trace[currentStep].statistics;
    }

    document.getElementById("total-accesses").textContent = stats.totalAccesses;
    document.getElementById("cache-hits").textContent = stats.hits;
    document.getElementById("cache-misses").textContent = stats.misses;
    document.getElementById("hit-rate").textContent = stats.hitRatePercent.toFixed(2) + "%";
    document.getElementById("miss-rate").textContent = stats.missRatePercent.toFixed(2) + "%";
    document.getElementById("average-time").textContent = stats.amat.toFixed(2) + " ns";
    document.getElementById("total-time").textContent = stats.totalMemoryAccessTime.toFixed(2) + " ns";

}


/* Playback */

function pause() {
    clearInterval(playbackTimer);
    playbackTimer = null;
    playButton.textContent = "Play";
}


function nextStep() {
    currentStep = Math.min(currentStep + 1, trace.length - 1);

    if (currentStep === trace.length - 1) {
        pause();
    }

    render();
}


function startPlayback() {
    if (currentStep === trace.length - 1) {
        currentStep = -1;
    }

    nextStep();

    if (currentStep < trace.length - 1) {
        playButton.textContent = "Pause";
        playbackTimer = setInterval(nextStep, Number(speed.value));
    }
}


document.getElementById("next").addEventListener("click", () => {
    pause();
    nextStep();
});

document.getElementById("previous").addEventListener("click", () => {
    pause();
    currentStep = Math.max(-1, currentStep - 1);
    render();
});

document.getElementById("reset").addEventListener("click", () => {
    pause();
    currentStep = -1;
    render();
});

playButton.addEventListener("click", () => {
    if (playbackTimer !== null) {
        pause();
    } else {
        startPlayback();
    }
});

speed.addEventListener("change", () => {
    if (playbackTimer !== null) {
        pause();
        playButton.textContent = "Pause";
        playbackTimer = setInterval(nextStep, Number(speed.value));
    }
});

view.addEventListener("change", () => {
    pause();
    document.getElementById("playback").hidden = view.value === "final";

    if (view.value === "final") {
        currentStep = trace.length - 1;
    }

    render();
});


/* Running a sim */

export function loadTrace(nextSettings, nextTrace, message) {
    pause();

    settings = { ...nextSettings };
    trace = nextTrace;
    currentStep = -1;

    if (view.value === "final") {
        currentStep = trace.length - 1;
    }

    Object.entries(settings).forEach(([name, value]) => {
        const field = form.elements.namedItem(name);

        if (field) {
            field.value = value;
        }
    });

    status.textContent = message;
    document.getElementById("log").textContent = trace.map(describeAccess).join("\n");

    render();
}


function run(nextSettings) {
    try {
        const nextTrace = runSimulation(nextSettings);

        let message = nextSettings.replacementPolicy
            + " | " + nextSettings.sequence
            + " | " + nextSettings.cacheBlocks + " cache blocks"
            + " | " + nextSettings.blockSize + " words per block"
            + " | " + nextSettings.readPolicy
            + " | " + nextTrace.length + " accesses";

        if (nextSettings.sequence === "random") {
            message += " | Seed " + nextSettings.seed;
        }

        loadTrace(nextSettings, nextTrace, message);

    } catch (error) {
        pause();
        status.textContent = error.message + " | Previous run is still displayed";
    }
}


function isPowerOfTwo(value) {
    return Number.isSafeInteger(value) && Number.isInteger(Math.log2(value));
}


form.addEventListener("submit", (event) => {
    event.preventDefault();

    const fields = new FormData(form);

    const blockSize = Number(fields.get("blockSize"));
    const cacheBlocks = Number(fields.get("cacheBlocks"));
    const cacheLatency = Number(fields.get("cacheLatency"));
    const memoryLatency = Number(fields.get("memoryLatency"));
    const seed = Number(fields.get("seed"));

    if (!isPowerOfTwo(blockSize) || blockSize < 2 || !isPowerOfTwo(cacheBlocks) || cacheBlocks < 4) {
        status.textContent = "Use powers of two | At least 2 words per block and 4 cache blocks";
        return;
    }

    if (!Number.isFinite(cacheLatency) || !Number.isFinite(memoryLatency)
        || cacheLatency <= 0 || memoryLatency <= 0) {
        status.textContent = "Latencies must be finite numbers greater than zero";
        return;
    }

    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
        status.textContent = "Use a random seed between 0 and 4,294,967,295";
        return;
    }

    run({
        blockSize,
        cacheBlocks,
        cacheLatency,
        memoryLatency,
        seed,
        replacementPolicy: fields.get("replacementPolicy"),
        readPolicy: fields.get("readPolicy"),
        sequence: fields.get("sequence")
    });
});


run(defaultSettings);
