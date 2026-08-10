import { Router } from "express";
import {
  getAllConversationsController,
  getConversationController,
  PerplexityAskController,
  PerplexityAskFollowUpController,
} from "./convo.controller";
import authMiddleware from "../../utils/middleware";

const convoRouter: Router = Router();

convoRouter
  .route("/perplexity_ask")
  .post(authMiddleware, PerplexityAskController);
convoRouter
  .route("/perplexity_ask/follow_up")
  .post(authMiddleware, PerplexityAskFollowUpController);
convoRouter
  .route("/conversations")
  .get(authMiddleware, getAllConversationsController);
convoRouter
  .route("/conversation/:conversationId")
  .get(authMiddleware, getConversationController);

export default convoRouter;
