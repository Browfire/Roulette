/*!
 * Ruleta de colores
 * Autor: Luis Aguirre
 * LinkedIn: https://www.linkedin.com/in/abluis
 * Co-autor: GitHub Copilot + Claude Opus 4.7
 */

const itemsInput = document.getElementById("itemsInput");
const spinBtn = document.getElementById("spinBtn");
const clearBtn = document.getElementById("clearBtn");
const helperText = document.getElementById("helperText");
const wheel = document.getElementById("wheel");
const labelsLayer = document.getElementById("labelsLayer");
const resultText = document.getElementById("resultText");

const MIN_ITEMS = 2;
const MAX_ITEMS = 60;

let items = [];
let isSpinning = false;
let currentRotation = 0;
let autoLoadTimer = null;

/** Convierte el texto del input en una lista de elementos limpios y acotada al máximo permitido. */
function parseItems(rawText) {
  return rawText
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

const WHEEL_PALETTE = [
  "#6366f1", // indigo
  "#ec4899", // pink
  "#38bdf8", // cyan
  "#f5b342", // amber
  "#a855f7", // violet
  "#ff8a5b", // peach
  "#22c5a8", // teal
  "#f472b6", // rose
  "#4f46e5", // deeper indigo
  "#fb7185", // coral
  "#0ea5e9", // sky
  "#facc15", // yellow
];

/** Devuelve el color de la paleta correspondiente al índice del segmento. */
function colorForIndex(index) {
  return WHEEL_PALETTE[index % WHEEL_PALETTE.length];
}

/** Genera el `conic-gradient` con un sector por cada elemento de la ruleta. */
function getGradientForItems(allItems) {
  const count = allItems.length;
  const slice = 360 / count;
  const stops = allItems.map((_, idx) => {
    const start = (slice * idx).toFixed(3);
    const end = (slice * (idx + 1)).toFixed(3);
    return `${colorForIndex(idx)} ${start}deg ${end}deg`;
  });

  return `conic-gradient(from 0deg, ${stops.join(", ")})`;
}

/** Crea las etiquetas radiales de cada elemento posicionadas dentro de su segmento. */
function buildLabels(allItems) {
  labelsLayer.innerHTML = "";
  const slice = 360 / allItems.length;
  const wheelSize = wheel.clientWidth || 360;
  const center = wheelSize / 2;
  const outerRadius = wheelSize * 0.45;
  const innerRadius = wheelSize * 0.17;
  const labelWidth = Math.max(46, Math.round(outerRadius - innerRadius));

  allItems.forEach((item, idx) => {
    const mid = slice * idx + slice / 2;
    const theta = ((mid - 90) * Math.PI) / 180;
    const x = center + Math.cos(theta) * outerRadius;
    const y = center + Math.sin(theta) * outerRadius;

    const label = document.createElement("span");
    label.className = "wheel-label";
    label.textContent = item;
    label.style.width = `${labelWidth}px`;
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;
    label.style.transform = `translateY(-50%) rotate(${mid + 90}deg)`;
    labelsLayer.appendChild(label);
  });
}

/** Actualiza el texto de ayuda mostrado al usuario; opcionalmente como mensaje de error. */
function setHelperMessage(message, isError = false) {
  helperText.textContent = message;
  helperText.style.color = isError ? "#b91c1c" : "#334155";
}

/** Habilita o deshabilita el botón Girar según haya elementos suficientes y no se esté girando. */
function enableSpinIfPossible() {
  spinBtn.disabled = items.length < MIN_ITEMS || isSpinning;
}

/** Redibuja la ruleta: fondo de segmentos, etiquetas y mensaje de estado. */
function renderWheel() {
  if (items.length < MIN_ITEMS) {
    wheel.style.background = "conic-gradient(from 0deg, #dbeafe 0deg 180deg, #bfdbfe 180deg 360deg)";
    labelsLayer.innerHTML = "";
    setHelperMessage("Agrega al menos 2 elementos para girar.");
    enableSpinIfPossible();
    return;
  }

  wheel.style.background = getGradientForItems(items);
  buildLabels(items);
  setHelperMessage(`Ruleta lista con ${items.length} elementos.`);
  enableSpinIfPossible();
}

/** Lee el input del usuario, sincroniza la lista interna y refresca la ruleta. */
function loadItemsFromInput() {
  const parsed = parseItems(itemsInput.value);
  items = parsed;

  if (!items.length) {
    resultText.textContent = "Aún no hay selección";
    setHelperMessage("No se detectaron elementos. Escribe al menos 2.", true);
  }

  if (parsed.length === MAX_ITEMS) {
    setHelperMessage(`Se aplicó el máximo de ${MAX_ITEMS} elementos.`);
  }

  renderWheel();
}

/** Devuelve un índice aleatorio uniforme en [0, length) usando crypto y rechazo de sesgo por módulo. */
function randomIndex(length) {
  if (length <= 0) {
    return -1;
  }

  const randomValues = new Uint32Array(1);
  const maxUnbiased = Math.floor(0x100000000 / length) * length;
  let value = 0;

  do {
    crypto.getRandomValues(randomValues);
    value = randomValues[0];
  } while (value >= maxUnbiased);

  return value % length;
}

/** Ejecuta el giro: calcula el ganador, anima la rotación y publica el resultado al finalizar. */
function spinWheel() {
  if (isSpinning || items.length < MIN_ITEMS) {
    return;
  }

  isSpinning = true;
  enableSpinIfPossible();
  wheel.classList.add("spinning");

  const winnerIndex = randomIndex(items.length);
  const slice = 360 / items.length;
  const winnerCenter = winnerIndex * slice + slice / 2;

  const normalizedCurrent = ((currentRotation % 360) + 360) % 360;
  const targetOffset = (360 - winnerCenter - normalizedCurrent + 360) % 360;
  const extraSpins = 6 + randomIndex(4);

  currentRotation += extraSpins * 360 + targetOffset;

  const durationMs = 4200;
  wheel.style.transition = `transform ${durationMs}ms cubic-bezier(0.15, 0.85, 0.15, 1)`;
  wheel.style.transform = `rotate(${currentRotation}deg)`;

  const onSpinEnd = () => {
    wheel.removeEventListener("transitionend", onSpinEnd);
    wheel.classList.remove("spinning");
    isSpinning = false;
    enableSpinIfPossible();

    const winner = items[winnerIndex];
    resultText.textContent = winner;
    setHelperMessage(`Elemento seleccionado: ${winner}`);
  };

  wheel.addEventListener("transitionend", onSpinEnd, { once: true });
}

/** Restablece el estado: limpia input, lista, resultado y rotación de la ruleta. */
function clearAll() {
  if (isSpinning) {
    return;
  }

  itemsInput.value = "";
  items = [];
  resultText.textContent = "Aún no hay selección";
  currentRotation = 0;
  wheel.style.transition = "none";
  wheel.style.transform = "rotate(0deg)";
  renderWheel();
}

spinBtn.addEventListener("click", spinWheel);
clearBtn.addEventListener("click", clearAll);

itemsInput.addEventListener("input", () => {
  if (autoLoadTimer) {
    clearTimeout(autoLoadTimer);
  }

  autoLoadTimer = setTimeout(loadItemsFromInput, 120);
});

itemsInput.addEventListener("paste", () => {
  if (autoLoadTimer) {
    clearTimeout(autoLoadTimer);
  }

  autoLoadTimer = setTimeout(loadItemsFromInput, 0);
});

itemsInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    loadItemsFromInput();
    spinWheel();
  }
});

window.addEventListener("resize", () => {
  if (!isSpinning) {
    renderWheel();
  }
});

renderWheel();

console.info(
  "%cRuleta de colores%c\npor Luis Aguirre — https://www.linkedin.com/in/abluis",
  "font-weight:700;font-size:14px;color:#6366f1;",
  "color:#475569;"
);
