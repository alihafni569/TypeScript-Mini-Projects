/* ============================================================
   ✅ Code Overview (Age Calculator)
   ============================================================
   🔹 Purpose        → Calculate exact age (years, months, days)
   🔹 Layout         → Left: Input | Right: Results
   🔹 Use Cases      → Learners, forms, profile pages
   🔹 Key Properties → Real calendar math, validation, next birthday
============================================================ */

/* ============================================================
   ✅ 1) Grab Elements (DOM references)
   ============================================================ */

interface Age {
  years: number;
  months: number;
  days: number;
}

interface BirthdayCountdown {
  nextBirthdayDate: Date;
  daysLeft: number;
}

function requireElement<T extends HTMLElement>(
  id: string,
  elementType: { new (): T }
): T {
  const element = document.getElementById(id);
  if (!(element instanceof elementType)) {
    throw new Error(`Missing or unexpected element: #${id}`);
  }
  return element;
}

// ✅ Input
const birthDateInput = requireElement("birthDate", HTMLInputElement);

// ✅ Buttons
const btnCalc = requireElement("btnCalc", HTMLButtonElement);
const btnToday = requireElement("btnToday", HTMLButtonElement);
const btnClear = requireElement("btnClear", HTMLButtonElement);

// ✅ Output numbers
const outYears = requireElement("outYears", HTMLElement);
const outMonths = requireElement("outMonths", HTMLElement);
const outDays = requireElement("outDays", HTMLElement);

// ✅ Output text lines
const nextBirthdayLine = requireElement("nextBirthdayLine", HTMLElement);
const extraLine = requireElement("extraLine", HTMLElement);

// ✅ Header/status chips
const todayChip = requireElement("todayChip", HTMLElement);
const statusChip = requireElement("statusChip", HTMLElement);

// ✅ Message box (neutral/success/error)
const msgBox = requireElement("msgBox", HTMLElement);

/* ============================================================
   ✅ 2) Helper Functions (small reusable functions)
   ============================================================ */

/**
 * ✅ formatDateForChip(date)
 * Converts a Date object into a short readable string like:
 * "Mon, Dec 22, 2025"
 */
