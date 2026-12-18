/* =========================================================
   ✅ Code Overview (Beginner Friendly)
   ---------------------------------------------------------
   ✅ Purpose:
      - Take user input (name/course/instructor/date/serial/signature)
      - Update the certificate preview instantly (live preview)
      - Validate inputs and allow printing only when everything is valid

   ✅ Main Ideas:
      1) Get DOM elements (inputs and certificate text placeholders)
      2) Update certificate preview whenever user types
      3) Validate each field and show errors
      4) Enable Print button only if all fields are valid
      5) Handle signature upload safely (no memory leaks)
   ========================================================= */

/* =========================================================
   ✅ 1) DOM References (Inputs)
   ---------------------------------------------------------
   We store DOM elements in variables so we can use them easily.
   ========================================================= */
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

const elName = requireElement("studentName", HTMLInputElement);
const elCourse = requireElement("courseName", HTMLTextAreaElement);
const elInstructor = requireElement("instructorName", HTMLInputElement);
const elSignatureFile = requireElement("signatureFile", HTMLInputElement);
const elIssued = requireElement("issuedDate", HTMLInputElement);
const elSerial = requireElement("serial", HTMLInputElement);

/* =========================================================
   ✅ 2) DOM References (Certificate placeholders)
   ---------------------------------------------------------
   These are the places inside the certificate preview
   where we inject text values.
   ========================================================= */
const certName = requireElement("certName", HTMLElement);
const certCourse = requireElement("certCourse", HTMLElement);
const certInstructor = requireElement("certInstructor", HTMLElement);
const certIssued = requireElement("certIssued", HTMLElement);
const certSerial = requireElement("certSerial", HTMLElement);
const certSignatureImg = requireElement("certSignatureImg", HTMLImageElement);

/* =========================================================
   ✅ 3) DOM References (Validation rows)
   ---------------------------------------------------------
   Each row is a wrapper around input + error text.
   We add/remove the class "invalid" to show red border + error.
   ========================================================= */
const rowName = requireElement("rowName", HTMLElement);
const rowCourse = requireElement("rowCourse", HTMLElement);
const rowInstructor = requireElement("rowInstructor", HTMLElement);
const rowSignature = requireElement("rowSignature", HTMLElement);
const rowIssued = requireElement("rowIssued", HTMLElement);
const rowSerial = requireElement("rowSerial", HTMLElement);

/* =========================================================
   ✅ 4) DOM References (Buttons / Status)
   ========================================================= */
const btnPrint = requireElement("btnPrint", HTMLButtonElement);
const btnReset = requireElement("btnReset", HTMLButtonElement);
const btnFillDemo = requireElement("btnFillDemo", HTMLButtonElement);
const statusLine = requireElement("statusLine", HTMLElement);
const validBadge = requireElement("validBadge", HTMLElement);

/* =========================================================
   ✅ 5) Signature Preview Memory Management
   ---------------------------------------------------------
   When we load a local image file into <img>, we use:
     URL.createObjectURL(file)
   This creates a temporary URL.
   We must call:
     URL.revokeObjectURL(oldUrl)
   to avoid memory leaks when user uploads multiple times.
   ========================================================= */
let signatureObjectUrl: string | null = null;

/* =========================================================
   ✅ Helper: Format date (YYYY-MM-DD → DD - MM - YYYY)
   ---------------------------------------------------------
   HTML date input returns: "2025-12-23"
   We display it as:       "23 - 12 - 2025"
   ========================================================= */
function formatDate(yyyyMMdd: string): string {
  if (!yyyyMMdd) return "—"; // nothing selected
  const [y, m, d] = yyyyMMdd.split("-");
  if (!y || !m || !d) return "—"; // invalid format guard
  return `${d} - ${m} - ${y}`;
}

/* =========================================================
   ✅ 6) Validation Rules (One function per field)
   ---------------------------------------------------------
   Each function returns:
     ✅ true  → field is valid
     ❌ false → field is invalid
   ========================================================= */

function validateName(value: string): boolean {
  return value.trim().length >= 3;
}

function validateCourse(value: string): boolean {
  return value.trim().length >= 6;
}

function validateInstructor(value: string): boolean {
  return value.trim().length >= 3;
}

function validateIssued(value: string): boolean {
  return Boolean(value); // true if date exists
}

function validateSerial(value: string): boolean {
  const v = value.trim();
  if (v.length < 6) return false;

  // ✅ Only allow: letters, digits, and dash
  return /^[A-Za-z0-9-]+$/.test(v);
}

function validateSignature(fileInput: HTMLInputElement): boolean {
  // fileInput.files is a list of files user selected
  const file = fileInput.files && fileInput.files[0];
  return Boolean(file);
}

/* =========================================================
   ✅ Helper: Apply validation class to a row
   ---------------------------------------------------------
   If invalid → add "invalid" class (shows error + red border)
   If valid   → remove it
   ========================================================= */
function setRowValid(rowEl: HTMLElement, isValid: boolean): void {
  rowEl.classList.toggle("invalid", !isValid);
}

/* =========================================================
   ✅ 7) Update Certificate Preview Text
   ---------------------------------------------------------
   This function reads values from inputs,
   then writes them into the certificate preview.
   If a field is empty, we show a nice placeholder text.
   ========================================================= */
function updateCertificate(): void {
  certName.textContent = elName.value.trim() || "Student Name";

  certCourse.textContent =
    elCourse.value.trim() || "Course Name Goes Here";

  certInstructor.textContent =
    elInstructor.value.trim() || "Instructor Name Goes Here";

  certIssued.textContent = formatDate(elIssued.value);

  certSerial.textContent = elSerial.value.trim() || "—";
}

