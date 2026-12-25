const screens = [...document.querySelectorAll(".screen")];
const stepLabel = document.querySelector("#stepLabel");
const otpTimer = document.querySelector("#otpTimer");
let current = 0;
let otpCountdown = 38;
let otpInterval;
let onboardingInitialised = false; // refreshOnboarding() waits until the whole script has loaded

function updateOtpTimer() {
  if (!otpTimer) return;
  otpTimer.textContent = otpCountdown > 0 ? `${otpCountdown} seconds` : "now";
}

function startOtpCountdown() {
  if (!otpTimer || otpInterval) return;
  updateOtpTimer();
  otpInterval = setInterval(() => {
    otpCountdown = Math.max(0, otpCountdown - 1);
    updateOtpTimer();
    if (otpCountdown === 0) {
      clearInterval(otpInterval);
      otpInterval = undefined;
    }
  }, 1000);
}

// Onboarding progress: 4 segments. Login + OTP = 1, Profile = 2, Style = 3, Companions = 4.
const progressBar = document.querySelector("#progressBar");
const progressFill = document.querySelector("#progressFill");
const progressSteps = { 1: 1, 2: 1, 3: 2, 4: 3, 5: 4, 20: 4 }; // 20 = community commitment

function updateProgress() {
  if (!progressBar || !progressFill) return;
  const step = progressSteps[current];
  progressBar.hidden = !step;
  if (!step) return;
  // Within a step that has several sub-questions, fill the step's segment a little at a time.
  const steps = stepsOf(screens[current]);
  const index = Number(screens[current].dataset.substep || 0);
  const fraction = steps.length > 1 ? (index + 1) / steps.length : 1;
  const done = step - 1 + fraction;
  progressFill.style.width = `${(done / 4) * 100}%`;
  progressBar.setAttribute("aria-valuenow", done.toFixed(2));
}

function showScreen(index, enterAnimation) {
  const previous = current;
  current = Math.max(0, Math.min(index, screens.length - 1));
  screens.forEach((screen, i) => {
    screen.classList.toggle("active", i === current);
    screen.classList.remove("enter-from-right", "enter-from-bottom");
  });
  if (enterAnimation) {
    screens[current].classList.add(enterAnimation);
  } else if (previous === 0 && current === 1) {
    screens[current].classList.add("enter-from-right");
  }
  if (stepLabel) stepLabel.textContent = `${current + 1} / ${screens.length}`;
  updateProgress();
  document.querySelector("#statusBar")?.classList.toggle("light", screens[current].dataset.status === "light");
  closeDatePicker();
  if (screens[current].querySelector(".q-step")) setSubStep(screens[current], 0);
  updateProgress();
  if (current === 2) {
    document.querySelectorAll(".otp-grid input").forEach((input) => (input.value = ""));
    startOtpCountdown();
  }
  if (current === 11) initTripMap();
  if (current === 17) {
    const chat = document.querySelector("#chatScroll");
    if (chat) chat.scrollTop = chat.scrollHeight; // open a chat at its latest message
  }
  refreshOnboarding();
}

document.querySelector("[data-prev]")?.addEventListener("click", () => showScreen(current - 1));
document.querySelector("[data-next-global]")?.addEventListener("click", () => showScreen(current + 1));
// Screens with .q-step blocks show one question at a time; Continue moves through them before leaving the screen.
function stepsOf(screen) {
  return [...screen.querySelectorAll(".q-step")];
}

function setSubStep(screen, index) {
  const steps = stepsOf(screen);
  steps.forEach((step, i) => step.classList.toggle("active", i === index));
  screen.dataset.substep = index;
  const cta = screen.querySelector(".bottom-action");
  if (cta) {
    if (!cta.dataset.finalLabel) cta.dataset.finalLabel = cta.textContent.trim();
    cta.textContent = index === steps.length - 1 ? cta.dataset.finalLabel : "Continue";
  }
  if (screens[current] === screen) updateProgress();
  refreshOnboarding();
}

document.querySelectorAll(".screen").forEach((screen) => {
  if (screen.querySelector(".q-step")) setSubStep(screen, 0);
});

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    const screen = button.closest(".screen");
    const steps = screen ? stepsOf(screen) : [];
    const index = screen ? Number(screen.dataset.substep || 0) : 0;
    if (steps.length && index < steps.length - 1) {
      setSubStep(screen, index + 1);
      return;
    }
    const target = button.dataset.nextScreen;
    showScreen(target !== undefined ? Number(target) : current + 1);
  });
});

document.querySelectorAll(".chips button").forEach((button) => {
  button.addEventListener("click", () => button.classList.toggle("selected"));
});

document.querySelectorAll(".segment button, .field-select button").forEach((button) => {
  button.addEventListener("click", () => {
    const group = button.closest(".segment, .field-select");
    if (!group) return;
    group.querySelectorAll("button").forEach((option) => option.classList.remove("selected"));
    button.classList.add("selected");
  });
});

document.querySelectorAll(".otp-grid input").forEach((input, index, inputs) => {
  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "").slice(0, 1);
    if (input.value && inputs[index + 1]) inputs[index + 1].focus();
    const isOtpComplete = [...inputs].every((field) => field.value.length === 1);
    if (isOtpComplete) {
      setTimeout(() => showScreen(3), 180);
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Backspace" && !input.value && inputs[index - 1]) {
      inputs[index - 1].focus();
    }
  });
});

document.querySelectorAll(".range").forEach((range) => {
  const minInput = range.querySelector(".range-input-min");
  const maxInput = range.querySelector(".range-input-max");
  const minHandle = range.querySelector('[data-handle="min"]');
  const maxHandle = range.querySelector('[data-handle="max"]');
  const fill = range.querySelector(".range-fill");
  const labelTargetId = range.dataset.rangeLabelTarget;
  const label = labelTargetId
    ? document.getElementById(labelTargetId)
    : range.closest(".range-row")?.querySelector("[data-range-label]");
  if (!minInput || !maxInput || !minHandle || !maxHandle || !fill || !label) return;

  const min = Number(range.dataset.rangeMin);
  const max = Number(range.dataset.rangeMax);
  const prefix = range.dataset.rangePrefix || "";
  const handleSize = 20;

  function formatValue(value) {
    return prefix ? value.toLocaleString("en-IN") : String(value);
  }

  function setSliderValues(changedInput) {
    let low = Number(minInput.value);
    let high = Number(maxInput.value);

    if (low > high) {
      if (changedInput === minInput) {
        high = low;
        maxInput.value = String(high);
      } else {
        low = high;
        minInput.value = String(low);
      }
    }

    const lowPercent = ((low - min) / (max - min)) * 100;
    const highPercent = ((high - min) / (max - min)) * 100;
    const usableWidth = range.clientWidth - handleSize;
    const lowPx = (lowPercent / 100) * usableWidth;
    const highPx = (highPercent / 100) * usableWidth;

    minHandle.style.left = `${lowPx}px`;
    maxHandle.style.left = `${highPx}px`;
    fill.style.left = `${lowPx + handleSize / 2}px`;
    fill.style.width = `${Math.max(0, highPx - lowPx)}px`;
    label.textContent = `${prefix}${formatValue(low)}-${formatValue(high)}`;
  }

  minInput.addEventListener("input", () => setSliderValues(minInput));
  maxInput.addEventListener("input", () => setSliderValues(maxInput));
  setSliderValues();
});

