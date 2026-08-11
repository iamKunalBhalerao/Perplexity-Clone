import type { NextFunction, Request, Response } from "express";
import supabaseClient from "./client";
import { prisma } from "../db";
import { AuthProvider } from "../generated/prisma/enums";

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

  const isUserExists = await prisma.user.findUnique({
    where: {
      id: data.user?.id,
      supabaseId: data.user?.id,
    },
  });

  if (!isUserExists) {
    if (data.user?.id && data.user?.email) {
      try {
        await prisma.user.create({
          data: {
            id: data.user?.id,
            supabaseId: data.user?.id,
            email: data.user?.email,
            name: data.user?.user_metadata.full_name as string,
            provider:
              data.user?.app_metadata.provider === "google"
                ? AuthProvider.GOOGLE
                : AuthProvider.GITHUB,
          },
        });
      } catch (error) {
        return res.status(500).json({ message: "Internal Server Error" });
      }
    }
  }

  // if (data.user?.id && data.user?.email) {
  //   try {
  //     await prisma.user.create({
  //       data: {
  //         supabaseId: data.user?.id,
  //         email: data.user?.email,
  //         name: data.user?.user_metadata.full_name as string,
  //         provider:
  //           data.user?.app_metadata.provider === "google"
  //             ? AuthProvider.GOOGLE
  //             : AuthProvider.GITHUB,
  //       },
  //     });
  //   } catch (error) {
  //     return res.status(500).json({ message: "Internal Server Error" });
  //   }
  // }

  req.userId = data.user?.id;
  req.email = data.user?.email;
  next();
}
