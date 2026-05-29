import bcrypt from "bcryptjs";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { Merchant } from "@/models/Merchant";
import { Worker } from "@/models/Worker";

type SeedWorker = {
  name: string;
  dailyWageRate: number;
  openingBalance: number;
};

const seedWorkers: readonly SeedWorker[] = [
  { name: "Ramesh Kumar", dailyWageRate: 850, openingBalance: 1_500 },
  { name: "Suresh Naik", dailyWageRate: 900, openingBalance: 900 },
  { name: "Anjali Patil", dailyWageRate: 780, openingBalance: 1_250 },
  { name: "Imran Shaikh", dailyWageRate: 920, openingBalance: 700 },
] as const;

const demoMerchantEmail = "demo@businessflow.local";
const demoMerchantPassword = "BusinessFlow123!";
const demoMerchantShopName = "BusinessFlow Demo Shop";

function loadEnvironmentFile(filePath: string): void {
  if (!existsSync(filePath)) {
    return;
  }

  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const equalsIndex = line.indexOf("=");
    if (equalsIndex <= 0) {
      continue;
    }

    const key = line.slice(0, equalsIndex).trim();
    const value = line.slice(equalsIndex + 1).trim();

    if (!(key in process.env)) {
      process.env[key] = value.replace(/^['\"]|['\"]$/g, "");
    }
  }
}

async function ensureDemoMerchant(): Promise<{ _id: mongoose.Types.ObjectId; email: string }> {
  const existingMerchant = await Merchant.findOne({ email: demoMerchantEmail });

  if (existingMerchant) {
    return {
      _id: existingMerchant._id,
      email: existingMerchant.email,
    };
  }

  const password = await bcrypt.hash(demoMerchantPassword, 12);
  const merchant = await Merchant.create({
    shopName: demoMerchantShopName,
    email: demoMerchantEmail,
    password,
  });

  return {
    _id: merchant._id,
    email: merchant.email,
  };
}

async function main(): Promise<void> {
  const projectRoot = resolve(process.cwd());
  loadEnvironmentFile(resolve(projectRoot, ".env"));
  loadEnvironmentFile(resolve(projectRoot, ".env.local"));

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined.");
  }

  await mongoose.connect(mongoUri, {
    bufferCommands: false,
  });

  const demoMerchant = await ensureDemoMerchant();

  const result = await Worker.bulkWrite(
    seedWorkers.map((worker) => ({
      updateOne: {
        filter: {
          merchantId: demoMerchant._id,
          name: worker.name,
        },
        update: {
          $set: {
            merchantId: demoMerchant._id,
            dailyWageRate: worker.dailyWageRate,
            openingBalance: worker.openingBalance,
            totalDue: worker.openingBalance,
            active: true,
          },
          $setOnInsert: {
            name: worker.name,
          },
        },
        upsert: true,
      },
    }))
  );

  console.log(
    [
      `Seeded merchant ${demoMerchant.email} with password ${demoMerchantPassword}`,
      `Seeded workers: matched=${result.matchedCount}, modified=${result.modifiedCount}, upserted=${result.upsertedCount}`,
    ].join("\n")
  );

  await mongoose.disconnect();
}

main().catch(async (error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  await mongoose.disconnect().catch(() => undefined);
  process.exitCode = 1;
});