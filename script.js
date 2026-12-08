
const canvas = document.getElementById("drawingCanvas");
const ctx = canvas.getContext("2d");

const colorPicker = document.getElementById("colorPicker");
const brushSize = document.getElementById("brushSize");
const colorValue = document.getElementById("colorValue");
const sizeValue = document.getElementById("sizeValue");

let currentTool = "freehand";
let currentColor = "#6750e8";
let currentSize = 5;
let isDrawing = false;
let startX = 0;
let startY = 0;
let snapshot = null;

let history = [];
let shapes = [];

const canvasWidth = 800;
const canvasHeight = 500;

// Set canvas resolution for crisp drawing
function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(
        canvas.width / canvasWidth, 0,
        0, canvas.height / canvasHeight,
        0, 0
    );

    redraw();
}

// Store drawing history
function saveHistory() {
    history.push(JSON.stringify(shapes));

    if (history.length > 50) {
        history.shift();
    }
}

// Draw all stored shapes
function redraw() {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    shapes.forEach(shape => {
        drawShape(shape);
    });
}

// Draw individual shapes
function drawShape(shape) {
    ctx.beginPath();
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = shape.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (shape.tool === "freehand") {
        if (!shape.points || shape.points.length === 0) return;

        ctx.moveTo(shape.points[0].x, shape.points[0].y);

        shape.points.forEach(point => {
            ctx.lineTo(point.x, point.y);
        });

        ctx.stroke();
    }

    else if (shape.tool === "line") {
        ctx.moveTo(shape.x1, shape.y1);
        ctx.lineTo(shape.x2, shape.y2);
        ctx.stroke();
    }

    else if (shape.tool === "rectangle") {
        ctx.strokeRect(
            shape.x1,
            shape.y1,
            shape.x2 - shape.x1,
            shape.y2 - shape.y1
        );
    }

    else if (shape.tool === "circle") {
        const radius = Math.hypot(
            shape.x2 - shape.x1,
            shape.y2 - shape.y1
        );

        ctx.arc(shape.x1, shape.y1, radius, 0, Math.PI * 2);
        ctx.stroke();
    }

    else if (shape.tool === "eraser") {
        if (!shape.points || shape.points.length === 0) return;

        ctx.save();
        ctx.globalCompositeOperation = "destination-out";

        ctx.moveTo(shape.points[0].x, shape.points[0].y);

        shape.points.forEach(point => {
            ctx.lineTo(point.x, point.y);
        });

        ctx.lineWidth = shape.size;
        ctx.stroke();
        ctx.restore();
    }
}

// Get correct mouse/touch position
function getPosition(event) {
    const rect = canvas.getBoundingClientRect();

    return {
        x: ((event.clientX - rect.left) / rect.width) * canvasWidth,
        y: ((event.clientY - rect.top) / rect.height) * canvasHeight
    };
}

// Select drawing tool
document.querySelectorAll(".tool").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".tool").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        currentTool = button.dataset.tool;

        canvas.style.cursor =
            currentTool === "eraser" ? "cell" : "crosshair";
    });
});

// Change drawing color
colorPicker.addEventListener("input", () => {
    currentColor = colorPicker.value;
    colorValue.textContent = currentColor.toUpperCase();
});

// Preset colors
document.querySelectorAll(".presets button").forEach(button => {
    button.addEventListener("click", () => {
        currentColor = button.dataset.color;
        colorPicker.value = currentColor;
        colorValue.textContent = currentColor.toUpperCase();
    });
});

// Change brush size
brushSize.addEventListener("input", () => {
    currentSize = Number(brushSize.value);
    sizeValue.textContent = currentSize + " px";
});

// Start drawing
canvas.addEventListener("pointerdown", event => {
    event.preventDefault();

    canvas.setPointerCapture(event.pointerId);

    const pos = getPosition(event);

    isDrawing = true;
    startX = pos.x;
    startY = pos.y;

    saveHistory();

    snapshot = [...shapes];

    if (currentTool === "freehand" ||
        currentTool === "eraser") {

        shapes.push({
            tool: currentTool,
            color: currentColor,
            size: currentSize,
            points: [pos]
        });
    }
});

