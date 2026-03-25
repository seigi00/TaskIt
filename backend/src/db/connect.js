import mongoose from "mongoose";
import dns from "node:dns";

const connectWithUri = async () => {
  await mongoose.connect(process.env.MONGO_URI, {});
};

const applyDnsFallback = () => {
  const fallbackServers = (process.env.MONGO_DNS_SERVERS || "8.8.8.8,1.1.1.1")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (!fallbackServers.length) {
    return;
  }

  dns.setServers(fallbackServers);
  console.log(`Using fallback DNS servers for MongoDB SRV lookup: ${fallbackServers.join(", ")}`);
};

const connect = async () => {
  try {
    console.log("Attempting to connect to database.....");
    await connectWithUri();
    console.log("Connected to database.....");
  } catch (error) {
    const isSrvDnsRefused =
      error?.message?.includes("querySrv") && error?.message?.includes("ECONNREFUSED");

    if (!isSrvDnsRefused) {
      console.log("Failed to connect to database.....", error.message);
      process.exit(1);
    }

    console.log("MongoDB SRV lookup was refused by current DNS resolver. Retrying with fallback DNS.....");

    try {
      applyDnsFallback();
      await connectWithUri();
      console.log("Connected to database.....");
    } catch (retryError) {
      console.log("Failed to connect to database.....", retryError.message);
      process.exit(1);
    }
  }
};

export default connect;