const HEART_ICON_DEFAULT = "./assets/icons/Property_1_Default.svg";
const HEART_ICON_LIKED = "./assets/icons/Property_1_Variant2.svg";

document.querySelectorAll("[data-like-button]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const isLiked = button.getAttribute("aria-pressed") === "true";
    button.setAttribute("aria-pressed", String(!isLiked));
    const icon = button.querySelector("[data-heart-icon]");
    if (icon) icon.src = isLiked ? HEART_ICON_DEFAULT : HEART_ICON_LIKED;
  });
});

document.querySelectorAll("[data-goto]").forEach((el) => {
  el.addEventListener("click", () => showScreen(Number(el.dataset.goto)));
  if (el.getAttribute("role") === "button") {
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showScreen(Number(el.dataset.goto));
      }
    });
  }
});

const phone = document.querySelector(".phone");

function openTray(trayId) {
  document.querySelectorAll(".tray").forEach((tray) => tray.classList.remove("tray-active"));
  const targetTray = document.querySelector(`#${trayId || "trayDharamshala"}`);
  targetTray?.classList.add("tray-active");
  phone.classList.add("tray-open");
}

function closeTray() {
  phone.classList.remove("tray-open");
  document.querySelectorAll(".tray").forEach((tray) => tray.classList.remove("tray-active"));
}

document.querySelectorAll("[data-open-tray]").forEach((card) => {
  card.addEventListener("click", () => openTray(card.dataset.openTray));
});
document.querySelector("[data-tray-overlay]")?.addEventListener("click", closeTray);
document.querySelectorAll("[data-tray-handle]").forEach((handle) => {
  handle.addEventListener("click", closeTray);
});

document.querySelector("[data-dismiss-verify-card]")?.addEventListener("click", () => {
  const verifyCard = document.querySelector("#verifyCard");
  if (!verifyCard) return;
  verifyCard.style.overflow = "hidden";
  verifyCard.style.maxHeight = `${verifyCard.scrollHeight}px`;
  requestAnimationFrame(() => {
    verifyCard.style.transition = "max-height 220ms ease, opacity 220ms ease, margin-bottom 220ms ease";
    verifyCard.style.maxHeight = "0px";
    verifyCard.style.opacity = "0";
    verifyCard.style.marginBottom = "0px";
  });
  verifyCard.addEventListener("transitionend", () => verifyCard.remove(), { once: true });
});

// ---------- Horizontal card row scrolling (mouse drag + wheel) ----------

document.querySelectorAll(".hscroll").forEach((row) => {
  let isDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  let moved = false;

  row.addEventListener("mousedown", (event) => {
    isDown = true;
    moved = false;
    row.classList.add("dragging");
    startX = event.pageX;
    startScrollLeft = row.scrollLeft;
  });

  window.addEventListener("mouseup", () => {
    if (!isDown) return;
    isDown = false;
    row.classList.remove("dragging");
  });

  row.addEventListener("mouseleave", () => {
    isDown = false;
    row.classList.remove("dragging");
  });

  row.addEventListener("mousemove", (event) => {
    if (!isDown) return;
    const delta = event.pageX - startX;
    if (Math.abs(delta) > 3) moved = true;
    row.scrollLeft = startScrollLeft - delta;
  });

  // Prevent the click on a card from firing right after a drag
  row.addEventListener(
    "click",
    (event) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );

  row.addEventListener(
    "wheel",
    (event) => {
      if (row.scrollWidth <= row.clientWidth) return;
      row.scrollLeft += event.deltaY !== 0 ? event.deltaY : event.deltaX;
      event.preventDefault();
    },
    { passive: false }
  );
});

const splashVideo = document.querySelector("#splashVideo");

if (splashVideo) {
  const tryPlay = () => {
    const playPromise = splashVideo.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Autoplay blocked (common in sandboxed preview environments) —
        // fall back to playing on the first tap anywhere on the splash screen.
        const splashScreen = splashVideo.closest(".splash");
        const resumeOnTap = () => {
          splashVideo.play().catch(() => {});
        };
        splashScreen?.addEventListener("click", resumeOnTap, { once: true });
      });
    }
  };

  if (splashVideo.readyState >= 2) {
    tryPlay();
  } else {
    splashVideo.addEventListener("loadeddata", tryPlay, { once: true });
  }

  splashVideo.addEventListener("ended", () => {
    if (current === 0) showScreen(1);
  });
}

setTimeout(() => {
  if (current === 0) showScreen(1);
}, 2500);

// ---------- Birthdate field ----------

const birthdateInput = document.querySelector("#birthdateInput");
const birthdateError = document.querySelector("#birthdateError");

function formatBirthdate(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  let out = day;
  if (digits.length > 2) out += `/${month}`;
  if (digits.length > 4) out += `/${year}`;
  return out;
}

function validateBirthdate(value) {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (day < 1 || day > 31) return false;
  if (month < 1 || month > 12) return false;
  if (year <= 1950 || year >= 2026) return false;
  const daysInMonth = new Date(year, month, 0).getDate();
  if (day > daysInMonth) return false;
  return true;
}

if (birthdateInput) {
  birthdateInput.addEventListener("input", () => {
    const cursorWasAtEnd = birthdateInput.selectionEnd === birthdateInput.value.length;
    birthdateInput.value = formatBirthdate(birthdateInput.value);
    if (cursorWasAtEnd) {
      birthdateInput.selectionStart = birthdateInput.selectionEnd = birthdateInput.value.length;
    }
    birthdateInput.classList.remove("invalid");
    birthdateError.hidden = true;
    birthdateError.classList.remove("error");
  });

  birthdateInput.addEventListener("blur", () => {
    if (!birthdateInput.value) return;
    const isValid = validateBirthdate(birthdateInput.value);
    birthdateInput.classList.toggle("invalid", !isValid);
    birthdateError.hidden = isValid;
    birthdateError.classList.toggle("error", !isValid);
  });
}

// ---------- Language preference autocomplete ----------

const LANGUAGES = [
  "English", "Hindi", "Spanish", "French", "German", "Italian", "Portuguese",
  "Mandarin", "Japanese", "Korean", "Arabic", "Russian", "Bengali", "Punjabi",
  "Tamil", "Telugu", "Marathi", "Gujarati", "Kannada", "Malayalam", "Urdu",
  "Dutch", "Swedish", "Turkish", "Vietnamese", "Thai", "Indonesian", "Polish",
  "Greek", "Hebrew",
];

const langField = document.querySelector("#langField");
const langInput = document.querySelector("#langInput");
const langChips = document.querySelector("#langChips");
const langSuggestions = document.querySelector("#langSuggestions");
const selectedLanguages = [];

