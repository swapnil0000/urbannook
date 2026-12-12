import "./shared/config/envConfigSetup.js";
// Deployment ID: 1777202631 - Triggering Server Refresh
import app from "./app.js";
import connDB from "./shared/db/conn.js";
import {
  validateEnvironment,
  validateEnvironmentConfig,
} from "./shared/config/validateEnv.js";
import env from "./shared/config/envConfigSetup.js";
import startOrderCleanupJob from "./modules/order/zombieOrder.Cleanup.js";
import startCodPrepaidLinkReconcileJob from "./modules/payment/codPrepaidLink.reconcile.js";

validateEnvironment();
validateEnvironmentConfig();

connDB()
  .then(() => {
    app.listen(env.PORT || 8000, () => {
      console.log(
        `[INFO] Server started  Port: ${env.PORT || 8000}, NodeEnv: ${env.NODE_ENV || "development"}`,
      );
      startOrderCleanupJob();
      startCodPrepaidLinkReconcileJob();
    });
  })
  .catch((err) => {
    console.error(
      `[ERROR] Error while connecting to database:`,
      err.message,
      err.stack,
    );
    process.exit(1);
  });

// trigger build again