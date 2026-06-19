import { getAuth } from "@clerk/express";
import { User } from "./models";
import type { IUser } from "./models";

declare module "express-serve-static-core" {
  interface Request {
    userId?: string;
    dbUser?: IUser;
  }
}

export const loadDbUser = async (req: any, res: any, next: any): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = await User.findOne({ clerkId: auth.userId });
  if (!user) {
    res.status(401).json({ error: "User not found. Please sync first." });
    return;
  }
  req.userId = auth.userId;
  req.dbUser = user;
  next();
};

export const requireRole = (...roles: Array<"student" | "instructor" | "admin">) => [
  loadDbUser,
  (req: any, res: any, next: any) => {
    if (!roles.includes(req.dbUser.role)) {
      res.status(403).json({ error: "Forbidden: insufficient role" });
      return;
    }
    next();
  },
];
