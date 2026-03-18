import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs/promises";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/scenarios", async (req, res) => {
    try {
      const filePath = path.join(process.cwd(), "tests", "scenarios.json");
      const content = await fs.readFile(filePath, "utf-8");
      res.send(content);
    } catch (error) {
      res.status(404).send("Scenarios not found");
    }
  });

  app.get("/api/files/:filename", async (req, res) => {
    try {
      const { filename } = req.params;
      const filePath = path.join(process.cwd(), "data", filename);
      const content = await fs.readFile(filePath, "utf-8");
      res.send(content);
    } catch (error) {
      res.status(404).send("File not found");
    }
  });

  app.get("/api/logs/:service", async (req, res) => {
    try {
      const { service } = req.params;
      const filePath = path.join(process.cwd(), "data", "logs", `${service}.log`);
      const content = await fs.readFile(filePath, "utf-8");
      res.send(content);
    } catch (error) {
      res.status(404).send("Log not found");
    }
  });

  app.post("/api/report", async (req, res) => {
    try {
      const { report, actionItems } = req.body;
      await fs.writeFile(path.join(process.cwd(), "incident_report.md"), report);
      await fs.writeFile(path.join(process.cwd(), "action_items.json"), JSON.stringify(actionItems, null, 2));
      res.send({ status: "ok" });
    } catch (error) {
      res.status(500).send("Failed to save report");
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
