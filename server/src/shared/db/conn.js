import mongoose from "mongoose";
import env from "../config/envConfigSetup.js";
const num = (v, fallback) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const connDB = async () => {
  mongoose.connection.on("error", (err) => {
    console.error(`[ERROR] MongoDB connection error:`, err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.log(`[WARN] MongoDB disconnected. Attempting to reconnect...`);
  });

  try {
    console.log(`[INFO] Attempting to connect to database`);
    // dbName option instead of `${DB_URI}/${DB_NAME}`: works whether or not
    // DB_URI carries a path/query (e.g. ?retryWrites=...), so moving the DB to
    // another host needs only env changes. dbName overrides any path in the URI.
    // Pool/timeout keys are optional; defaults are the previous fixed values.
    await mongoose.connect(env.DB_URI, {
      dbName: env.DB_NAME,
      maxPoolSize: num(env.DB_MAX_POOL, 10),
      minPoolSize: num(env.DB_MIN_POOL, 2),
      socketTimeoutMS: num(env.DB_SOCKET_TIMEOUT_MS, 45000),
    });

    console.log(`${env.NODE_ENV} Database connected successfully`);
  } catch (error) {
    console.error(
      `[CRITICAL] Initial MongoDB Connection Failed:`,
      error.message,
    );
    process.exit(1);
  }
};
export default connDB;
