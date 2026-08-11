import type { Request, Response } from "express";
import { PROMPT_TEMPLATE, SYSTEM_PROMPT } from "../../utils/prompts";
import { streamText, type ModelMessage } from "ai";
import { google } from "@ai-sdk/google";
import { tavily } from "@tavily/core";
import { prisma } from "../../db";
import { MessageRole } from "../../generated/prisma/enums";
import { sourcesBlock } from "../../utils/utils";

const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

export const PerplexityAskController = async (req: Request, res: Response) => {
  const { query } = req.body;

  const searchResults = await client.search(query, {
    searchDepth: "advanced",
  });

  const websearchResults = searchResults.results;

  const conversation = await prisma.conversation.create({
    data: {
      userId: req.userId!,
      title: query.slice(0, 50),
      slug: query.toLowerCase().replace(/\s+/g, "-"),
      messages: {
        create: {
          content: query,
          role: MessageRole.USER,
        },
      },
    },
  });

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
  res.header("x-conversation-Id", conversation.id);

  let assistentText = "";
  for await (const textPart of result.textStream) {
    assistentText += textPart;
    res.write(textPart);
  }

  const sources = sourcesBlock(websearchResults);

  res.write(sources);

  res.end();

  await prisma.message.create({
    data: {
      content: assistentText + sources,
      role: MessageRole.ASSISTANT,
      conversationId: conversation.id,
    },
  });
};

export const PerplexityAskFollowUpController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { query, conversationId } = req.body;

    if (
      typeof query !== "string" ||
      !query.trim() ||
      typeof conversationId !== "string"
    ) {
      res.status(400).json({
        message: "Missing query and conversationid",
      });
      return;
    }

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: req.userId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    if (!conversation) {
      res.status(404).json({
        message: "Conversation not found",
      });
      return;
    }

    const searchResults = await client.search(query, {
      searchDepth: "advanced",
    });

    const websearchResults = searchResults.results;

    prisma.message.create({
      data: {
        content: query,
        role: MessageRole.USER,
        conversationId: conversation.id,
      },
    });

    const history: ModelMessage[] = conversation.messages.map((m) => ({
      role: m.role === MessageRole.USER ? "user" : "assistant",
      content: m.content,
    }));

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
    res.header("x-conversation-Id", conversation.id);

    let assistentText = "";
    for await (const textPart of result.textStream) {
      assistentText += textPart;
      res.write(textPart);
    }

    const sources = sourcesBlock(websearchResults);

    res.write(sources);

    res.end();

    await prisma.message.create({
      data: {
        content: assistentText + sources,
        role: MessageRole.ASSISTANT,
        conversationId: conversation.id,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error to fetched Conversation!",
      error,
    });
  }
};

export const getAllConversationsController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.userId;
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        userId: userId,
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });
    res.status(200).json({
      message: "All conversations fetched succesfully.",
      conversations,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error to fetched all Conversations!",
      error,
    });
  }
};

export const getConversationController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { conversationId } = req.params;
    if (!conversationId || conversationId !== "string") {
      return res.status(400).json({
        message: "conversationId is required.",
      });
    }
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId: req.userId,
      },
    });
    res.status(200).json({
      message: "Conversation fetched successfully.",
      conversation,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error to fetched Conversation!",
      error,
    });
  }
};