function formatDateForChip(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

/**
 * ✅ stripTime(date)
 * We want a clean "date only" comparison.
 * This returns a new Date with time set to 00:00:00
 */
function stripTime(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * ✅ daysInMonth(year, monthIndex)
 * monthIndex: 0 = Jan, 11 = Dec
 * Trick: new Date(year, month+1, 0) gives last day of that month.
 */
function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * ✅ showMessage(type, text)
 * type: "good" | "bad" | "neutral"
 * Updates message UI and applies correct color style.
 */
function showMessage(type: "good" | "bad" | "neutral", text: string): void {
  msgBox.classList.remove("good", "bad");
  if (type === "good") msgBox.classList.add("good");
  if (type === "bad") msgBox.classList.add("bad");
  msgBox.textContent = text;
}

/**
 * ✅ setStatus(text)
 * Updates the small chip in the Results card header.
 */
function setStatus(text: string): void {
  statusChip.textContent = text;
}

/**
 * ✅ resetOutputs()
 * Clears results UI back to placeholders.
 */
function resetOutputs() {
  outYears.textContent = "—";
  outMonths.textContent = "—";
  outDays.textContent = "—";
  nextBirthdayLine.textContent = "Next birthday: —";
  extraLine.textContent = "Extra info: —";
  setStatus("Waiting…");
}

/* ============================================================
   ✅ 3) Core Age Calculation
   ============================================================ */

/**
 * ✅ calculateExactAge(birthDate, today)
 * Returns:
 *   { years, months, days }
 *
 * Why not milliseconds only?
 * 🔹 Months have different lengths.
 * 🔹 Leap years exist.
 *
 * Strategy:
 * 🔹 Compare year/month/day parts
 * 🔹 If day is negative -> borrow days from previous month
 * 🔹 If month is negative -> borrow months from previous year
 */
function calculateExactAge(birthDate: Date, today: Date): Age {
  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();
  let days = today.getDate() - birthDate.getDate();

  // Borrow calendar months until the remaining day count is nonnegative.
  // A short February may require borrowing from January as well.
  let precedingMonth = today.getMonth() - 1;
  while (days < 0) {
    days += daysInMonth(today.getFullYear(), precedingMonth);
    precedingMonth -= 1;
    months -= 1;
  }

  // ✅ If months are negative, borrow from year
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days };
}

/**
 * ✅ daysUntilNextBirthday(birthDate, today)
 * Returns how many days remain until the next birthday.
 *
 * Steps:
 * 🔹 Build birthday in this year
 * 🔹 If it already passed -> move to next year
 * 🔹 Compute difference in whole days
 */
function daysUntilNextBirthday(birthDate: Date, today: Date): BirthdayCountdown {
  const thisYear = today.getFullYear();

  // Candidate: birthday date in the current year
  let next = new Date(
    thisYear,
    birthDate.getMonth(),
    birthDate.getDate()
  );

  // If birthday already happened this year, switch to next year
  if (stripTime(next) < stripTime(today)) {
    next = new Date(
      thisYear + 1,
      birthDate.getMonth(),
      birthDate.getDate()
    );
  }

  // ✅ Convert milliseconds to full days
  const msPerDay = 1000 * 60 * 60 * 24;
  const diffMs = stripTime(next).getTime() - stripTime(today).getTime();
  const diffDays = Math.round(diffMs / msPerDay);

  return { nextBirthdayDate: next, daysLeft: diffDays };
}

/* ============================================================
   ✅ 4) UI Events (buttons)
   ============================================================ */

// ✅ Show today's date in the header chip
const now = new Date();
todayChip.textContent = `Today: ${formatDateForChip(now)}`;

// ✅ Calculate Age
btnCalc.addEventListener("click", () => {
  // 1️⃣ Read the input value (string like "2020-05-20")
  const birthValue = birthDateInput.value;

  // 2️⃣ Validate empty input
  if (!birthValue) {
    showMessage("bad", "❌ Please select your birth date first.");
    resetOutputs();
    return;
  }

  // 3️⃣ Convert "YYYY-MM-DD" safely to Date (avoid timezone surprises)
  const [y, m, d] = birthValue.split("-").map(Number);
  const birthDate = new Date(y, m - 1, d);

  // 4️⃣ Get today's date only (no time)
  const today = stripTime(new Date());

  // 5️⃣ Validate future dates
  if (stripTime(birthDate) > today) {
    showMessage("bad", "❌ Birth date cannot be in the future.");
    resetOutputs();
    return;
  }

  // 6️⃣ Validate very old years (simple demo rule)
  if (y < 1900) {
    showMessage("bad", "❌ Please enter a valid year (1900 or later).");
    resetOutputs();
    return;
  }

  // ✅ Calculate exact age parts
  const age = calculateExactAge(birthDate, today);

  // ✅ Update the UI with the results
  outYears.textContent = String(age.years);
  outMonths.textContent = String(age.months);
  outDays.textContent = String(age.days);

  // ✅ Next birthday countdown
  const { nextBirthdayDate, daysLeft } = daysUntilNextBirthday(
    birthDate,
    today
  );

  nextBirthdayLine.textContent = `Next birthday: ${formatDateForChip(
    nextBirthdayDate
  )} (in ${daysLeft} day${daysLeft === 1 ? "" : "s"})`;

  // ✅ Extra info: total days lived (approx using date difference)
  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.floor((today.getTime() - birthDate.getTime()) / msPerDay);

  extraLine.textContent = `Extra info: You have lived about ${totalDays.toLocaleString()} days.`;

  // ✅ Success feedback
  showMessage("good", "✅ Age calculated successfully.");
  setStatus("Calculated ✅");
});

// ✅ Use Today (Demo)
// Sets birth date = today => result becomes 0 years, 0 months, 0 days
btnToday.addEventListener("click", () => {
  const t = new Date();

  // Convert today's date to "YYYY-MM-DD" (required by input[type="date"])
  const yyyy = t.getFullYear();
  const mm = String(t.getMonth() + 1).padStart(2, "0");
  const dd = String(t.getDate()).padStart(2, "0");

  birthDateInput.value = `${yyyy}-${mm}-${dd}`;

  showMessage(
    "neutral",
    "📌 Birth date set to today (demo). Now click Calculate."
  );
  setStatus("Ready…");
});

// ✅ Clear everything
btnClear.addEventListener("click", () => {
  birthDateInput.value = "";
  resetOutputs();
  showMessage(
    "neutral",
    "Tip: Choose a birth date and press “Calculate Age”."
  );
});

// ✅ Bonus UX: when the user changes the date, show "Ready…"
birthDateInput.addEventListener("change", () => {
  setStatus("Ready…");
  showMessage("neutral", "📌 Date selected. Click “Calculate Age”.");
});
