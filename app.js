const STORAGE_KEY = "metamed-metacards-progress-v1";

const form = document.querySelector("#plannerForm");
const emptyState = document.querySelector("#emptyState");
const overviewState = document.querySelector("#overviewState");
const progressState = document.querySelector("#progressState");
const warningState = document.querySelector("#warningState");
const copyButton = document.querySelector("#copyButton");
const recalculateButton = document.querySelector("#recalculateButton");
const exportButton = document.querySelector("#exportButton");
const importFile = document.querySelector("#importFile");
const tabButtons = document.querySelectorAll(".mode-tab");

const fields = {
  startDate: document.querySelector("#startDate"),
  endDate: document.querySelector("#endDate"),
  studyDaysPerWeek: document.querySelector("#studyDaysPerWeek"),
  completedCards: document.querySelector("#completedCards"),
  deckCount: document.querySelector("#deckCount"),
  totalCards: document.querySelector("#totalCards"),
};

const output = {
  paceLabel: document.querySelector("#paceLabel"),
  cardsPerStudyDay: document.querySelector("#cardsPerStudyDay"),
  cardsPerStudyDayHelper: document.querySelector("#cardsPerStudyDayHelper"),
  remainingCards: document.querySelector("#remainingCards"),
  studyDays: document.querySelector("#studyDays"),
  decksPerWeek: document.querySelector("#decksPerWeek"),
  areaList: document.querySelector("#areaList"),
  pendingDecks: document.querySelector("#pendingDecks"),
  pendingCards: document.querySelector("#pendingCards"),
  targetCards: document.querySelector("#targetCards"),
  progressDecksPerWeek: document.querySelector("#progressDecksPerWeek"),
  completedDeckCount: document.querySelector("#completedDeckCount"),
  completedCardsPercent: document.querySelector("#completedCardsPercent"),
  completedCardsText: document.querySelector("#completedCardsText"),
  completedCardsBar: document.querySelector("#completedCardsBar"),
  areaProgressList: document.querySelector("#areaProgressList"),
  deckSchedule: document.querySelector("#deckSchedule"),
  completedList: document.querySelector("#completedList"),
  completedPanel: document.querySelector("#completedPanel"),
  warningTitle: document.querySelector("#warningTitle"),
  warningText: document.querySelector("#warningText"),
};

const decks = METACARDS_DATA.decks;
let activeTab = "overview";
let latestPlan = null;
let latestSummary = "";
let progress = loadProgress();

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const numberFormatter = new Intl.NumberFormat("pt-BR");

function parseLocalDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toInputDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function daysBetween(start, end) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.floor((endUtc - startUtc) / millisecondsPerDay) + 1;
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return {
      completedDeckIds: Array.isArray(saved.completedDeckIds) ? saved.completedDeckIds : [],
      settings: saved.settings || {},
    };
  } catch {
    return { completedDeckIds: [], settings: {} };
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function savePlanSettings(settings) {
  progress.settings = {
    startDate: toInputDate(settings.startDate),
    endDate: toInputDate(settings.endDate),
    daysPerWeek: settings.daysPerWeek,
    completedCards: settings.completedCards,
    deckCount: settings.deckCount,
    totalCards: settings.totalCards,
  };
  saveProgress();
}

function saveCurrentFormSettings() {
  progress.settings = {
    startDate: fields.startDate.value,
    endDate: fields.endDate.value,
    daysPerWeek: Number(fields.studyDaysPerWeek.value),
    completedCards: Number(fields.completedCards.value),
    deckCount: Number(fields.deckCount.value),
    totalCards: Number(fields.totalCards.value),
  };
  saveProgress();
}

function getSelectedWeekdays(daysPerWeek) {
  const patterns = {
    1: [1],
    2: [1, 3],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 4, 5],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  };

  return patterns[daysPerWeek] || patterns[5];
}

function countStudyDays(startDate, endDate, daysPerWeek) {
  const selectedDays = getSelectedWeekdays(daysPerWeek);
  let count = 0;

  for (let date = new Date(startDate); date <= endDate; date = addDays(date, 1)) {
    if (selectedDays.includes(date.getDay())) {
      count += 1;
    }
  }

  return count;
}

