const form = document.getElementById("chatForm");
const input = document.getElementById("prompt");
const messages = document.getElementById("messages");

function add(text, kind) {
  const el = document.createElement("div");
  el.className = "bubble " + kind;
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

async function submit(text) {
  const value = (text || "").trim();
  if (!value) return;

  add(value, "user");
  input.value = "";

  const pending = document.createElement("div");
  pending.className = "bubble assistant";
  pending.textContent = "Gondolkodom…";
  messages.appendChild(pending);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: value })
    });

    const data = await response.json();
    pending.textContent = response.ok
      ? data.answer
      : (data.error || "Hiba történt.");
  } catch (error) {
    pending.textContent = "Nem sikerült elérni a Péntek szerverét.";
  }

  messages.scrollTop = messages.scrollHeight;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  submit(input.value);
});

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => submit(button.dataset.prompt));
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}