import mongoose, { type Mongoose } from "mongoose";

type MongooseCache = {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const MONGODB_URI = process.env.MONGODB_URI;
const LOCAL_MONGODB_URI = process.env.MONGODB_URI_LOCAL ?? "mongodb://127.0.0.1:27017/businessflow";

const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cached = globalForMongoose.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalForMongoose.mongooseCache = cached;

export async function dbConnect(): Promise<Mongoose> {
  const mongoUri = MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined.");
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri, {
      bufferCommands: false,
    }).catch(async (error: unknown) => {
      const message = error instanceof Error ? error.message : "Unknown MongoDB connection error.";

      if (mongoUri.startsWith("mongodb+srv://") && message.includes("querySrv")) {
        try {
          cached.promise = mongoose.connect(LOCAL_MONGODB_URI, {
            bufferCommands: false,
          });
          return await cached.promise;
        } catch (localError) {
          const localMessage = localError instanceof Error ? localError.message : "Unknown local MongoDB connection error.";
          throw new Error(
            `Unable to connect to MongoDB Atlas or local MongoDB. Atlas error: ${message}. Local fallback error: ${localMessage}.`
          );
        }
      }

      throw new Error(`Unable to connect to MongoDB. ${message}`);
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}