function getStudyDateByIndex(startDate, daysPerWeek, index) {
  const selectedDays = getSelectedWeekdays(daysPerWeek);
  let date = new Date(startDate);
  let found = 0;

  while (!selectedDays.includes(date.getDay())) {
    date = addDays(date, 1);
  }

  while (found < index) {
    date = addDays(date, 1);
    if (selectedDays.includes(date.getDay())) {
      found += 1;
    }
  }

  return date;
}

function getAreaStats() {
  const stats = new Map();

  decks.forEach((deck) => {
    const current = stats.get(deck.area) || { area: deck.area, decks: 0, cards: 0 };
    current.decks += 1;
    current.cards += deck.cards;
    stats.set(deck.area, current);
  });

  return Array.from(stats.values()).sort((a, b) => b.cards - a.cards);
}

function classifyPace(cardsPerStudyDay) {
  if (cardsPerStudyDay <= 70) return "Ritmo leve";
  if (cardsPerStudyDay <= 120) return "Ritmo moderado";
  if (cardsPerStudyDay <= 180) return "Ritmo intenso";
  return "Ritmo muito pesado";
}

function showState(state) {
  emptyState.classList.toggle("hidden", state !== "empty");
  overviewState.classList.toggle("hidden", state !== "overview");
  progressState.classList.toggle("hidden", state !== "progress");
  warningState.classList.toggle("hidden", state !== "warning");
}

function showWarning(title, text) {
  showState("warning");
  output.warningTitle.textContent = title;
  output.warningText.textContent = text;
}

function buildDeckPlan(startDate, endDate, daysPerWeek, pendingDecks, targetCardsPerStudyDay) {
  const schedule = [];
  let accumulatedCards = 0;

  pendingDecks.forEach((deck) => {
    const startIndex = Math.floor(accumulatedCards / targetCardsPerStudyDay);
    const endIndex = Math.max(
      startIndex,
      Math.ceil((accumulatedCards + deck.cards) / targetCardsPerStudyDay) - 1
    );
    const studyDaysNeeded = endIndex - startIndex + 1;

    schedule.push({
      deck,
      startDate: getStudyDateByIndex(startDate, daysPerWeek, startIndex),
      endDate: getStudyDateByIndex(startDate, daysPerWeek, endIndex),
      startStudyDay: startIndex + 1,
      endStudyDay: endIndex + 1,
      studyDaysNeeded,
    });

    accumulatedCards += deck.cards;
  });

  return schedule;
}

function readPlanInputs() {
  const startDate = parseLocalDate(fields.startDate.value);
  const endDate = parseLocalDate(fields.endDate.value);
  const daysPerWeek = Number(fields.studyDaysPerWeek.value);
  const completedCards = Number(fields.completedCards.value);
  const deckCount = Number(fields.deckCount.value);
  const totalCards = Number(fields.totalCards.value);

  return { startDate, endDate, daysPerWeek, completedCards, deckCount, totalCards };
}

