// API v2 root router, mounted at /api/v2 in app.js.
// v2 is where all new and reworked endpoints go. v1 endpoints that have a v2
// successor live in deprecated/routes/ and send a Deprecation header; they
// are kept, never deleted, until every client has moved.
import { Router } from "express";
import homeRouter from "../modules/home/home.routes.js";
import catalogRouter from "../modules/catalog/catalog.routes.js";
import productExtrasRouter from "../modules/catalog/productExtras.routes.js";
import productPageRouter from "../modules/content/productSeo.routes.js";
import contentV2Router from "../modules/content/content.routes.js";
import meV2Router from "../modules/user/me.routes.js";
import checkoutV2Router from "../modules/promotion/checkout.routes.js";
import paymentV2Router from "../modules/payment/payment.routes.js";
import { v2ErrorHandler } from "../shared/utils/apiV2.js";

const v2Router = Router();
v2Router.use(homeRouter);
v2Router.use(catalogRouter);
v2Router.use(productExtrasRouter);
v2Router.use(productPageRouter);
v2Router.use(contentV2Router);
v2Router.use(meV2Router);
v2Router.use(checkoutV2Router);
v2Router.use(paymentV2Router);
v2Router.use(v2ErrorHandler);
export default v2Router;
