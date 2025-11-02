# AI-Powered Web Content Analyzer

A powerful web scraper that analyzes websites using AI to generate summaries and improvement suggestions. Built with Puppeteer and Hugging Face's AI models.

## 🌟 Features

- Multi-threaded web scraping using puppeteer-cluster
- Content extraction using Mozilla's Readability
- AI-powered content summarization using BART-large-CNN
- SEO & UX improvement suggestions using Falcon-7b
- Stealth mode to avoid detection
- Configurable concurrency and timeout settings
- JSON output format
- Environment variable configuration

## 🔧 Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- A Hugging Face API key or any Ai Key

## 📦 Installation

1. Clone the repository:
```bash
git clone https://github.com/kingdavidmiles/WebAnalyzerPro
cd web-scraper
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
CONCURRENCY=10
URLS_FILE=urls.txt
HF_API_KEY=your_huggingface_api_key
JSON_FILE=summaries.json
```

## 🚀 Usage

1. Add your target URLs to `urls.txt` (one URL per line):
```txt
https://example1.com
https://example2.com
```

2. Run the scraper:
```bash
node index.js
```

3. Check the results in `summaries.json`

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `CONCURRENCY` | Number of parallel scraping threads | 3 |
| `URLS_FILE` | Input file containing URLs | urls.txt |
| `JSON_FILE` | Output file for results | summaries.json |
| `HF_API_KEY` | Hugging Face API key or any AI Key | Required |

### AI Models

The project uses two Hugging Face models:
- `facebook/bart-large-cnn` for text summarization
- `tiiuae/falcon-7b-instruct` for improvement suggestions

## 📄 Output Format

The scraper generates a JSON file with the following structure:
```json
[
  {
    "url": "https://example.com",
    "title": "Page Title",
    "description": "AI-generated summary",
    "improvements": [
      "Improvement suggestion 1",
      "Improvement suggestion 2",
      ...
    ]
  }
]
```

## ⚠️ Error Handling

- Failed scrapes are logged to console
- Timeout is set to 3 minutes per URL
- Failed items are included in output with error indicators

## 🛡️ Anti-Detection Features

- Uses puppeteer-extra-plugin-stealth
- Custom User-Agent
- Configurable viewport
- Built-in delays
- Headless browser mode

## 📝 Dependencies

- puppeteer & puppeteer-cluster: Web scraping
- @mozilla/readability: Content extraction
- axios: API requests
- cheerio: HTML parsing
- dotenv: Environment configuration
- jsdom: DOM manipulation

## 🤝 Contributing

Feel free to submit issues, fork the repository and create pull requests.

## 📜 License

ISC

## 🔐 Security

- Never commit your `.env` file
- Keep your Hugging Face API key private
- Respect websites' robots.txt and terms of service