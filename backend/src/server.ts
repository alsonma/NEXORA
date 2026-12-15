
import app from "./app.js";

import { env } from "./config/env.js";
import { connectPlatformDB } from "./config/platformDB.js";

import { seedAccessControl } from "./modules/access/access.seed.js";

const startServer = async (): Promise<void> => {
  try {
    // Connect to platform database
    await connectPlatformDB();

    // Initialize access-control permissions
    await seedAccessControl();

    // Start Express server
    app.listen(env.PORT, () => {
      console.log(
        `NEXORA ERP server running on port ${env.PORT}`
      );
    });

  } catch (error) {
    console.error("NEXORA ERP startup failed:", error);
    process.exit(1);
  }
};

void startServer();