function calculatePlan(options = {}) {
  const { startDate, endDate, daysPerWeek, completedCards, deckCount, totalCards } = readPlanInputs();
  const effectiveStart = options.fromToday ? new Date() : startDate;
  const normalizedStart = parseLocalDate(toInputDate(effectiveStart));

  if (options.fromToday) {
    fields.startDate.value = toInputDate(normalizedStart);
  }

  if (endDate < normalizedStart) {
    showWarning(
      "A data-meta precisa vir depois do inicio.",
      "Escolha uma data futura para terminar os cards novos."
    );
    return null;
  }

  if (daysPerWeek < 1 || daysPerWeek > 7) {
    showWarning(
      "Escolha entre 1 e 7 dias por semana.",
      "A recomendacao MetaMed e estudar MetaCards pelo menos 5 vezes por semana."
    );
    return null;
  }

  if (completedCards >= totalCards) {
    showWarning(
      "Todos os cards ja foram concluidos.",
      "Nesse caso, use o periodo para revisao e manutencao no Brainscape."
    );
    return null;
  }

  savePlanSettings({
    startDate: normalizedStart,
    endDate,
    daysPerWeek,
    completedCards,
    deckCount,
    totalCards,
  });

  const totalCalendarDays = daysBetween(normalizedStart, endDate);
  const studyDays = countStudyDays(normalizedStart, endDate, daysPerWeek);

  if (studyDays <= 0) {
    showWarning(
      "Nao ha dias de estudo no intervalo.",
      "Aumente o prazo ou escolha mais dias por semana para estudar MetaCards."
    );
    return null;
  }

  const remainingCards = Math.max(0, totalCards - completedCards);
  const cardsPerStudyDay = Math.ceil(remainingCards / studyDays);
  const decksPerWeek = deckCount / Math.max(1, totalCalendarDays / 7);
  const completedIds = new Set(progress.completedDeckIds);
  const pendingDecks = decks.filter((deck) => !completedIds.has(deck.id));
  const completedDecks = decks.filter((deck) => completedIds.has(deck.id));
  const pendingCards = pendingDecks.reduce((sum, deck) => sum + deck.cards, 0);
  const completedDeckCards = completedDecks.reduce((sum, deck) => sum + deck.cards, 0);
  const totalTrackedCards = pendingCards + completedDeckCards;
  const completedCardsFromDecks = Math.min(totalCards, completedCards + completedDeckCards);
  const completedPercent = Math.min(100, Math.round((completedCardsFromDecks / totalCards) * 100));
  const targetCards = Math.max(1, Math.ceil(pendingCards / Math.max(1, studyDays)));
  const progressDecksPerWeek = pendingDecks.length / Math.max(1, totalCalendarDays / 7);
  const smartSchedule = buildDeckPlan(normalizedStart, endDate, daysPerWeek, pendingDecks, targetCards);

  latestPlan = {
    startDate: normalizedStart,
    endDate,
    daysPerWeek,
    completedCards,
    deckCount,
    totalCards,
    totalCalendarDays,
    studyDays,
    remainingCards,
    cardsPerStudyDay,
    decksPerWeek,
    pendingDecks,
    completedDecks,
    pendingCards,
    completedDeckCards,
    completedCardsFromDecks,
    totalTrackedCards,
    completedPercent,
    targetCards,
    progressDecksPerWeek,
    smartSchedule,
  };

  renderOverview(latestPlan);
  renderProgress(latestPlan);

  latestSummary = [
    "Plano MetaCards - MetaMed",
    `Inicio: ${dateFormatter.format(normalizedStart)}`,
    `Meta para terminar cards novos: ${dateFormatter.format(endDate)}`,
    `Dias por semana: ${daysPerWeek}`,
    `Cards restantes: ${numberFormatter.format(remainingCards)}`,
    `Dias reais de estudo: ${studyDays}`,
    `Meta: ${numberFormatter.format(cardsPerStudyDay)} cards novos por dia de estudo`,
    `Baralhos por semana: ${decksPerWeek.toFixed(1).replace(".", ",")}`,
  ].join("\n");

  showState(activeTab);
  return latestPlan;
}

function renderOverview(plan) {
  output.paceLabel.textContent = classifyPace(plan.cardsPerStudyDay);
  output.cardsPerStudyDay.textContent = numberFormatter.format(plan.cardsPerStudyDay);
  output.cardsPerStudyDayHelper.textContent = plan.daysPerWeek < 5 ? "cards/dia - abaixo da recomendacao de 5x/semana" : "cards/dia de estudo";
  output.remainingCards.textContent = numberFormatter.format(plan.remainingCards);
  output.studyDays.textContent = numberFormatter.format(plan.studyDays);
  output.decksPerWeek.textContent = plan.decksPerWeek.toFixed(1).replace(".", ",");

  const totalCards = decks.reduce((sum, deck) => sum + deck.cards, 0);
  output.areaList.innerHTML = "";

  getAreaStats().forEach((item) => {
    const percent = Math.round((item.cards / totalCards) * 100);
    const row = document.createElement("div");
    row.className = "area-row";
    row.innerHTML = `
      <div>
        <strong>${item.area}</strong>
        <span>${item.decks} baralhos · ${numberFormatter.format(item.cards)} cards</span>
      </div>
      <div class="area-meter" aria-label="${percent}% dos cards">
        <span style="width: ${percent}%"></span>
      </div>
      <b>${percent}%</b>
    `;
    output.areaList.appendChild(row);
  });
}

