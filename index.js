const { Cluster } = require("puppeteer-cluster");
const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const { Readability } = require("@mozilla/readability");
const { JSDOM } = require("jsdom");
const cheerio = require("cheerio");
const fs = require("fs");
const axios = require("axios");
const dotenv = require("dotenv");

dotenv.config();
puppeteer.use(StealthPlugin());

// 🧩 CONFIG
const CONCURRENCY = parseInt(process.env.CONCURRENCY || "3");
const JSON_FILE = process.env.JSON_FILE || "summaries.json";
const URLS_FILE = process.env.URLS_FILE || "urls.txt";
const HF_API_KEY = process.env.HF_API_KEY;

// ✅ Main models (tested working on Hugging Face)
const HF_SUMMARY_MODEL = "facebook/bart-large-cnn";
const HF_IMPROVEMENT_MODEL = "tiiuae/falcon-7b-instruct";

const HF_SUMMARY_URL = `https://api-inference.huggingface.co/models/${HF_SUMMARY_MODEL}`;
const HF_IMPROVEMENT_URL = `https://api-inference.huggingface.co/models/${HF_IMPROVEMENT_MODEL}`;

const urls = fs
  .readFileSync(URLS_FILE, "utf-8")
  .split("\n")
  .map((u) => u.trim())
  .filter(Boolean);

let results = [];

// 🧠 Summarize content
async function summarizeText(text) {
  try {
    const response = await axios.post(
      HF_SUMMARY_URL,
      { inputs: text.slice(0, 2500) },
      {
        headers: {
          Authorization: `Bearer ${HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 120000,
      }
    );

    return (
      response.data[0]?.summary_text ||
      response.data[0]?.generated_text ||
      text.slice(0, 500)
    );
  } catch (err) {
    console.error("⚠️ Summarization failed:", err.response?.status, err.message);
    return text.slice(0, 500);
  }
}

// 💡 Generate improvements (structured array + enforced bullet cleanup)
async function generateImprovements(text, summary) {
  const prompt = `
You are an expert UX/UI, SEO, and digital strategy analyst.

Analyze the following website content and summary, then list 5-10 short, actionable improvements.

Each item should be concise and start with an action verb (e.g. "Add", "Improve", "Enhance", "Optimize").

Return ONLY numbered bullet points. No intro, no explanation.

---

Website Summary:
${summary}

Website Content (trimmed):
${text.slice(0, 1500)}

Return format example:
1. Add descriptive alt text to all images.
2. Improve hero section with a clear value proposition.
3. Optimize page speed by compressing images.
4. Simplify navigation menu for better user flow.
5. Include testimonials for social proof.
`;

  try {
    const response = await axios.post(
      HF_IMPROVEMENT_URL,
      { inputs: prompt },
      {
        headers: {
          Authorization: `Bearer ${HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 120000,
      }
    );

    let raw =
      response.data[0]?.generated_text ||
      response.data[0]?.summary_text ||
      "";

    // 🧹 Clean and extract numbered lines
    raw = raw.replace(/(\r\n|\n|\r)/gm, " ");
    const improvements = raw
      .split(/(?=\d+\.)/) // Split on numbered points
      .map((i) => i.replace(/^\d+\.\s*/, "").trim())
      .filter(
        (i) =>
          i.length > 3 &&
          !i.startsWith("You are") &&
          !i.toLowerCase().includes("website summary")
      );

    // Fallback
    return improvements.length
      ? improvements
      : ["Add a clear CTA above the fold.", "Improve content readability.", "Optimize for SEO."];
  } catch (err) {
    console.error("⚠️ Improvement generation failed:", err.message);
    return ["Could not generate improvements."];
  }
}


// 🕸️ MAIN SCRAPER
(async () => {
  const cluster = await Cluster.launch({
    puppeteer,
    concurrency: Cluster.CONCURRENCY_CONTEXT,
    maxConcurrency: CONCURRENCY,
    puppeteerOptions: {
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    },
    timeout: 180000, // 3 min per job
  });

  cluster.on("taskerror", (err, data) => {
    console.error(`❌ Error scraping ${data}: ${err.message}`);
  });

  await cluster.task(async ({ page, data: url }) => {
    try {
      console.log(`🌐 Scraping: ${url}`);
      await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
      );
      await page.setViewport({ width: 1366, height: 768 });

      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 180000 });
      await new Promise((r) => setTimeout(r, 4000));

      const html = await page.content();
      const $ = cheerio.load(html);

      const dom = new JSDOM(html, { url });
      const reader = new Readability(dom.window.document);
      const article = reader.parse();

      const title =
        article?.title || $("title").text().trim() || "No title found";
      const rawText =
        article?.textContent?.replace(/\s+/g, " ").trim().slice(0, 2000) ||
        $("p").text().replace(/\s+/g, " ").trim().slice(0, 2000) ||
        "No content extracted";

      const summary = await summarizeText(rawText);
      const improvements = await generateImprovements(rawText, summary);

      results.push({
        url,
        title,
        description: summary,
        improvements,
      });

      console.log(`✅ Done: ${url}`);
    } catch (err) {
      console.error(`⚠️ Failed to scrape ${url}: ${err.message}`);
      results.push({
        url,
        title: "Error",
        description: "-",
        improvements: ["-"],
      });
    }
  });

  for (const url of urls) cluster.queue(url);

  await cluster.idle();
  await cluster.close();

  fs.writeFileSync(JSON_FILE, JSON.stringify(results, null, 2));
  console.log(`🎯 All done! Results saved to ${JSON_FILE}`);
})();
