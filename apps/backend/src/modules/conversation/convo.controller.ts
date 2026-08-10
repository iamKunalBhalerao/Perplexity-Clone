import type { Request, Response } from "express";
import { PROMPT_TEMPLATE, SYSTEM_PROMPT } from "../../utils/prompts";
import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { tavily } from "@tavily/core";

const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

export const PerplexityAskController = async (req: Request, res: Response) => {
  // 1. Get query from user.
  const { query } = req.body;

  // 2. make shure user has access/credits to hit the endpoint.

  // 3. (TODO) - check if web have web search indexed for a similar query.

  // 4. web search to gather relevent sources
  const searchResults = await client.search(query, {
    searchDepth: "advanced",
  });

  const websearchResults = searchResults.results;

  // 5. Hit the LLM and stream back the response.
  const prompt = PROMPT_TEMPLATE.replace(
    "{{WEB_SEARCH_RESULTS}}",
    JSON.stringify(websearchResults),
  ).replace("{{USER_QUERY}}", query);

  const result = await streamText({
    model: google("gemini-2.5-flash"), // or 'gemini-2.5-pro'
    prompt: prompt,
    instructions: SYSTEM_PROMPT,
  });

  res.header("Cache-Control", "no-cache");
  res.header("Content-Type", "text/event-stream");

  for await (const textPart of result.textStream) {
    res.write(textPart);
  }

  res.write("\n<SOURCES>\n");

  // 6. Stream back the web search results to the user.

  res.write(
    JSON.stringify(
      websearchResults.map((result: { title: string; url: string }) => ({
        title: result.title,
        url: result.url,
      })),
    ),
  );
  res.write("\n</SOURCES>\n");

  // 7. End the event stream.
  res.end();
};

export const PerplexityAskFollowUpController = async (
  req: Request,
  res: Response,
) => {
  // 1. Get the existing chat from db
  // 2. forword the full history to LLM
  // 2.5. TODO: Do some context engineering to make sure the LLM has the right context.
  // 3. stream back the response to the user
};

export const getAllConversationsController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.userId;
  // 1. Get the conversation from db
  // 2. Create a new conversation
  // 3. Return the conversation id
  res.status(200).json({
    userId,
    message: "All conversations for the user will be returned here.",
  });
};

export const getConversationController = async (
  req: Request,
  res: Response,
) => {
  // 1. Get the conversation from db
  // 2. Return the conversation
};