function renderProgress(plan) {
  output.pendingDecks.textContent = numberFormatter.format(plan.pendingDecks.length);
  output.pendingCards.textContent = numberFormatter.format(plan.pendingCards);
  output.targetCards.textContent = `${numberFormatter.format(plan.targetCards)} cards/dia`;
  output.progressDecksPerWeek.textContent = plan.progressDecksPerWeek.toFixed(1).replace(".", ",");
  output.completedDeckCount.textContent = numberFormatter.format(plan.completedDecks.length);
  output.completedCardsPercent.textContent = `${plan.completedPercent}%`;
  output.completedCardsText.textContent = `${numberFormatter.format(plan.completedCardsFromDecks)} de ${numberFormatter.format(plan.totalCards)} cards`;
  output.completedCardsBar.style.width = `${plan.completedPercent}%`;
  output.deckSchedule.innerHTML = "";
  renderAreaProgress(plan);

  plan.smartSchedule.forEach((deckPlan) => {
    const deck = deckPlan.deck;
    const sameDate = toInputDate(deckPlan.startDate) === toInputDate(deckPlan.endDate);
    const dateText = sameDate
      ? dateFormatter.format(deckPlan.startDate)
      : `${dateFormatter.format(deckPlan.startDate)} ate ${dateFormatter.format(deckPlan.endDate)}`;
    const dayText = deckPlan.studyDaysNeeded === 1
      ? `1 dia de estudo`
      : `${deckPlan.studyDaysNeeded} dias de estudo`;

    const listItem = document.createElement("li");
    listItem.className = "schedule-day deck-plan-item";
    listItem.innerHTML = `
      <div class="day-heading">
        <div>
          <strong>Iniciar em ${dateFormatter.format(deckPlan.startDate)}</strong>
          <span>${dateText} · ${dayText} · ${numberFormatter.format(deck.cards)} cards</span>
        </div>
      </div>
      <div class="deck-items"></div>
    `;

    const deckItems = listItem.querySelector(".deck-items");
    const label = document.createElement("label");
    label.className = "deck-check";
    label.innerHTML = `
      <input type="checkbox" data-deck-id="${deck.id}">
      <span>
        <strong>${deck.name}</strong>
        <small>${deck.area} · comecar no dia de estudo ${deckPlan.startStudyDay}</small>
      </span>
    `;
    deckItems.appendChild(label);

    output.deckSchedule.appendChild(listItem);
  });

  output.deckSchedule.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const id = checkbox.dataset.deckId;
      const completedIds = new Set(progress.completedDeckIds);

      if (checkbox.checked) {
        completedIds.add(id);
      } else {
        completedIds.delete(id);
      }

      progress.completedDeckIds = Array.from(completedIds);
      saveProgress();
      calculatePlan();
    });
  });

  renderCompletedDecks(plan.completedDecks);
}

function renderAreaProgress(plan) {
  const completedIds = new Set(progress.completedDeckIds);
  const areaMap = new Map();

  decks.forEach((deck) => {
    const current = areaMap.get(deck.area) || {
      area: deck.area,
      totalDecks: 0,
      completedDecks: 0,
      totalCards: 0,
      completedCards: 0,
      decks: [],
    };

    const completed = completedIds.has(deck.id);
    current.totalDecks += 1;
    current.totalCards += deck.cards;
    current.completedDecks += completed ? 1 : 0;
    current.completedCards += completed ? deck.cards : 0;
    current.decks.push({ ...deck, completed });
    areaMap.set(deck.area, current);
  });

  output.areaProgressList.innerHTML = "";

  Array.from(areaMap.values())
    .sort((a, b) => b.totalCards - a.totalCards)
    .forEach((area) => {
      const percent = area.totalCards === 0 ? 0 : Math.round((area.completedCards / area.totalCards) * 100);
      const details = document.createElement("details");
      details.className = "area-progress";
      details.innerHTML = `
        <summary>
          <div>
            <strong>${area.area}</strong>
            <span>${area.completedDecks}/${area.totalDecks} baralhos · ${numberFormatter.format(area.completedCards)}/${numberFormatter.format(area.totalCards)} cards</span>
          </div>
          <b>${percent}%</b>
        </summary>
        <div class="area-meter large"><span style="width: ${percent}%"></span></div>
        <div class="area-deck-list"></div>
      `;

      const list = details.querySelector(".area-deck-list");
      area.decks.forEach((deck) => {
        const row = document.createElement("div");
        row.className = `area-deck-row ${deck.completed ? "done" : ""}`;
        row.innerHTML = `
          <span>${deck.name}</span>
          <strong>${deck.completed ? "Concluido" : "Pendente"} · ${deck.cards} cards</strong>
        `;
        list.appendChild(row);
      });

      output.areaProgressList.appendChild(details);
    });
}

