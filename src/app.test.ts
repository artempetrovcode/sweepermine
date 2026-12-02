import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("GET /", () => {
  it("responds with home", async () => {
    const res = await request(createApp()).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toBe("home");
  });
});

describe("GET /hi", () => {
  it("responds with Hello world", async () => {
    const res = await request(createApp()).get("/hi");
    expect(res.status).toBe(200);
    expect(res.text).toBe("Hello world");
  });
});
