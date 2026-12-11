const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const usage = new Map();

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

function allowed(ip) {
  const now = Date.now();
  const entry = usage.get(ip) || { start: now, count: 0 };
  if (now - entry.start > 600000) {
    entry.start = now;
    entry.count = 0;
  }
  entry.count++;
  usage.set(ip, entry);
  return entry.count <= 20;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, {
      ok: true,
      aiConfigured: Boolean(process.env.OPENAI_API_KEY)
    });
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    const ip = req.socket.remoteAddress || "unknown";

    if (!allowed(ip)) {
      return send(res, 429, { error: "Túl sok kérés. Próbáld később." });
    }

    if (!process.env.OPENAI_API_KEY) {
      return send(res, 503, { error: "Nincs beállítva az AI-kulcs." });
    }

    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 20000) {
          return send(res, 413, { error: "Túl hosszú üzenet." });
        }
      }

      const parsed = JSON.parse(body || "{}");
      const message = typeof parsed.message === "string"
        ? parsed.message.trim()
        : "";

      if (!message || message.length > 4000) {
        return send(res, 400, { error: "Írj be egy legfeljebb 4000 karakteres üzenetet." });
      }

      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + process.env.OPENAI_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          instructions: "A neved Péntek. Magyarul válaszolj egyszerűen, segítőkészen és tömören.",
          input: message,
          max_output_tokens: 700
        })
      });

      const result = await response.json();

      if (!response.ok) {
        console.error("OpenAI API hiba:", result.error?.message);
        return send(res, 502, { error: "Az AI-szolgáltatás hibát jelzett." });
      }

      const answer = (result.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      return send(res, 200, {
        answer: answer || "Nem érkezett válasz."
      });

    } catch (error) {
      console.error(error);
      return send(res, 400, { error: "Nem sikerült feldolgozni az üzenetet." });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, { error: "Nem támogatott kérés." });
  }

  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";

  const filePath = path.resolve(ROOT, "." + pathname);

  if (!filePath.startsWith(ROOT + path.sep)) {
    return send(res, 403, { error: "Tiltott elérés." });
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404);
      return res.end("Nem található.");
    }

    const types = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "application/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".webmanifest": "application/manifest+json"
    };

    res.writeHead(200, {
      "Content-Type": types[path.extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    res.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Péntek AI szerver fut a " + PORT + " porton.");
});