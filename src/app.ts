import express from "express";

export function createApp() {
  const app = express();

  app.get("/", (_req, res) => {
    res.send("home");
  });

  app.get("/hi", (_req, res) => {
    res.send("Hello world");
  });

  return app;
}
