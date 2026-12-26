import { DataAPIClient } from "@datastax/astra-db-ts";
import { PuppeteerWebBaseLoader } from "@langchain/community/document_loaders/web/puppeteer";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import "dotenv/config";

type SimilarityMetric = "dot_product" | "cosine" | "euclidean";

const {
    ASTRA_DB_NAMESPACE,
    ASTRA_DB_COLLECTION,
    ASTRA_DB_API_ENDPOINT,
    ASTRA_DB_APPLICATION_TOKEN,
} = process.env;

const financialData = [
    "https://en.wikipedia.org/wiki/Financial_technology",
    "https://en.wikipedia.org/wiki/Digital_banking",
    "https://en.wikipedia.org/wiki/Financial_crisis",
    "https://en.wikipedia.org/wiki/Financial_regulation",
    "https://en.wikipedia.org/wiki/Financial_institutions",
    "https://en.wikipedia.org/wiki/Financial_instruments",
    "https://en.wikipedia.org/wiki/Financial_markets",
    "https://en.wikipedia.org/wiki/Mobile_payment",
    "https://en.wikipedia.org/wiki/Electronic_funds_transfer",
    "https://en.wikipedia.org/wiki/Fraud_detection",
];

const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
const db = client.db(ASTRA_DB_API_ENDPOINT!, { keyspace: ASTRA_DB_NAMESPACE });

const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 512,
    chunkOverlap: 100,
});

// Astra generates the embeddings itself (free NVIDIA model), so no OpenAI key is needed.
const createCollection = async (metric: SimilarityMetric = "cosine") => {
    // Drop any old collection (e.g. the one created earlier with 1536-dim OpenAI vectors).
    const existing = await db.listCollections({ nameOnly: true });
    if (existing.includes(ASTRA_DB_COLLECTION!)) {
        await db.dropCollection(ASTRA_DB_COLLECTION!);
        console.log(`Dropped old collection ${ASTRA_DB_COLLECTION}`);
    }

    const res = await db.createCollection(ASTRA_DB_COLLECTION!, {
        vector: {
            metric,
            service: {
                provider: "nvidia",
                modelName: "NV-Embed-QA",
            },
        },
    });
    console.log(res);
};

const loadSampleData = async () => {
    const collection = db.collection(ASTRA_DB_COLLECTION!);
    const BATCH_SIZE = 20;

    for (const url of financialData) {
        console.log(`Scraping ${url}`);
        const content = await ScrapePage(url);
        const chunks = await splitter.splitText(content);

        for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
            const batch = chunks.slice(i, i + BATCH_SIZE).map((chunk) => ({
                $vectorize: chunk,
                text: chunk,
            }));
            const res = await collection.insertMany(batch);
            console.log(`Inserted ${res.insertedCount} chunks from ${url}`);
        }
    }
};

const ScrapePage = async (url: string) => {
    const loader = new PuppeteerWebBaseLoader(url, {
        launchOptions: {
            headless: true,
        },
        gotoOptions: {
            waitUntil: "domcontentloaded",
        },
        evaluate: async (page, browser) => {
            const result = await page.evaluate(() => document.body.innerHTML);
            await browser.close();
            return result;
        },
    });
    return ((await loader.scrape()) ?? "").replace(/<[^>]*>?/gm, "");
};

createCollection()
    .then(() => loadSampleData())
    .catch((err) => {
        console.error(err);
        process.exit(1);
    });