function renderChips() {
  langChips.innerHTML = "";
  selectedLanguages.forEach((language) => {
    const chip = document.createElement("span");
    chip.className = "lang-chip";
    chip.innerHTML = `<span>${language}</span>`;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "lang-chip-remove";
    removeButton.setAttribute("aria-label", `Remove ${language}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const index = selectedLanguages.indexOf(language);
      if (index > -1) selectedLanguages.splice(index, 1);
      renderChips();
    });
    chip.appendChild(removeButton);
    langChips.appendChild(chip);
  });
}

function renderSuggestions() {
  const query = langInput.value.trim().toLowerCase();
  langSuggestions.innerHTML = "";

  if (!query) {
    langSuggestions.hidden = true;
    return;
  }

  const matches = LANGUAGES.filter(
    (language) =>
      language.toLowerCase().includes(query) && !selectedLanguages.includes(language)
  ).slice(0, 6);

  if (matches.length === 0) {
    const empty = document.createElement("li");
    empty.className = "lang-empty";
    empty.textContent = "No matching languages";
    langSuggestions.appendChild(empty);
    langSuggestions.hidden = false;
    return;
  }

  matches.forEach((language) => {
    const item = document.createElement("li");
    item.textContent = language;
    item.addEventListener("click", () => {
      selectedLanguages.push(language);
      renderChips();
      langInput.value = "";
      langSuggestions.hidden = true;
      langInput.focus();
    });
    langSuggestions.appendChild(item);
  });

  langSuggestions.hidden = false;
}

if (langInput) {
  langInput.addEventListener("input", renderSuggestions);
  langInput.addEventListener("focus", renderSuggestions);

  document.addEventListener("click", (event) => {
    if (!langField.contains(event.target)) {
      langSuggestions.hidden = true;
    }
  });

  langInput.addEventListener("keydown", (event) => {
    if (event.key === "Backspace" && !langInput.value && selectedLanguages.length) {
      selectedLanguages.pop();
      renderChips();
    }
  });
}

// ---------- Filters travel-style chips ----------

document.querySelectorAll(".chip-outline").forEach((button) => {
  button.addEventListener("click", () => button.classList.toggle("selected"));
});

// ---------- Filters calendar ----------

const calendarToggle = document.querySelector("#calendarToggle");
const calendarChevron = document.querySelector("#calendarChevron");
const filtersCalendar = document.querySelector("#filtersCalendar");
const calendarMonthLabel = document.querySelector("#calendarMonthLabel");
const calendarGrid = document.querySelector("#calendarGrid");
const calendarPrev = document.querySelector("#calendarPrev");
const calendarNext = document.querySelector("#calendarNext");

if (calendarToggle && filtersCalendar) {
  let viewYear = 2026;
  let viewMonth = 7; // August (0-indexed)
  let rangeStart = new Date(2026, 7, 11);
  let rangeEnd = new Date(2026, 7, 15);

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  function sameDay(a, b) {
    return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function renderCalendar() {
    calendarMonthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    calendarGrid.innerHTML = "";

    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert Sunday=0..Saturday=6 to Monday-first index
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let i = 0; i < leadingBlanks; i += 1) {
      const blank = document.createElement("button");
      blank.className = "calendar-day";
      blank.disabled = true;
      calendarGrid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const cellDate = new Date(viewYear, viewMonth, day);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "calendar-day";
      cell.textContent = String(day);

      if (rangeStart && rangeEnd && cellDate > rangeStart && cellDate < rangeEnd) {
        cell.classList.add("in-range");
      }
      if (sameDay(cellDate, rangeStart)) cell.classList.add("range-start");
      if (sameDay(cellDate, rangeEnd)) cell.classList.add("range-end");

      cell.addEventListener("click", () => {
        if (!rangeStart || (rangeStart && rangeEnd)) {
          rangeStart = cellDate;
          rangeEnd = null;
        } else if (cellDate < rangeStart) {
          rangeEnd = rangeStart;
          rangeStart = cellDate;
        } else {
          rangeEnd = cellDate;
        }
        renderCalendar();
      });

      calendarGrid.appendChild(cell);
    }
  }

  calendarToggle.addEventListener("click", () => {
    const isHidden = filtersCalendar.hidden;
    filtersCalendar.hidden = !isHidden;
    calendarChevron.classList.toggle("expanded", isHidden);
    if (isHidden) renderCalendar();
  });

  calendarPrev?.addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  calendarNext?.addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });
}

// ---------- Search screen ----------

const LOCATION_SUGGESTIONS = [
  "Jaipur, Rajasthan",
  "Jagatpura, Rajasthan",
  "Jaisalmer, Rajasthan",
  "Vaishali Nagar",
  "Goa",
  "Udupi, Karnataka",
  "Dharamshala, Himachal",
  "Leh, Ladakh",
  "Nainital, Uttarakhand",
  "Agra, Uttar Pradesh",
  "Mussoorie, Uttarakhand",
];

const MAP_PIN_ICON = "./assets/icons/li_map-pin.svg";
const openSearchScreenBtn = document.querySelector("#openSearchScreen");
const locationSearchInput = document.querySelector("#locationSearchInput");
const searchSuggestions = document.querySelector("#searchSuggestions");

function renderSearchSuggestions(query) {
  if (!searchSuggestions) return;
  searchSuggestions.innerHTML = "";

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? LOCATION_SUGGESTIONS.filter((place) => place.toLowerCase().includes(trimmed))
    : LOCATION_SUGGESTIONS;

  if (matches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "search-empty";
    empty.textContent = "No matching places";
    searchSuggestions.appendChild(empty);
    return;
  }

  matches.forEach((place) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-suggestion";
    button.innerHTML = `<img src="${MAP_PIN_ICON}" alt="" />${place}`;
    button.addEventListener("click", () => showScreen(7));
    searchSuggestions.appendChild(button);
  });
}

openSearchScreenBtn?.addEventListener("click", () => {
  showScreen(8, "enter-from-bottom");
  if (locationSearchInput) {
    locationSearchInput.value = "";
    renderSearchSuggestions("");
    setTimeout(() => locationSearchInput.focus(), 380);
  }
});

locationSearchInput?.addEventListener("input", () => {
  renderSearchSuggestions(locationSearchInput.value);
});

// ---------- Profile screen accordion ----------

document.querySelectorAll(".profile-pencil-icon").forEach((pencil) => {
  pencil.addEventListener("click", (event) => event.stopPropagation());
});

document.querySelectorAll(".profile-card-head").forEach((head) => {
  head.style.cursor = "pointer";
  head.addEventListener("click", () => {
    const card = head.closest(".profile-card");
    card?.classList.toggle("collapsed");
  });
});

// ---------- Identity Verification screen ----------

const VERIFY_SCREEN_INDEX = 10;
let verifyReturnScreen = 6;

document
  .querySelectorAll(".verify-cta, .tray-verify-btn, .profile-verify-pill")
  .forEach((button) => {
    button.addEventListener("click", () => {
      verifyReturnScreen = current;
      closeTray();
      resetVerifyScreen();
      showScreen(VERIFY_SCREEN_INDEX, "enter-from-bottom");
    });
  });

document.querySelector("#verifyBackBtn")?.addEventListener("click", () => {
  showScreen(verifyReturnScreen);
});

// ---------- Identity Verification: simulated file upload ----------

const verifyFilePreview = document.querySelector("#verifyFilePreview");
const verifyCameraBtn = document.querySelector("#verifyCameraBtn");
const verifyUploadBtn = document.querySelector("#verifyUploadBtn");
const verifySubmitBtn = document.querySelector("#verifySubmitBtn");

function markFileUploaded() {
  if (verifyFilePreview) verifyFilePreview.hidden = false;
  if (verifyCameraBtn) verifyCameraBtn.querySelector("span").textContent = "Take another picture";
  if (verifyUploadBtn) verifyUploadBtn.querySelector("span").textContent = "Upload different file";
  if (verifySubmitBtn) verifySubmitBtn.hidden = false;
}

function resetVerifyScreen() {
  if (verifyFilePreview) verifyFilePreview.hidden = true;
  if (verifyCameraBtn) verifyCameraBtn.querySelector("span").textContent = "Take a picture";
  if (verifyUploadBtn) verifyUploadBtn.querySelector("span").textContent = "Upload from device";
  if (verifySubmitBtn) verifySubmitBtn.hidden = true;
}

verifyCameraBtn?.addEventListener("click", markFileUploaded);
verifyUploadBtn?.addEventListener("click", markFileUploaded);

verifySubmitBtn?.addEventListener("click", () => {
  document.querySelectorAll(".profile-verify-pill").forEach((pill) => {
    pill.hidden = true;
  });
  document.querySelectorAll(".profile-verify-complete").forEach((complete) => {
    complete.hidden = false;
  });
  showScreen(verifyReturnScreen);
});

// ---------- Create Trip: date calendar (step 2) ----------

const tripCalendarMonthLabel = document.querySelector("#tripCalendarMonthLabel");
const tripCalendarGrid = document.querySelector("#tripCalendarGrid");
const tripCalendarPrev = document.querySelector("#tripCalendarPrev");
const tripCalendarNext = document.querySelector("#tripCalendarNext");

if (tripCalendarGrid) {
  let tripViewYear = 2026;
  let tripViewMonth = 6; // July (0-indexed)
  let tripRangeStart = null;
  let tripRangeEnd = null;

  const MONTH_NAMES_TRIP = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  function tripSameDay(a, b) {
    return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function renderTripCalendar() {
    tripCalendarMonthLabel.textContent = `${MONTH_NAMES_TRIP[tripViewMonth]} ${tripViewYear}`;
    tripCalendarGrid.innerHTML = "";

    const firstOfMonth = new Date(tripViewYear, tripViewMonth, 1);
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(tripViewYear, tripViewMonth + 1, 0).getDate();

    for (let i = 0; i < leadingBlanks; i += 1) {
      const blank = document.createElement("button");
      blank.className = "calendar-day";
      blank.disabled = true;
      tripCalendarGrid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const cellDate = new Date(tripViewYear, tripViewMonth, day);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "calendar-day";
      cell.textContent = String(day);

      if (tripRangeStart && tripRangeEnd && cellDate > tripRangeStart && cellDate < tripRangeEnd) {
        cell.classList.add("in-range");
      }
      if (tripSameDay(cellDate, tripRangeStart)) cell.classList.add("range-start");
      if (tripSameDay(cellDate, tripRangeEnd)) cell.classList.add("range-end");

      cell.addEventListener("click", () => {
        if (!tripRangeStart || (tripRangeStart && tripRangeEnd)) {
          tripRangeStart = cellDate;
          tripRangeEnd = null;
        } else if (cellDate < tripRangeStart) {
          tripRangeEnd = tripRangeStart;
          tripRangeStart = cellDate;
        } else {
          tripRangeEnd = cellDate;
        }
        renderTripCalendar();
      });

      tripCalendarGrid.appendChild(cell);
    }
  }

  tripCalendarPrev?.addEventListener("click", () => {
    tripViewMonth -= 1;
    if (tripViewMonth < 0) {
      tripViewMonth = 11;
      tripViewYear -= 1;
    }
    renderTripCalendar();
  });

  tripCalendarNext?.addEventListener("click", () => {
    tripViewMonth += 1;
    if (tripViewMonth > 11) {
      tripViewMonth = 0;
      tripViewYear += 1;
    }
    renderTripCalendar();
  });

  renderTripCalendar();
}

// ---------- Create Trip: single-value slider (step 3) ----------

document.querySelectorAll(".single-range").forEach((slider) => {
  const input = slider.querySelector(".range-input");
  const handle = slider.querySelector('[data-handle="single"]');
  const fill = slider.querySelector(".single-range-fill");
  const targetId = slider.dataset.singleRangeTarget;
  const label = targetId ? document.getElementById(targetId) : null;
  if (!input || !handle || !fill) return;

  const min = Number(slider.dataset.singleRangeMin);
  const max = Number(slider.dataset.singleRangeMax);
  const handleSize = 20;

  function updateSingleRange() {
    const value = Number(input.value);
    const percent = ((value - min) / (max - min)) * 100;
    const usableWidth = slider.clientWidth - handleSize;
    const px = (percent / 100) * usableWidth;

    handle.style.left = `${px}px`;
    fill.style.width = `${px + handleSize / 2}px`;
    if (label) label.textContent = String(value);
  }

  input.addEventListener("input", updateSingleRange);
  updateSingleRange();
});

// ---------- Messages screen tabs ----------

document.querySelectorAll(".messages-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const targetPanel = tab.dataset.messagesTab;

    document.querySelectorAll(".messages-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    document.querySelectorAll(".messages-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.messagesPanel === targetPanel);
    });
  });
});

// ---------- Sent Requests: flip card ----------

const requestFlipInner = document.querySelector("#requestFlipInner");

document.querySelectorAll(".messages-flip-card").forEach((card) => {
  const faces = card.querySelectorAll(".messages-flip-face");
  const tallest = Math.max(...Array.from(faces).map((face) => face.scrollHeight));
  if (tallest > 0) card.style.height = `${tallest}px`;
});

document.querySelectorAll("[data-flip-request]").forEach((button) => {
  button.addEventListener("click", () => {
    requestFlipInner?.classList.toggle("flipped");
  });
});

// ---------- Voting: faces hop to what they voted for ----------

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Animates a face from where it was (a DOMRect) to where it is now, in an arc with a soft landing.
function hopFrom(face, from) {
  if (reduceMotion.matches || !face.animate) return Promise.resolve();
  const phone = face.closest(".phone");
  const scale = phone ? phone.getBoundingClientRect().width / phone.offsetWidth || 1 : 1; // the phone can be shown smaller
  const to = face.getBoundingClientRect();
  const dx = (from.left + from.width / 2 - to.left - to.width / 2) / scale;
  const dy = (from.top + from.height / 2 - to.top - to.height / 2) / scale;
  return face
    .animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(1.1, 0.8)`, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        {
          transform: `translate(${dx * 0.45}px, ${Math.min(dy, 0) - 40 + dy * 0.1}px) scale(1.22)`,
          offset: 0.5,
          easing: "cubic-bezier(0.6, 0, 0.9, 0.5)",
        },
        { transform: "scale(1.25, 0.72)", offset: 0.86 },
        { transform: "none" },
      ],
      { duration: 520 }
    )
    .finished.catch(() => {});
}

// ---------- Group Info: places-to-visit voting ----------

const PLACE_VOTER_AVATARS = {
  sameer: "./assets/tray/sameer.png",
  agastya: "./assets/tray/agastya.png",
  jiya: "./assets/tray/jiya.png",
  you: "./assets/icons/li_user-circle-2.svg",
};

const THUMBS_UP_FILLED = "./assets/icons/li_thumbs-up-1.svg";
const THUMBS_UP_OUTLINE = "./assets/icons/li_thumbs-up.svg";

function renderPlaceVoteRow(row) {
  const others = (row.dataset.placeVoters || "").split(",").filter(Boolean);
  const youVoted = row.dataset.placeYouVoted === "true";
  const avatarNames = youVoted ? [...others, "you"] : others;

  const avatarsWrap = row.querySelector(".place-voter-avatars");
  const voteBtn = row.querySelector(".place-vote-btn");

  if (avatarsWrap) {
    avatarsWrap.innerHTML = avatarNames
      .map((name) => `<img src="${PLACE_VOTER_AVATARS[name]}" alt="" />`)
      .join("");
  }

  if (voteBtn) {
    voteBtn.innerHTML = `<img src="${youVoted ? THUMBS_UP_FILLED : THUMBS_UP_OUTLINE}" alt="" />`;
  }
}

document.querySelectorAll("[data-place-voters]").forEach((row) => {
  renderPlaceVoteRow(row);

  const voteBtn = row.querySelector(".place-vote-btn");
  voteBtn?.addEventListener("click", () => {
    const youVoted = row.dataset.placeYouVoted === "true";
    row.dataset.placeYouVoted = String(!youVoted);
    const from = voteBtn.getBoundingClientRect();
    renderPlaceVoteRow(row);
    const you = row.querySelector(".place-voter-avatars img:last-child");
    if (!youVoted && you) hopFrom(you, from);
  });
});

// ---------- Group chat: "Where to next?" poll ----------

const chatPoll = document.querySelector("#chatPoll");

if (chatPoll) {
  const title = chatPoll.querySelector("#chatPollTitle");
  const sub = chatPoll.querySelector("#chatPollSub");
  const options = [...chatPoll.querySelectorAll(".chat-poll-option")];
  const faces = [...chatPoll.querySelectorAll(".chat-poll-face")];
  const faceOf = (voter) => faces.find((face) => face.dataset.pollVoter === voter);
  const optionOf = (place) => options.find((option) => option.dataset.pollPlace === place);
  const nameOf = (place) => optionOf(place).querySelector("span").textContent;
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // What the others go for, depending on your pick. Goa is popular, Udupi can be talked into, Ladakh loses.
  const FRIENDS = {
    goa: { jiya: "goa", agastya: "udupi", sameer: "goa" },
    udupi: { jiya: "goa", agastya: "udupi", sameer: "udupi" },
    ladakh: { jiya: "goa", agastya: "goa", sameer: "goa" },
  };
  const THINKING = { jiya: 430, agastya: 640, sameer: 380 };
  const votes = {};
  let round = 0;

  function castVote(voter, place) {
    const face = faceOf(voter);
    face.classList.remove("deciding");
    const from = face.getBoundingClientRect();
    const others = faces.filter((other) => other !== face);
    const before = others.map((other) => other.getBoundingClientRect().left);
    optionOf(place).querySelector(".chat-poll-seats").append(face);
    votes[voter] = place;
    if (reduceMotion.matches) return;

    // Everyone else shuffles along to make room.
    const phone = chatPoll.closest(".phone");
    const scale = phone.getBoundingClientRect().width / phone.offsetWidth || 1;
    others.forEach((other, i) => {
      const dx = (before[i] - other.getBoundingClientRect().left) / scale;
      if (Math.abs(dx) > 1 && !other.classList.contains("deciding")) {
        other.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], {
          duration: 300,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        });
      }
    });
    // Lift the card while a face flies in, so it passes over its neighbours.
    optionOf(place).style.zIndex = 3;
    hopFrom(face, from).then(() => (optionOf(place).style.zIndex = ""));
    // The card dips as the face lands.
    optionOf(place).animate([{ translate: "0 0" }, { translate: "0 6px" }, { translate: "0 0" }], {
      duration: 260,
      delay: 430,
      easing: "ease-out",
    });
  }

  async function runPoll(place) {
    const thisRound = ++round;
    options.forEach((option) => {
      option.classList.remove("won", "lost");
      option.setAttribute("aria-pressed", String(option.dataset.pollPlace === place));
    });
    title.textContent = "Votes are coming in";
    sub.textContent = "";
    if (votes.you !== place) castVote("you", place);

    const friends = ["jiya", "agastya", "sameer"].filter((friend) => votes[friend] !== FRIENDS[place][friend]);
    friends.forEach((friend, i) => {
      if (votes[friend]) return;
      faceOf(friend).style.animationDelay = `${-i * 170}ms`;
      faceOf(friend).classList.add("deciding");
    });
    await pause(620);
    for (const friend of friends) {
      if (thisRound !== round) return; // you changed your mind
      castVote(friend, FRIENDS[place][friend]);
      await pause(THINKING[friend]);
    }
    await pause(260);
    if (thisRound !== round) return;

    const count = {};
    Object.values(votes).forEach((vote) => (count[vote] = (count[vote] || 0) + 1));
    const winner = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    options.forEach((option) => option.classList.add(option.dataset.pollPlace === winner ? "won" : "lost"));
    title.textContent = `${nameOf(winner)} it is!`;
    sub.textContent = `${count[winner]} of ${faces.length} votes. ${
      winner === place ? "Tap another to change your vote" : "You were outvoted"
    }`;
    if (!reduceMotion.matches) {
      title.animate(
        [
          { transform: "scale(0.7)", opacity: 0 },
          { transform: "scale(1.08)", opacity: 1, offset: 0.6 },
          { transform: "none" },
        ],
        { duration: 380 }
      );
    }
  }

  options.forEach((option) => option.addEventListener("click", () => runPoll(option.dataset.pollPlace)));
}

