const modeSelect = document.querySelector("#mode");
const inputField = document.querySelector("#input");
const outputField = document.querySelector("#output");
const copyButton = document.querySelector("#copy");
const statusMessage = document.querySelector("#status");
let copyFeedbackTimeout;

const modeHints = {
  "text-to-binary": ["Enter text...", "UTF-8 bytes as binary"],
  "binary-to-text": ["Enter binary (groups of 8 bits or a continuous byte string)...", "Decoded text"],
  "decimal-to-binary": ["Enter a whole number...", "Binary integer"],
  "binary-to-decimal": ["Enter a binary integer...", "Decimal integer"],
  "hex-to-decimal": ["Enter a hexadecimal integer (for example, 2A or 0x2A)...", "Decimal integer"],
  "decimal-to-hex": ["Enter a whole number...", "Hexadecimal integer"]
};

function convert(value, mode) {
  const input = value.trim();
  if (!input) return "";

  switch (mode) {
    case "text-to-binary":
      return Array.from(new TextEncoder().encode(value))
        .map((byte) => byte.toString(2).padStart(8, "0"))
        .join(" ");

    case "binary-to-text": {
      const compact = input.replace(/\s+/g, "");
      if (!/^[01]+$/.test(compact) || compact.length % 8 !== 0) {
        throw new Error("Enter binary bytes with a total length divisible by 8.");
      }
      const bytes = compact.match(/.{8}/g).map((byte) => Number.parseInt(byte, 2));
      return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    }

    case "decimal-to-binary":
      if (!/^[+-]?\d+$/.test(input)) {
        throw new Error("Enter a whole decimal number.");
      }
      return BigInt(input).toString(2);

    case "binary-to-decimal":
      if (!/^[01]+$/.test(input)) {
        throw new Error("Use only 0 and 1 for a binary integer.");
      }
      return BigInt(`0b${input}`).toString(10);

    case "hex-to-decimal": {
      const match = input.match(/^([+-]?)(?:0x)?([0-9a-f]+)$/i);
      if (!match) {
        throw new Error("Enter a valid hexadecimal integer.");
      }
      const magnitude = BigInt(`0x${match[2]}`);
      return (match[1] === "-" ? -magnitude : magnitude).toString(10);
    }

    case "decimal-to-hex":
      if (!/^[+-]?\d+$/.test(input)) {
        throw new Error("Enter a whole decimal number.");
      }
      return BigInt(input).toString(16).toUpperCase();

    default:
      throw new Error("Choose a supported conversion.");
  }
}

function updateConversion() {
  window.clearTimeout(copyFeedbackTimeout);
  copyButton.textContent = "Copy Result";
  const [inputHint, outputHint] = modeHints[modeSelect.value];
  inputField.placeholder = inputHint;
  outputField.placeholder = outputHint;
  statusMessage.textContent = "";
  statusMessage.className = "status";

  try {
    outputField.value = convert(inputField.value, modeSelect.value);
    copyButton.disabled = outputField.value.length === 0;
  } catch (error) {
    outputField.value = "";
    copyButton.disabled = true;
    statusMessage.textContent = error.message;
    statusMessage.classList.add("error");
  }
}

modeSelect.addEventListener("change", updateConversion);
inputField.addEventListener("input", updateConversion);

copyButton.addEventListener("click", async () => {
  if (!outputField.value) return;

  try {
    await navigator.clipboard.writeText(outputField.value);
  } catch {
    const temporaryField = document.createElement("textarea");
    temporaryField.value = outputField.value;
    temporaryField.setAttribute("readonly", "");
    temporaryField.style.position = "fixed";
    temporaryField.style.opacity = "0";
    let copied = false;
    try {
      document.body.append(temporaryField);
      temporaryField.select();
      copied = document.execCommand("copy");
    } catch (error) {
      statusMessage.textContent = `Could not copy the result: ${error.message}`;
      statusMessage.className = "status error";
      return;
    } finally {
      temporaryField.remove();
    }
    if (!copied) {
      statusMessage.textContent = "Could not copy the result. Please select it and copy manually.";
      statusMessage.className = "status error";
      return;
    }
  }

  copyButton.textContent = "Copied!";
  statusMessage.textContent = "Result copied to clipboard.";
  statusMessage.className = "status success";
  copyFeedbackTimeout = window.setTimeout(() => {
    copyButton.textContent = "Copy Result";
    statusMessage.textContent = "";
    statusMessage.className = "status";
  }, 1600);
});
