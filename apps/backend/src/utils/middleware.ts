import type { NextFunction, Request, Response } from "express";
import supabaseClient from "./client";
import type { User } from "@supabase/supabase-js";

const client = supabaseClient();

declare global {
  namespace Express {
    interface Request {
      userId: string | undefined;
      email: string | undefined;
    }
  }
}

export default async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { data } = await client.auth.getUser(token);

  if (!data) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  req.userId = data.user?.id;
  req.email = data.user?.email;
  next();
}
