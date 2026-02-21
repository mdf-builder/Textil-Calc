import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("textile.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS fabrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    width REAL NOT NULL,
    grammage REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS conversions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fabric_name TEXT,
    kg REAL,
    meters REAL,
    cost_per_kg REAL,
    cost_per_meter REAL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS package_conversions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    package_qty REAL,
    units_per_package REAL,
    total_cost REAL,
    cost_per_unit REAL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/fabrics", (req, res) => {
    const fabrics = db.prepare("SELECT * FROM fabrics ORDER BY name ASC").all();
    res.json(fabrics);
  });

  app.post("/api/fabrics", (req, res) => {
    const { name, width, grammage } = req.body;
    const result = db.prepare("INSERT INTO fabrics (name, width, grammage) VALUES (?, ?, ?)").run(name, width, grammage);
    res.json({ id: result.lastInsertRowid, name, width, grammage });
  });

  app.delete("/api/fabrics/:id", (req, res) => {
    db.prepare("DELETE FROM fabrics WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/history", (req, res) => {
    const conversions = db.prepare("SELECT * FROM conversions ORDER BY timestamp DESC LIMIT 20").all();
    const packages = db.prepare("SELECT * FROM package_conversions ORDER BY timestamp DESC LIMIT 20").all();
    res.json({ conversions, packages });
  });

  app.post("/api/history/conversion", (req, res) => {
    const { fabric_name, kg, meters, cost_per_kg, cost_per_meter } = req.body;
    db.prepare("INSERT INTO conversions (fabric_name, kg, meters, cost_per_kg, cost_per_meter) VALUES (?, ?, ?, ?, ?)").run(
      fabric_name, kg, meters, cost_per_kg, cost_per_meter
    );
    res.json({ success: true });
  });

  app.post("/api/history/package", (req, res) => {
    const { name, package_qty, units_per_package, total_cost, cost_per_unit } = req.body;
    db.prepare("INSERT INTO package_conversions (name, package_qty, units_per_package, total_cost, cost_per_unit) VALUES (?, ?, ?, ?, ?)").run(
      name, package_qty, units_per_package, total_cost, cost_per_unit
    );
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
