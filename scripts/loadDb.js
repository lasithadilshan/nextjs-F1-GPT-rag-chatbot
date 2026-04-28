const { DataAPIClient } = require("@datastax/astra-db-ts");
const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");
const OpenAI = require("openai").default;
const puppeteer = require("puppeteer");
require("dotenv").config();

const {
  ASTRA_DB_NAMESPACE,
  ASTRA_DB_COLLECTION,
  ASTRA_DB_API_ENDPOINT,
  ASTRA_DB_APPLICATION_TOKEN,
  OPENAI_API_KEY,
} = process.env;

const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

const f1Data = [
  "https://en.wikipedia.org/wiki/Formula_One",
  "https://en.wikipedia.org/wiki/2024_Formula_One_World_Championship",
  "https://en.wikipedia.org/wiki/2023_Formula_One_World_Championship",
  "https://en.wikipedia.org/wiki/List_of_Formula_One_World_Drivers%27_Champions",
  "https://en.wikipedia.org/wiki/List_of_Formula_One_circuits",
  "https://en.wikipedia.org/wiki/Max_Verstappen",
  "https://en.wikipedia.org/wiki/Lewis_Hamilton",
  "https://en.wikipedia.org/wiki/Scuderia_Ferrari",
  "https://en.wikipedia.org/wiki/Mercedes-AMG_Petronas_Formula_One_Team",
  "https://en.wikipedia.org/wiki/Red_Bull_Racing",
];

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 512,
  chunkOverlap: 100,
});

const createCollection = async (collection) => {
  const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
  const db = client.db(ASTRA_DB_API_ENDPOINT, {
    namespace: ASTRA_DB_NAMESPACE,
  });

  try {
    await db.createCollection(collection, {
      vector: {
        dimension: 1536,
        metric: "dot_product",
      },
    });
    console.log(`Created collection: ${collection}`);
  } catch (err) {
    console.log(`Collection ${collection} already exists, skipping creation.`);
  }

  return db.collection(collection);
};

const scrapePageWithPuppeteer = async (url) => {
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });
    const text = await page.evaluate(() => document.body.innerText);
    return text;
  } finally {
    await browser.close();
  }
};

const loadSampleData = async () => {
  const astraCollection = await createCollection(ASTRA_DB_COLLECTION);

  for await (const url of f1Data) {
    console.log(`\nScraping: ${url}`);
    let content;
    try {
      content = await scrapePageWithPuppeteer(url);
    } catch (err) {
      console.error(`Failed to scrape ${url}:`, err.message);
      continue;
    }

    const chunks = await splitter.splitText(content);
    console.log(`  Split into ${chunks.length} chunks`);

    let inserted = 0;
    for (const chunk of chunks) {
      let embedding;
      try {
        const response = await openai.embeddings.create({
          model: "text-embedding-3-small",
          input: chunk,
          encoding_format: "float",
        });
        embedding = response.data[0].embedding;
      } catch (err) {
        console.error(`  Failed to embed chunk:`, err.message);
        continue;
      }

      try {
        await astraCollection.insertOne({
          $vector: embedding,
          text: chunk,
          source: url,
        });
        inserted++;
      } catch (err) {
        console.error(`  Failed to insert chunk:`, err.message);
      }
    }
    console.log(`  Inserted ${inserted}/${chunks.length} chunks from ${url}`);
  }

  console.log("\nSeeding complete!");
};

loadSampleData().catch(console.error);
