import { MongoClient } from "mongodb";
import fs from "fs-extra";
import { Parser } from "json2csv";

const MONGO_URI = process.argv[2];
const OUTPUT_DIR = "./mongo-export";

async function exportDatabase() {
    if (!MONGO_URI) {
        console.log("Usage: node exportMongo.js <MONGODB_URI>");
        process.exit(1);
    }

    const client = new MongoClient(MONGO_URI);

    try {
        await client.connect();
        console.log("Connected to MongoDB");

        const admin = client.db().admin();
        const dbs = await admin.listDatabases();

        for (const dbInfo of dbs.databases) {
            const dbName = dbInfo.name;

            if (["admin", "local", "config"].includes(dbName)) continue;

            console.log(`Exporting database: ${dbName}`);

            const db = client.db(dbName);
            const collections = await db.listCollections().toArray();

            for (const col of collections) {
                const collectionName = col.name;

                console.log(`Exporting collection: ${collectionName}`);

                const collection = db.collection(collectionName);
                const docs = await collection.find({}).toArray();

                if (!docs.length) continue;

                const folder = `${OUTPUT_DIR}/${dbName}`;
                await fs.ensureDir(folder);

                // JSON export
                await fs.writeJson(
                    `${folder}/${collectionName}.json`,
                    docs,
                    { spaces: 2 }
                );

                // CSV export
                const parser = new Parser();
                const csv = parser.parse(docs);

                await fs.writeFile(
                    `${folder}/${collectionName}.csv`,
                    csv
                );

                console.log(`Saved JSON + CSV`);
            }
        }

        console.log("Export completed!");
    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}

exportDatabase();