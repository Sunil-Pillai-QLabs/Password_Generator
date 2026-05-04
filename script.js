const CHARSETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/|~",
};

const AMBIGUOUS_CHARS = new Set(["O", "0", "l", "1", "I"]);

const form = document.getElementById("generatorForm");
const output = document.getElementById("passwordOutput");
const copyBtn = document.getElementById("copyBtn");
const lengthRange = document.getElementById("lengthRange");
const lengthValue = document.getElementById("lengthValue");
const errorText = document.getElementById("errorText");
const strengthBar = document.getElementById("strengthBar");
const strengthLabel = document.getElementById("strengthLabel");

const includeUpper = document.getElementById("includeUpper");
const includeLower = document.getElementById("includeLower");
const includeNumbers = document.getElementById("includeNumbers");
const includeSymbols = document.getElementById("includeSymbols");
const excludeAmbiguous = document.getElementById("excludeAmbiguous");
const noConsecutive = document.getElementById("noConsecutive");

lengthRange.addEventListener("input", () => {
  lengthValue.textContent = lengthRange.value;
});

copyBtn.addEventListener("click", async () => {
  if (!output.value) {
    setError("Generate a password first.");
    return;
  }

  try {
    await navigator.clipboard.writeText(output.value);
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = "Copy";
    }, 1200);
  } catch (error) {
    setError("Clipboard is not available in this browser context.");
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  setError("");

  const options = {
    length: Number(lengthRange.value),
    includeUpper: includeUpper.checked,
    includeLower: includeLower.checked,
    includeNumbers: includeNumbers.checked,
    includeSymbols: includeSymbols.checked,
    excludeAmbiguous: excludeAmbiguous.checked,
    noConsecutive: noConsecutive.checked,
  };

  const generated = generatePassword(options);
  if (!generated.ok) {
    output.value = "";
    updateStrength("", options);
    setError(generated.error);
    return;
  }

  output.value = generated.password;
  updateStrength(generated.password, options);
});

function generatePassword(options) {
  let pools = [];

  if (options.includeUpper) {
    pools.push(CHARSETS.upper);
  }
  if (options.includeLower) {
    pools.push(CHARSETS.lower);
  }
  if (options.includeNumbers) {
    pools.push(CHARSETS.numbers);
  }
  if (options.includeSymbols) {
    pools.push(CHARSETS.symbols);
  }

  if (pools.length === 0) {
    return { ok: false, error: "Select at least one character type." };
  }

  if (options.excludeAmbiguous) {
    pools = pools.map((pool) =>
      [...pool].filter((char) => !AMBIGUOUS_CHARS.has(char)).join("")
    );
  }

  if (pools.some((pool) => pool.length === 0)) {
    return {
      ok: false,
      error: "Your current options leave no valid characters in one set.",
    };
  }

  const allChars = pools.join("");
  const requiredChars = pools.map((pool) => pickRandom(pool));
  const remainingLength = options.length - requiredChars.length;

  if (remainingLength < 0) {
    return {
      ok: false,
      error: "Length is too short for selected constraints.",
    };
  }

  const passwordChars = [...requiredChars];
  let guard = 0;

  while (passwordChars.length < options.length && guard < 5000) {
    const nextChar = pickRandom(allChars);
    const prevChar = passwordChars[passwordChars.length - 1];

    if (options.noConsecutive && prevChar === nextChar) {
      guard += 1;
      continue;
    }

    passwordChars.push(nextChar);
  }

  if (passwordChars.length !== options.length) {
    return {
      ok: false,
      error: "Could not satisfy constraints. Try changing options.",
    };
  }

  shuffle(passwordChars);
  return { ok: true, password: passwordChars.join("") };
}

function updateStrength(password, options) {
  if (!password) {
    strengthBar.style.background = "linear-gradient(90deg, #334155, #334155)";
    strengthLabel.textContent = "Strength: --";
    return;
  }

  let score = 0;

  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (options.includeUpper) score += 1;
  if (options.includeLower) score += 1;
  if (options.includeNumbers) score += 1;
  if (options.includeSymbols) score += 1;
  if (options.noConsecutive) score += 1;
  if (options.excludeAmbiguous) score += 0.5;

  if (score < 3) {
    strengthBar.style.background = "linear-gradient(90deg, #f43f5e 35%, #334155 35%)";
    strengthLabel.textContent = "Strength: Weak";
  } else if (score < 5.5) {
    strengthBar.style.background = "linear-gradient(90deg, #f59e0b 65%, #334155 65%)";
    strengthLabel.textContent = "Strength: Medium";
  } else {
    strengthBar.style.background = "linear-gradient(90deg, #34d399 100%, #34d399 100%)";
    strengthLabel.textContent = "Strength: Strong";
  }
}

function pickRandom(characters) {
  const randomIndex = Math.floor(Math.random() * characters.length);
  return characters[randomIndex];
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function setError(message) {
  errorText.textContent = message;
}

form.requestSubmit();
