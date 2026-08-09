import { Router } from "express";

const authRouter: Router = Router();

authRouter.route("/signup").post();
authRouter.route("/signin").post();
authRouter.route("/signout").post();

export default authRouter;