// While drawing
canvas.addEventListener("pointermove", event => {
    if (!isDrawing) return;

    const pos = getPosition(event);

    if (currentTool === "freehand" ||
        currentTool === "eraser") {

        const lastShape = shapes[shapes.length - 1];
        lastShape.points.push(pos);
        redraw();
        return;
    }

    // Preview geometric shapes
    redraw();

    drawShape({
        tool: currentTool,
        color: currentColor,
        size: currentSize,
        x1: startX,
        y1: startY,
        x2: pos.x,
        y2: pos.y
    });
});

// Finish drawing
function stopDrawing(event) {
    if (!isDrawing) return;

    isDrawing = false;

    if (currentTool !== "freehand" &&
        currentTool !== "eraser") {

        const pos = getPosition(event);

        shapes.push({
            tool: currentTool,
            color: currentColor,
            size: currentSize,
            x1: startX,
            y1: startY,
            x2: pos.x,
            y2: pos.y
        });
    }

    redraw();
}

canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);

// Undo last drawing
document.getElementById("undoBtn").addEventListener("click", () => {
    if (history.length === 0) return;

    shapes = JSON.parse(history.pop());
    redraw();
});

// Clear canvas
document.getElementById("clearBtn").addEventListener("click", () => {
    if (shapes.length === 0) return;

    saveHistory();
    shapes = [];
    redraw();
});

// Download drawing
document.getElementById("downloadBtn").addEventListener("click", () => {
    const output = document.createElement("canvas");

    output.width = canvasWidth;
    output.height = canvasHeight;

    const outputCtx = output.getContext("2d");
    outputCtx.fillStyle = "#ffffff";
    outputCtx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Render drawing onto white background
    const originalCanvas = document.createElement("canvas");
    originalCanvas.width = canvasWidth;
    originalCanvas.height = canvasHeight;

    const originalCtx = originalCanvas.getContext("2d");

    shapes.forEach(shape => {
        originalCtx.beginPath();
        originalCtx.lineCap = "round";
        originalCtx.lineJoin = "round";
        originalCtx.lineWidth = shape.size;
        originalCtx.strokeStyle = shape.color;

        if (shape.tool === "freehand") {
            if (!shape.points.length) return;

            originalCtx.moveTo(
                shape.points[0].x,
                shape.points[0].y
            );

            shape.points.forEach(p => {
                originalCtx.lineTo(p.x, p.y);
            });

            originalCtx.stroke();
        }

        if (shape.tool === "line") {
            originalCtx.moveTo(shape.x1, shape.y1);
            originalCtx.lineTo(shape.x2, shape.y2);
            originalCtx.stroke();
        }

        if (shape.tool === "rectangle") {
            originalCtx.strokeRect(
                shape.x1, shape.y1,
                shape.x2 - shape.x1,
                shape.y2 - shape.y1
            );
        }

        if (shape.tool === "circle") {
            originalCtx.arc(
                shape.x1,
                shape.y1,
                Math.hypot(
                    shape.x2 - shape.x1,
                    shape.y2 - shape.y1
                ),
                0,
                Math.PI * 2
            );
            originalCtx.stroke();
        }

        if (shape.tool === "eraser") {
            originalCtx.save();
            originalCtx.globalCompositeOperation = "destination-out";
            originalCtx.moveTo(
                shape.points[0].x,
                shape.points[0].y
            );

            shape.points.forEach(p => {
                originalCtx.lineTo(p.x, p.y);
            });

            originalCtx.stroke();
            originalCtx.restore();
        }
    });

    outputCtx.drawImage(originalCanvas, 0, 0);

    const link = document.createElement("a");
    link.download = "my-drawing.png";
    link.href = output.toDataURL("image/png");
    link.click();
});

// Initial setup
setupCanvas();