// ---------- Report / Leave modal overlay ----------

const modalOverlay = document.querySelector("#modalOverlay");
const reportModalTitle = document.querySelector("#reportModalTitle");

function openModal(modalId, reportTarget) {
  if (!modalOverlay) return;
  modalOverlay.querySelectorAll(".modal-card").forEach((card) => {
    card.hidden = card.id !== modalId;
  });
  if (modalId === "reportModal" && reportModalTitle) {
    reportModalTitle.textContent = `State the reason for reporting ${reportTarget || "group"}`;
  }
  modalOverlay.classList.add("open");
}

function closeModal() {
  modalOverlay?.classList.remove("open");
}

document.querySelectorAll("[data-open-modal]").forEach((button) => {
  button.addEventListener("click", () => openModal(button.dataset.openModal, button.dataset.reportTarget));
});

document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", closeModal);
});

modalOverlay?.addEventListener("click", (event) => {
  if (event.target === modalOverlay) closeModal();
});

// ---------- Chat: sending messages ----------

const chatScroll = document.querySelector("#chatScroll");
const chatMessageInput = document.querySelector("#chatMessageInput");
const chatSendBtn = document.querySelector("#chatSendBtn");
const chatSendBtnIcon = document.querySelector("#chatSendBtnIcon");

const MIC_ICON_SRC = "./assets/icons/li_mic.svg";
const SEND_ICON_SVG =
  "data:image/svg+xml;base64," +
  btoa(
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3.4 20.4l17.45-8.4a1 1 0 000-1.8L3.4 1.8a1 1 0 00-1.4 1.1L4.5 12l-2.5 9.1a1 1 0 001.4 1.1z" fill="#fff"/></svg>'
  );