/* =========================================================
   ✅ 8) Apply Signature from Uploaded File
   ---------------------------------------------------------
   - Read the selected file
   - Ensure it is an image
   - Convert it to a temporary object URL
   - Put it into <img src="...">
   ========================================================= */
function applySignatureFromFile(): void {
  const file = elSignatureFile.files && elSignatureFile.files[0];
  if (!file) return; // no file selected

  // ✅ Ensure the selected file is actually an image
  if (!file.type || !file.type.startsWith("image/")) {
    return;
  }

  // ✅ Revoke previous object URL (memory leak prevention)
  if (signatureObjectUrl) {
    URL.revokeObjectURL(signatureObjectUrl);
    signatureObjectUrl = null;
  }

  // ✅ Create a new temporary URL and display it
  signatureObjectUrl = URL.createObjectURL(file);
  certSignatureImg.src = signatureObjectUrl;
}

/* =========================================================
   ✅ 9) Validate All Fields + Control Print Button
   ---------------------------------------------------------
   - Validate each field
   - Mark invalid rows
   - Enable printing only when ALL are valid
   ========================================================= */
function validateAll(): boolean {
  const okName = validateName(elName.value);
  const okCourse = validateCourse(elCourse.value);
  const okInstructor = validateInstructor(elInstructor.value);
  const okIssued = validateIssued(elIssued.value);
  const okSerial = validateSerial(elSerial.value);
  const okSignature = validateSignature(elSignatureFile);

  // Apply visual validation styles on each row
  setRowValid(rowName, okName);
  setRowValid(rowCourse, okCourse);
  setRowValid(rowInstructor, okInstructor);
  setRowValid(rowIssued, okIssued);
  setRowValid(rowSerial, okSerial);
  setRowValid(rowSignature, okSignature);

  // ✅ All must be true to allow printing
  const allOk =
    okName &&
    okCourse &&
    okInstructor &&
    okIssued &&
    okSerial &&
    okSignature;

  // ✅ Enable/disable print button
  btnPrint.disabled = !allOk;

  // ✅ Update status messages for user
  if (allOk) {
    statusLine.textContent = "✅ All fields are valid. Ready to print.";
    statusLine.className = "status ok";
    validBadge.textContent = "✅ Ready to print";
  } else {
    statusLine.textContent =
      "❌ Please fix the highlighted fields to enable printing.";
    statusLine.className = "status bad";
    validBadge.textContent = "❌ Not ready to print";
  }

  return allOk;
}

/* =========================================================
   ✅ 10) One function to handle any input change
   ---------------------------------------------------------
   Whenever the user types or changes something:
   - Update certificate preview
   - Validate everything
   ========================================================= */
function onInputChange(): void {
  updateCertificate();
  validateAll();
}

/* =========================================================
   ✅ 11) Live events (instant updates)
   ---------------------------------------------------------
   We listen to input/change events so the preview updates live.
   - "input"  fires on typing
   - "change" fires when finishing selection (like date input)
   ========================================================= */
[elName, elCourse, elInstructor, elIssued, elSerial].forEach((el) => {
  el.addEventListener("input", onInputChange);
  el.addEventListener("change", onInputChange);
});

/* =========================================================
   ✅ 12) Signature upload event
   ---------------------------------------------------------
   When user selects an image:
   - Show it in certificate
   - Re-check validation
   ========================================================= */
elSignatureFile.addEventListener("change", () => {
  applySignatureFromFile();
  validateAll();
});

/* =========================================================
   ✅ 13) Print button
   ---------------------------------------------------------
   - Validate again (safety)
   - If valid, open browser print dialog
   ========================================================= */
btnPrint.addEventListener("click", () => {
  const ok = validateAll();
  if (!ok) return;
  window.print();
});

/* =========================================================
   ✅ 14) Reset button
   ---------------------------------------------------------
   - Clear all inputs
   - Restore default signature
   - Update preview + validation
   ========================================================= */
btnReset.addEventListener("click", () => {
  // Clear form
  elName.value = "";
  elCourse.value = "";
  elInstructor.value = "";
  elIssued.value = "";
  elSerial.value = "";
  elSignatureFile.value = "";

  // Restore default signature image and clean up object URL
  if (signatureObjectUrl) {
    URL.revokeObjectURL(signatureObjectUrl);
    signatureObjectUrl = null;
  }
  certSignatureImg.src = "DefaultSig.png";

  onInputChange();
});

/* =========================================================
   ✅ 15) Fill Demo button
   ---------------------------------------------------------
   - Adds sample values quickly (useful for testing)
   - Sets date to today
   - Shows a demo signature image
   ========================================================= */
btnFillDemo.addEventListener("click", () => {
  elName.value = "Mohammed Abu-Hadhoud";
  elCourse.value =
    "Goal Setting: Crafting and Achieving Your Objectives.";
  elInstructor.value = "Dr. Mohammed Abu-Hadhoud";
  elIssued.value = new Date().toISOString().slice(0, 10);
  elSerial.value = "MD-2025-000123";

  // ✅ For demo only: use a known image file
  // Note: This does NOT validate the file-input signature,
  // because file inputs cannot be set programmatically for security.
  certSignatureImg.src = "sig1.png";

  onInputChange();
});

/* =========================================================
   ✅ 16) Init (run once when page loads)
   ---------------------------------------------------------
   - Fill placeholders
   - Run validation once so UI is correct from the start
   ========================================================= */
onInputChange();
