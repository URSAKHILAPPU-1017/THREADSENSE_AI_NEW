import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../server/routers";
import { createContext } from "../server/_core/context";
import { registerOAuthRoutes } from "../server/_core/oauth";
import { registerStorageProxy } from "../server/_core/storageProxy";

const app = express();

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

registerStorageProxy(app);
registerOAuthRoutes(app);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    app: "THREADSENSE AI",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api", (_req, res) => {
  res.status(200).json({
    name: "THREADSENSE AI Serverless API",
    status: "online",
    endpoints: {
      health: "/api/health",
      trpc: "/api/trpc",
      oauth: "/api/oauth/callback",
    },
  });
});

app.use(
  "/api/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

export default app;
