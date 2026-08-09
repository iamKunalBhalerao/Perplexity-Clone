import { Router } from "express";
import {
  PerplexityAskController,
  PerplexityAskFollowUpController,
} from "./convo.controller";

const convoRouter: Router = Router();

convoRouter.route("/perplexity_ask").post(PerplexityAskController);
convoRouter
  .route("/perplexity_ask/follow_up")
  .post(PerplexityAskFollowUpController);
// convoRouter.route("/conversation").get();
// convoRouter.route("/conversation/:conversationId").post();

export default convoRouter;
