import express, { type Express, type Request, type Response } from "express";
import cors from "cors";

const app: Express = express();

app.use(express.json());
app.use(cors());

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

// Route Imports
import convoRouter from "./modules/conversation/convo.route";
import authRouter from "./modules/auth/auth.route";

// Route Middleware
app.use("/auth", authRouter);
app.use("/convo", convoRouter);

export default app;
