require("dotenv").config();
const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Neon Postgres connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// Test endpoint to verify DB connection
app.get("/api/test-db", async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query("SELECT NOW() as current_time");
    client.release();
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error("DB Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create stickers table for VAS app
app.post("/api/setup-stickers-db", async (req, res) => {
  try {
    const client = await pool.connect();
    await client.query(`
      CREATE TABLE IF NOT EXISTS stickers (
        id SERIAL PRIMARY KEY,
        sku VARCHAR(50) UNIQUE NOT NULL,
        group_num VARCHAR(10),
        description TEXT,
        pcs_cs VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    client.release();
    res.json({
      success: true,
      message: "Stickers table with group_num ready for VAS app",
    });
  } catch (err) {
    console.error("Table setup error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Add sample stickers with group
app.post("/api/add-sticker-samples", async (req, res) => {
  try {
    const client = await pool.connect();
    const samples = [
      {
        sku: "A001",
        group_num: "1",
        description: "Small Pack Stickers",
        pcs_cs: "50 Pcs",
      },
      {
        sku: "B001",
        group_num: "2",
        description: "Large Case Labels",
        pcs_cs: "100 Cs",
      },
      {
        sku: "C001",
        group_num: "3",
        description: "Medium Mixed Pack",
        pcs_cs: "24 Pcs/cs",
      },
      {
        sku: "D001",
        group_num: "4",
        description: "Mini Rolls",
        pcs_cs: "12 Pcs",
      },
      {
        sku: "E001",
        group_num: "5",
        description: "Bulk Sheets",
        pcs_cs: "200 Pcs/cs",
      },
    ];
    for (const sample of samples) {
      await client.query(
        `INSERT INTO stickers (sku, group_num, description, pcs_cs) 
         VALUES ($1, $2, $3, $4) 
         ON CONFLICT (sku) DO NOTHING`,
        [sample.sku, sample.group_num, sample.description, sample.pcs_cs],
      );
    }
    client.release();
    res.json({
      success: true,
      message: `Added/updated ${samples.length} sample stickers`,
    });
  } catch (err) {
    console.error("Sample insert error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get sticker data by SKU (for frontend auto-fill)
app.get("/api/sticker/:sku", async (req, res) => {
  const { sku } = req.params;
  try {
    const client = await pool.connect();
    let result = await client.query("SELECT * FROM stickers WHERE sku = $1", [
      sku.toUpperCase(),
    ]);
    client.release();

    if (result.rows.length > 0) {
      res.json({ success: true, sticker: result.rows[0] });
    } else {
      res.json({ success: false, message: "SKU not found" });
    }
  } catch (err) {
    console.error("SKU query error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Save VAS form submission to DB
app.post("/api/submit-vas", async (req, res) => {
  const {
    employeeName,
    group,
    sku,
    description,
    qty,
    pcsCs,
    startTime,
    endTime,
  } = req.body;
  try {
    const client = await pool.connect();
    const result = await client.query(
      `
      INSERT INTO vas_submissions (employee_name, group_num, sku, description, qty, pcs_cs, start_time, end_time)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `,
      [employeeName, group, sku, description, qty, pcsCs, startTime, endTime],
    );
    client.release();
    res.json({ success: true, submission: result.rows[0] });
  } catch (err) {
    console.error("Submit error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get recent VAS submissions
app.get("/api/vas-submissions", async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(
      "SELECT * FROM vas_submissions ORDER BY created_at DESC LIMIT 20",
    );
    client.release();
    res.json({ success: true, submissions: result.rows });
  } catch (err) {
    console.error("Submissions query error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create vas_submissions table
app.post("/api/setup-vas-table", async (req, res) => {
  try {
    const client = await pool.connect();
    await client.query(`
      CREATE TABLE IF NOT EXISTS vas_submissions (
        id SERIAL PRIMARY KEY,
        employee_name VARCHAR(100),
        group_num VARCHAR(10),
        sku VARCHAR(50),
        description TEXT,
        qty INTEGER,
        pcs_cs VARCHAR(50),
        start_time TIMESTAMP,
        end_time TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    client.release();
    res.json({ success: true, message: "VAS submissions table ready" });
  } catch (err) {
    console.error("VAS table setup error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Test connection: http://localhost:${PORT}/api/test-db`);
});