function formatChatTime(date) {
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${period}`;
}

function updateChatSendIcon() {
  if (!chatMessageInput || !chatSendBtnIcon) return;
  const hasText = chatMessageInput.value.trim().length > 0;
  chatSendBtnIcon.src = hasText ? SEND_ICON_SVG : MIC_ICON_SRC;
  chatSendBtn?.setAttribute("aria-label", hasText ? "Send message" : "Record voice message");
}

function sendChatMessage() {
  if (!chatMessageInput || !chatScroll) return;
  const text = chatMessageInput.value.trim();
  if (!text) return;

  const row = document.createElement("div");
  row.className = "chat-bubble-row sent";
  row.innerHTML = `
    <div class="chat-bubble-col">
      <div class="chat-bubble chat-bubble-sent"></div>
      <span class="chat-time"></span>
    </div>
  `;
  row.querySelector(".chat-bubble-sent").textContent = text;
  row.querySelector(".chat-time").textContent = formatChatTime(new Date());

  chatScroll.appendChild(row);
  chatScroll.scrollTop = chatScroll.scrollHeight;

  chatMessageInput.value = "";
  updateChatSendIcon();
}

chatMessageInput?.addEventListener("input", updateChatSendIcon);

chatMessageInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    sendChatMessage();
  }
});

chatSendBtn?.addEventListener("click", () => {
  if (chatMessageInput && chatMessageInput.value.trim().length > 0) {
    sendChatMessage();
  }
});


// ---- Birthdate date picker (bottom sheet) ----
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DP_MIN_YEAR = 1951; // matches validateBirthdate (year must be > 1950)

function dpMaxDate() {
  const t = new Date();
  return new Date(t.getFullYear() - 18, t.getMonth(), t.getDate()); // must be at least 18
}

function closeDatePicker() {
  const picker = document.querySelector("#datePicker");
  if (!picker) return;
  picker.classList.remove("open");
  picker.setAttribute("aria-hidden", "true");
}

(function initDatePicker() {
  const picker = document.querySelector("#datePicker");
  if (!picker || !birthdateInput) return;
  const grid = picker.querySelector("#dpGrid");
  const monthSel = picker.querySelector("#dpMonth");
  const yearSel = picker.querySelector("#dpYear");
  const prevBtn = picker.querySelector("#dpPrev");
  const nextBtn = picker.querySelector("#dpNext");
  const maxDate = dpMaxDate();
  let viewYear = maxDate.getFullYear();
  let viewMonth = maxDate.getMonth();
  let selected = null; // { y, m, d }

  for (let y = maxDate.getFullYear(); y >= DP_MIN_YEAR; y--) yearSel.add(new Option(y, y));
  MONTHS.forEach((name, i) => monthSel.add(new Option(name, i)));

  function clampView() {
    if (viewYear > maxDate.getFullYear() || (viewYear === maxDate.getFullYear() && viewMonth > maxDate.getMonth())) {
      viewYear = maxDate.getFullYear();
      viewMonth = maxDate.getMonth();
    }
    if (viewYear < DP_MIN_YEAR) { viewYear = DP_MIN_YEAR; viewMonth = 0; }
  }

  function render() {
    clampView();
    monthSel.value = viewMonth;
    yearSel.value = viewYear;
    prevBtn.disabled = viewYear === DP_MIN_YEAR && viewMonth === 0;
    nextBtn.disabled = viewYear === maxDate.getFullYear() && viewMonth === maxDate.getMonth();
    grid.innerHTML = "";
    WEEKDAYS.forEach((w) => {
      const el = document.createElement("div");
      el.className = "dp-weekday";
      el.textContent = w;
      grid.appendChild(el);
    });
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const days = new Date(viewYear, viewMonth + 1, 0).getDate();
    for (let i = 0; i < firstDow; i++) {
      const pad = document.createElement("button");
      pad.className = "dp-day empty";
      pad.tabIndex = -1;
      pad.disabled = true;
      grid.appendChild(pad);
    }
    for (let d = 1; d <= days; d++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dp-day";
      btn.textContent = d;
      const date = new Date(viewYear, viewMonth, d);
      if (date > maxDate) btn.disabled = true;
      if (selected && selected.y === viewYear && selected.m === viewMonth && selected.d === d) btn.classList.add("selected");
      btn.addEventListener("click", () => {
        selected = { y: viewYear, m: viewMonth, d };
        const dd = String(d).padStart(2, "0");
        const mm = String(viewMonth + 1).padStart(2, "0");
        birthdateInput.value = `${dd}/${mm}/${viewYear}`;
        birthdateInput.classList.remove("invalid");
        birthdateError.hidden = true;
        birthdateError.classList.remove("error");
        render();
        setTimeout(closeDatePicker, 140);
      });
      grid.appendChild(btn);
    }
  }

  function open() {
    // sync the view with whatever is already in the field
    const m = birthdateInput.value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m && validateBirthdate(birthdateInput.value)) {
      selected = { y: Number(m[3]), m: Number(m[2]) - 1, d: Number(m[1]) };
      viewYear = selected.y;
      viewMonth = selected.m;
    } else if (!birthdateInput.value) {
      selected = null;
    }
    render();
    picker.classList.add("open");
    picker.setAttribute("aria-hidden", "false");
  }

  birthdateInput.addEventListener("click", open);
  birthdateInput.addEventListener("input", closeDatePicker);
  picker.querySelector("#dpScrim").addEventListener("click", closeDatePicker);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDatePicker(); });
  monthSel.addEventListener("change", () => { viewMonth = Number(monthSel.value); render(); });
  yearSel.addEventListener("change", () => { viewYear = Number(yearSel.value); render(); });
  prevBtn.addEventListener("click", () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } render(); });
  nextBtn.addEventListener("click", () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } render(); });
})();


// ---- Enter key: move to the next field, or press Continue from the last one (onboarding screens 1-5) ----
document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing || event.defaultPrevented) return;
  const el = event.target;
  if (!(el instanceof HTMLInputElement)) return;
  if (["checkbox", "radio", "range", "button", "submit", "hidden"].includes(el.type)) return;
  if (el.classList.contains("lang-input")) return; // has its own Enter handling
  const screen = el.closest(".screen");
  const n = screen ? Number(screen.dataset.screen) : NaN;
  if (!(n >= 1 && n <= 5)) return;

  event.preventDefault();
  if (el.id === "birthdateInput") closeDatePicker();

  const fields = [...screen.querySelectorAll("input")].filter(
    (f) =>
      !["checkbox", "radio", "range", "button", "submit", "hidden"].includes(f.type) &&
      !f.classList.contains("lang-input") &&
      !f.disabled &&
      !f.readOnly &&
      f.offsetParent !== null
  );
  const next = fields[fields.indexOf(el) + 1];
  if (next) {
    next.focus();
    return;
  }
  el.blur();
  const cta = screen.querySelector(".primary-button");
  if (cta && !cta.disabled) cta.click();
});


// ---------- Onboarding: back button, disabled Continue, and carrying your details through the app ----------
const user = { first: "", last: "", birth: "", city: "" };

function ageFromBirth(value) {
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const today = new Date();
  let age = today.getFullYear() - Number(m[3]);
  const hadBirthday = today.getMonth() + 1 > Number(m[2]) || (today.getMonth() + 1 === Number(m[2]) && today.getDate() >= Number(m[1]));
  if (!hadBirthday) age -= 1;
  return age;
}

function captureUser() {
  const names = document.querySelectorAll('[data-screen="3"] .joined-fields .field');
  user.first = (names[0]?.value || "").trim();
  user.last = (names[1]?.value || "").trim();
  user.birth = (birthdateInput?.value || "").trim();
  user.city = (document.querySelector('[data-screen="3"] input.field[placeholder="Location"]')?.value || "").trim();
}

function setLocationText(el, text) {
  const textNode = [...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
  if (textNode) textNode.textContent = text;
  else el.appendChild(document.createTextNode(text));
}

function applyUser() {
  if (!user.first) return; // keep the sample data until a name has been entered
  const fullName = [user.first, user.last].filter(Boolean).join(" ");
  document.querySelectorAll("[data-user-first]").forEach((el) => (el.textContent = user.first));

  const profile = document.querySelector('[data-screen="9"]');
  profile.querySelector(".profile-name").textContent = fullName;
  const wrap = profile.querySelector(".profile-avatar-wrap");
  let initials = wrap.querySelector(".profile-avatar-initials");
  if (!initials) {
    initials = document.createElement("div");
    initials.className = "profile-avatar-initials";
    wrap.appendChild(initials);
  }
  initials.textContent = ((user.first[0] || "") + (user.last[0] || "")).toUpperCase();
  wrap.querySelector(".profile-avatar").hidden = true;

  const age = validateBirthdate(user.birth) ? ageFromBirth(user.birth) : null;
  const youRow = document.querySelector("[data-user-row]");
  const youAge = youRow?.querySelector(".group-info-member-meta span");
  if (age !== null) {
    profile.querySelector(".profile-meta-row span").textContent = `${age} yrs`;
    if (youAge) youAge.textContent = `${age} yrs`;
  }
  if (user.city) {
    setLocationText(profile.querySelector(".profile-meta-location"), ` ${user.city}`);
    const youLoc = youRow?.querySelector(".group-info-member-location");
    if (youLoc) setLocationText(youLoc, user.city);
    const tripCity = document.querySelector("[data-user-city]");
    if (tripCity) tripCity.value = user.city;
  }
}

function hasSelected(group) {
  return !!group?.querySelector(".selected");
}

function onboardingReady(screenNumber, subStep) {
  const s = (n) => document.querySelector(`[data-screen="${n}"]`);
  if (screenNumber === 1) return /^\S+@\S+\.\S+$/.test((s(1).querySelector('input[type="email"]').value || "").trim());
  if (screenNumber === 3) {
    const age = ageFromBirth(user.birth);
    return !!user.first && !!user.last && validateBirthdate(user.birth) && age !== null && age >= 18 &&
      hasSelected(s(3).querySelector(".gender-select")) && !!user.city;
  }
  if (screenNumber === 4) {
    const groups = s(4).querySelectorAll(".option-select");
    if (subStep === 0) return hasSelected(groups[0]) && hasSelected(groups[1]);
    return hasSelected(groups[2]) && s(4).querySelectorAll(".chips .selected").length >= 3;
  }
  if (screenNumber === 5) {
    if (subStep === 1) return document.querySelectorAll("#langChips > *").length >= 1; // gender preference is optional ("if any")
    return true;
  }
  return true;
}

function refreshOnboarding() {
  if (!onboardingInitialised) return;
  captureUser();
  applyUser();
  [1, 3, 4, 5].forEach((n) => {
    const screen = document.querySelector(`[data-screen="${n}"]`);
    const cta = screen?.querySelector(".primary-button");
    if (!cta) return;
    cta.disabled = !onboardingReady(n, Number(screen.dataset.substep || 0));
  });
}

const ONBOARDING_BACK = { 2: 1, 3: 2, 4: 3, 5: 4, 20: 5 };

function onboardingBack() {
  const screen = screens[current];
  const steps = stepsOf(screen);
  const index = Number(screen.dataset.substep || 0);
  if (steps.length && index > 0) {
    setSubStep(screen, index - 1);
    return;
  }
  const target = ONBOARDING_BACK[current];
  if (target === undefined) return;
  showScreen(target);
  const targetSteps = stepsOf(screens[current]);
  if (targetSteps.length) setSubStep(screens[current], targetSteps.length - 1); // land on the last question
}

document.querySelectorAll("[data-onb-back]").forEach((button) => button.addEventListener("click", onboardingBack));
["input", "click", "change"].forEach((type) => document.addEventListener(type, () => setTimeout(refreshOnboarding, 0)));
onboardingInitialised = true;
refreshOnboarding();


// ---------- Create Trip: real map (OpenStreetMap via Leaflet) + place suggestions ----------
// name, region, latitude, longitude. Shown instantly; Photon (free OpenStreetMap search) adds any other place when online.
const TRIP_PLACES = [
  ["Goa", "India", 15.4909, 73.8278], ["Jaipur", "Rajasthan, India", 26.9124, 75.7873], ["Manali", "Himachal Pradesh, India", 32.2396, 77.1887],
  ["Leh", "Ladakh, India", 34.1526, 77.577], ["Udaipur", "Rajasthan, India", 24.5854, 73.7125], ["Rishikesh", "Uttarakhand, India", 30.0869, 78.2676],
  ["Agra", "Uttar Pradesh, India", 27.1767, 78.0081], ["Mussoorie", "Uttarakhand, India", 30.4598, 78.0644], ["Dharamshala", "Himachal Pradesh, India", 32.219, 76.3234],
  ["Nainital", "Uttarakhand, India", 29.3919, 79.4542], ["Udupi", "Karnataka, India", 13.3409, 74.7421], ["Shimla", "Himachal Pradesh, India", 31.1048, 77.1734],
  ["Varanasi", "Uttar Pradesh, India", 25.3176, 82.9739], ["Jaisalmer", "Rajasthan, India", 26.9157, 70.9083], ["Jodhpur", "Rajasthan, India", 26.2389, 73.0243],
  ["Pushkar", "Rajasthan, India", 26.4897, 74.5511], ["Amritsar", "Punjab, India", 31.634, 74.8723], ["Darjeeling", "West Bengal, India", 27.036, 88.2627],
  ["Gangtok", "Sikkim, India", 27.3389, 88.6065], ["Srinagar", "Jammu and Kashmir, India", 34.0837, 74.7973], ["Kasol", "Himachal Pradesh, India", 32.01, 77.315],
  ["Spiti Valley", "Himachal Pradesh, India", 32.2276, 78.071], ["Auli", "Uttarakhand, India", 30.5266, 79.5654], ["Jim Corbett", "Uttarakhand, India", 29.53, 78.7747],
  ["Ranthambore", "Rajasthan, India", 26.0173, 76.5026], ["Khajuraho", "Madhya Pradesh, India", 24.8318, 79.9199], ["Mumbai", "Maharashtra, India", 19.076, 72.8777],
  ["Pune", "Maharashtra, India", 18.5204, 73.8567], ["Delhi", "India", 28.6139, 77.209], ["Bengaluru", "Karnataka, India", 12.9716, 77.5946],
  ["Hyderabad", "Telangana, India", 17.385, 78.4867], ["Chennai", "Tamil Nadu, India", 13.0827, 80.2707], ["Kolkata", "West Bengal, India", 22.5726, 88.3639],
  ["Kochi", "Kerala, India", 9.9312, 76.2673], ["Munnar", "Kerala, India", 10.0889, 77.0595], ["Alleppey", "Kerala, India", 9.4981, 76.3388],
  ["Pondicherry", "India", 11.9416, 79.8083], ["Hampi", "Karnataka, India", 15.335, 76.46], ["Gokarna", "Karnataka, India", 14.5479, 74.3188],
  ["Ooty", "Tamil Nadu, India", 11.4102, 76.695], ["Mysuru", "Karnataka, India", 12.2958, 76.6394], ["Coorg", "Karnataka, India", 12.4244, 75.7382],
  ["Port Blair", "Andaman and Nicobar, India", 11.6234, 92.7265], ["Ahmedabad", "Gujarat, India", 23.0225, 72.5714], ["Rann of Kutch", "Gujarat, India", 23.7337, 69.8597],
];

const PIN_SVG = '<svg width="30" height="40" viewBox="0 0 30 40" fill="none"><path d="M15 0C6.7 0 0 6.6 0 14.8 0 25.6 15 40 15 40s15-14.4 15-25.2C30 6.6 23.3 0 15 0z" fill="#F31260"/><circle cx="15" cy="14.5" r="5.5" fill="#fff"/></svg>';
const PLACE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#71717a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1116 0z"/><circle cx="12" cy="10" r="3"/></svg>';

let tripMap;
let tripMarker;
let tripItems = [];
let tripActive = -1;
let tripSearchTimer;
let tripSearchAbort;

function initTripMap() {
  const el = document.querySelector("#tripMap");
  if (!el || !window.L) return; // map library unavailable: the static map image stays
  if (!tripMap) {
    tripMap = L.map(el, { attributionControl: false, scrollWheelZoom: false, minZoom: 2, worldCopyJump: true }).setView([22.5, 79], 4);
    L.control.attribution({ prefix: false }).addAttribution("© OpenStreetMap contributors").addTo(tripMap);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18 })
      .on("tileload", () => el.closest(".trip-map-wrap").classList.add("map-ready"))
      .addTo(tripMap);
  }
  setTimeout(() => tripMap.invalidateSize(), 60);
}

function localPlaces(query) {
  const q = query.trim().toLowerCase();
  const list = TRIP_PLACES.map(([name, region, lat, lng]) => ({ name, region, lat, lng }));
  if (!q) return list.slice(0, 5); // popular places before typing
  const byName = list.filter((p) => p.name.toLowerCase().includes(q));
  // Region words (a state name) only count from 4 letters, so "man" does not match Andaman.
  const byRegion = q.length < 4 ? [] : list.filter((p) => !byName.includes(p) && p.region.toLowerCase().split(/[\s,]+/).some((w) => w.startsWith(q)));
  byName.sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)));
  return [...byName, ...byRegion].slice(0, 5);
}

async function remotePlaces(query, signal) {
  const response = await fetch(`https://photon.komoot.io/api/?limit=5&lang=en&q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) return [];
  const data = await response.json();
  return (data.features || [])
    .map((f) => {
      const p = f.properties || {};
      const name = p.name || p.city || p.state || "";
      const region = [p.state && p.state !== name ? p.state : "", p.country].filter(Boolean).join(", ");
      return { name, region, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
    })
    .filter((p) => p.name);
}

function renderSuggestions(items) {
  const list = document.querySelector("#tripSuggestions");
  const input = document.querySelector("#tripLocation");
  tripItems = items;
  tripActive = -1;
  list.innerHTML = "";
  items.forEach((item, i) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.innerHTML = `${PLACE_ICON}<div><strong></strong><span></span></div>`;
    li.querySelector("strong").textContent = item.name;
    li.querySelector("span").textContent = item.region;
    li.addEventListener("mousedown", (event) => {
      event.preventDefault(); // keep focus so the list does not close before the pick registers
      choosePlace(item);
    });
    list.appendChild(li);
  });
  list.hidden = items.length === 0;
  input.setAttribute("aria-expanded", String(items.length > 0));
}

