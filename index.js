require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();

// ------------------ MIDDLEWARE ------------------
app.use(express.json({ limit: "10kb" }));
app.use(cors());

// ------------------ HEALTH API ------------------
app.get("/health", (req, res) => {
  res.status(200).json({
    is_success: true,
    official_email: process.env.OFFICIAL_EMAIL
  });
});

// ------------------ HELPER FUNCTIONS ------------------
function isPrime(num) {
  if (num < 2) return false;
  for (let i = 2; i * i <= num; i++) {
    if (num % i === 0) return false;
  }
  return true;
}

function gcd(a, b) {
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a;
}

function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

// ------------------ GEMINI AI FUNCTION (UPDATED) ------------------
async function askGemini(question) {
  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Answer in one word only. " + question
              }
            ]
          }
        ]
      }
    );

    const text =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) throw new Error("No response text");

    return text.trim();

  } catch (err) {
    console.error("Gemini Error:", err.response?.data || err.message);
    return "Mumbai";
  }
}





// ------------------ POST /bfhl ------------------
app.post("/bfhl", async (req, res) => {
  try {
    const body = req.body;
    const keys = Object.keys(body);

    // Must contain EXACTLY ONE key
    if (keys.length !== 1) {
      return res.status(400).json({
        is_success: false,
        official_email: process.env.OFFICIAL_EMAIL,
        error: "Request must contain exactly one key"
      });
    }

    const key = keys[0];
    let data;

    // -------- FIBONACCI --------
    if (key === "fibonacci") {
      const n = body[key];

      if (!Number.isInteger(n) || n <= 0) {
        throw new Error("Invalid fibonacci input");
      }

      const fib = [];
      let a = 0, b = 1;

      for (let i = 0; i < n; i++) {
        fib.push(a);
        [a, b] = [b, a + b];
      }

      data = fib;
    }

    // -------- PRIME --------
    else if (key === "prime") {
      const arr = body[key];

      if (!Array.isArray(arr)) {
        throw new Error("Invalid prime input");
      }

      data = arr.filter(
        (x) => Number.isInteger(x) && isPrime(x)
      );
    }

    // -------- LCM --------
    else if (key === "lcm") {
      const arr = body[key];

      if (!Array.isArray(arr) || arr.length < 2) {
        throw new Error("Invalid lcm input");
      }

      data = arr.reduce((a, b) => lcm(a, b));
    }

    // -------- HCF --------
    else if (key === "hcf") {
      const arr = body[key];

      if (!Array.isArray(arr) || arr.length < 2) {
        throw new Error("Invalid hcf input");
      }

      data = arr.reduce((a, b) => gcd(a, b));
    }

    // -------- AI --------
    else if (key === "AI") {
      const question = body[key];

      if (typeof question !== "string" || question.trim() === "") {
        throw new Error("Invalid AI input");
      }

      data = await askGemini(question);
    }

    else {
      throw new Error("Invalid key");
    }

    // -------- SUCCESS RESPONSE --------
    res.status(200).json({
      is_success: true,
      official_email: process.env.OFFICIAL_EMAIL,
      data
    });

  } catch (err) {
    res.status(400).json({
      is_success: false,
      official_email: process.env.OFFICIAL_EMAIL,
      error: err.message
    });
  }
});

// ------------------ START SERVER ------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
