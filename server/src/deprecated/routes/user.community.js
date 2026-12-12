import { Router } from "express";
import { userCommunityController } from "../controllers/index.js";
const userCommunityListRouter = Router();
userCommunityListRouter.post("/join/community", userCommunityController);
export default userCommunityListRouter;