function closeSuggestions() {
  const list = document.querySelector("#tripSuggestions");
  if (!list) return;
  list.hidden = true;
  document.querySelector("#tripLocation").setAttribute("aria-expanded", "false");
}

function choosePlace(item) {
  const input = document.querySelector("#tripLocation");
  input.value = item.region ? `${item.name}, ${item.region}` : item.name;
  closeSuggestions();
  if (!tripMap) return;
  if (tripMarker) tripMarker.remove();
  tripMarker = L.marker([item.lat, item.lng], { icon: L.divIcon({ className: "trip-pin", html: PIN_SVG, iconSize: [30, 40], iconAnchor: [15, 40] }) }).addTo(tripMap);
  tripMap.flyTo([item.lat, item.lng], 10, { duration: 0.8 });
}

function searchPlaces(query) {
  const local = localPlaces(query);
  renderSuggestions(local);
  clearTimeout(tripSearchTimer);
  if (tripSearchAbort) tripSearchAbort.abort();
  if (query.trim().length < 3) return;
  tripSearchTimer = setTimeout(async () => {
    tripSearchAbort = new AbortController();
    try {
      const remote = await remotePlaces(query.trim(), tripSearchAbort.signal);
      const seen = new Set(local.map((p) => p.name.toLowerCase()));
      const extra = remote.filter((p) => !seen.has(p.name.toLowerCase()));
      if (document.activeElement === document.querySelector("#tripLocation")) renderSuggestions([...local, ...extra].slice(0, 6));
    } catch (error) {
      /* offline or blocked: the built-in list is enough */
    }
  }, 300);
}

(function initPlaceSearch() {
  const input = document.querySelector("#tripLocation");
  if (!input) return;
  input.addEventListener("focus", () => searchPlaces(input.value));
  input.addEventListener("input", () => searchPlaces(input.value));
  input.addEventListener("blur", () => setTimeout(closeSuggestions, 120));
  input.addEventListener("keydown", (event) => {
    const items = [...document.querySelectorAll("#tripSuggestions li")];
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!items.length) return;
      tripActive = (tripActive + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items.forEach((li, i) => li.classList.toggle("active", i === tripActive));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = tripItems[tripActive >= 0 ? tripActive : 0];
      if (pick && !document.querySelector("#tripSuggestions").hidden) choosePlace(pick);
    } else if (event.key === "Escape") {
      closeSuggestions();
    }
  });
})();
