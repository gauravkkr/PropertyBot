// ----------------------
//  NoBrokerage AI Backend (Final Multi-CSV + Gemini AI + Step 2 Enhanced)
// ----------------------

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import csv from "csv-parser";
import path from "path";
import { fileURLToPath } from "url";
import { parseUserQuery } from "./utils/queryParser.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ESM helpers
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ----------------------
// Initialize Gemini AI
// ----------------------
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ----------------------
// Utility: Load CSV Files
// ----------------------
const loadCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (data) => results.push(data))
      .on("end", () => resolve(results))
      .on("error", (err) => reject(err));
  });
};

let allData = {
  projects: [],
  addresses: [],
  configs: [],
  variants: [],
};

(async () => {
  try {
    console.log("📦 Loading all CSV files...");

    const dataDir = path.join(__dirname, "data");
    allData.projects = await loadCSV(path.join(dataDir, "project.csv"));
    allData.addresses = await loadCSV(path.join(dataDir, "ProjectAddress.csv"));
    allData.configs = await loadCSV(path.join(dataDir, "ProjectConfiguration.csv"));
    allData.variants = await loadCSV(
      path.join(dataDir, "ProjectConfigurationVariant.csv")
    );

    console.log("✅ All CSVs loaded successfully!");
    console.log(
      `📊 Projects: ${allData.projects.length}, Addresses: ${allData.addresses.length}, Configs: ${allData.configs.length}, Variants: ${allData.variants.length}`
    );
  } catch (err) {
    console.error("❌ Error loading CSVs:", err);
  }
})();

// ----------------------
// Root Route
// ----------------------
app.get("/", (req, res) => {
  res.send("🚀 NoBrokerage AI Backend with Gemini is running successfully!");
});

// ----------------------
// Helper: Normalize price strings to number
// ----------------------
function normalizePrice(value) {
  if (!value) return null;
  const str = value.toString().replace(/[₹,]/g, "").trim().toLowerCase();

  if (str.includes("cr") || str.includes("crore")) {
    return parseFloat(str) * 10000000;
  } else if (str.includes("lakh")) {
    return parseFloat(str) * 100000;
  }

  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

// ----------------------
// Helper: Merge All CSV Data
// ----------------------
function mergeData() {
  return allData.projects.map((p) => {
    const address = allData.addresses.find(
      (a) => a.projectId === p.id || a.ProjectId === p.id
    );
    const config = allData.configs.find(
      (c) => c.projectId === p.id || c.ProjectId === p.id
    );
    const variant = allData.variants.find(
      (v) => v.projectId === p.id || v.ProjectId === p.id
    );

    // Step 2 enhancement: robust price extraction
    const rawPrice =
      variant?.price ||
      variant?.startingPrice ||
      variant?.minPrice ||
      config?.Price ||
      config?.StartingPrice ||
      p.Price ||
      p.StartingPrice ||
      null;

    const normalizedPrice = normalizePrice(rawPrice);

    return {
      ProjectName:
        p.name || p.projectName || p["Project Name"] || "Unnamed Project",
      City:
        address?.fullAddress?.split(",").pop()?.trim() ||
        address?.City ||
        p.City ||
        "Unknown City",
      Landmark: address?.landmark || "",
      FullAddress: address?.fullAddress || "",
      Configuration:
        config?.type ||
        config?.Configuration ||
        variant?.customBHK ||
        variant?.Configuration ||
        "N/A",
      Price: normalizedPrice || "N/A",
    };
  });
}

// ----------------------
// AI Chat Route (Gemini + Enhanced Filtering)
// ----------------------
app.post("/api/chat", async (req, res) => {
  try {
    if (!allData.projects.length) {
      return res.status(500).json({ error: "Data not loaded yet." });
    }

    const userQuery = req.body.message;
    if (!userQuery) {
      return res.status(400).json({ error: "Message is required." });
    }

    const { city, bhk, price } = parseUserQuery(userQuery);
    console.log("🧩 Parsed Query:", { city, bhk, price });

    const mergedData = mergeData();

    let filtered = mergedData.filter((p) => p.City && p.Configuration);

    if (city) {
      filtered = filtered.filter((p) =>
        p.City.toLowerCase().includes(city.toLowerCase())
      );
    }
    if (bhk) {
      filtered = filtered.filter((p) =>
        p.Configuration.toLowerCase().includes(bhk.toLowerCase())
      );
    }
    if (price) {
      const numericPrice = normalizePrice(price);
      filtered = filtered.filter(
        (p) => typeof p.Price === "number" && p.Price <= numericPrice
      );
    }

    console.log(`🔍 Filtered ${filtered.length} matching results`);

    const propertyText =
      filtered.length > 0
        ? filtered
            .slice(0, 5)
            .map(
              (p, i) =>
                `${i + 1}. ${p.ProjectName} in ${p.City} (${p.Configuration}) - ₹${
                  typeof p.Price === "number"
                    ? p.Price.toLocaleString("en-IN")
                    : "N/A"
                }`
            )
            .join("\n")
        : "No matching properties found.";

    const prompt = `
You are a property assistant for NoBrokerage.com.
User query: "${userQuery}"

Here are matching results from our database:
${propertyText}

Write a friendly, short and helpful summary (2-3 lines). 
If no results are found, suggest how to refine the query (e.g., increase budget or change location).
`;

    let aiSummary = "";
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const result = await model.generateContent(prompt);
      aiSummary = result.response.text();
      console.log("🤖 Gemini Summary:", aiSummary);
    } catch (aiErr) {
      console.warn("⚠️ Gemini API failed:", aiErr.message);
      aiSummary =
        filtered.length > 0
          ? `Found ${filtered.length} properties matching your request. Showing top ${Math.min(
              5,
              filtered.length
            )}.`
          : "No matching properties found. Try changing filters.";
    }

    res.json({
      summary: aiSummary,
      results: filtered.slice(0, 5),
    });
  } catch (err) {
    console.error("❌ Error in /api/chat:", err);
    res.status(500).json({ error: "Server error. Try again later." });
  }
});

// ----------------------
//  Start Server
// ----------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 NoBrokerage AI + Gemini running on port ${PORT}`)
);