function renderCompletedDecks(completedDecks) {
  output.completedList.innerHTML = "";
  output.completedPanel.classList.toggle("hidden", completedDecks.length === 0);

  completedDecks.forEach((deck) => {
    const row = document.createElement("label");
    row.className = "deck-check completed-check";
    row.innerHTML = `
      <input type="checkbox" data-deck-id="${deck.id}" checked>
      <span>
        <strong>${deck.name}</strong>
        <small>${deck.area} · ${deck.cards} cards · concluido</small>
      </span>
    `;

    row.querySelector("input").addEventListener("change", () => {
      progress.completedDeckIds = progress.completedDeckIds.filter((id) => id !== deck.id);
      saveProgress();
      calculatePlan();
    });

    output.completedList.appendChild(row);
  });
}

function switchTab(tabName) {
  activeTab = tabName;
  tabButtons.forEach((button) => {
    const selected = button.dataset.tab === tabName;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-selected", String(selected));
  });

  if (latestPlan) {
    showState(tabName);
  }
}

function setInitialValues() {
  const today = new Date();
  const settings = progress.settings || {};

  fields.startDate.value = settings.startDate || toInputDate(today);
  fields.endDate.value = settings.endDate || toInputDate(addDays(today, 90));
  fields.studyDaysPerWeek.value = settings.daysPerWeek || 5;
  fields.completedCards.value = settings.completedCards ?? 0;
  fields.deckCount.value = settings.deckCount || METACARDS_DATA.defaultDeckCount;
  fields.totalCards.value = settings.totalCards || METACARDS_DATA.defaultCardCount;
}

Object.values(fields).forEach((field) => {
  field.addEventListener("change", saveCurrentFormSettings);
  field.addEventListener("input", saveCurrentFormSettings);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculatePlan();
});

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    switchTab(button.dataset.tab);
    if (!latestPlan) {
      calculatePlan();
    }
  });
});

copyButton.addEventListener("click", async () => {
  if (!latestSummary) return;

  try {
    await navigator.clipboard.writeText(latestSummary);
    copyButton.textContent = "Resumo copiado";
    window.setTimeout(() => {
      copyButton.textContent = "Copiar resumo";
    }, 1800);
  } catch {
    copyButton.textContent = "Copie pela tela";
  }
});

recalculateButton.addEventListener("click", () => {
  calculatePlan({ fromToday: true });
});

exportButton.addEventListener("click", () => {
  const payload = {
    exportedAt: new Date().toISOString(),
    progress,
    plan: latestPlan
      ? {
          startDate: toInputDate(latestPlan.startDate),
          endDate: toInputDate(latestPlan.endDate),
          daysPerWeek: latestPlan.daysPerWeek,
          completedCards: latestPlan.completedCards,
          deckCount: latestPlan.deckCount,
          totalCards: latestPlan.totalCards,
        }
      : null,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "progresso-metacards.json";
  link.click();
  URL.revokeObjectURL(url);
});

importFile.addEventListener("change", async () => {
  const file = importFile.files?.[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());
    if (!Array.isArray(imported.progress?.completedDeckIds)) {
      throw new Error("invalid");
    }
    progress = {
      completedDeckIds: imported.progress.completedDeckIds,
      settings: imported.progress.settings || imported.plan || {},
    };
    saveProgress();
    setInitialValues();
    calculatePlan();
  } catch {
    showWarning("Nao foi possivel importar.", "Confira se o arquivo e um progresso exportado por este app.");
  } finally {
    importFile.value = "";
  }
});

setInitialValues();
