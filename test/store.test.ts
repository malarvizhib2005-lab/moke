import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { test } from "node:test";
import { hasStudentId, listStudentSessions, save, type Session } from "../lib/store";

test("persists 500 student records and enforces unique Student IDs", () => {
  const directory = mkdtempSync(join(tmpdir(), "mock-interview-store-"));
  const previousDbPath = process.env.DB_PATH;
  process.env.DB_PATH = join(directory, "sessions.db");

  try {
    for (let index = 0; index < 500; index++) {
      const session: Session = {
        id: `session-${index}`,
        token: `token-${index}`,
        student: { name: `Student ${index}`, studentId: `STU-${index}` },
        skills: ["Backend"],
        role: "Developer",
        difficulty: "medium",
        total: 1,
        status: "completed",
        turns: [],
        updatedAt: 0,
      };
      save(session);
    }

    assert.equal(listStudentSessions().length, 500);
    assert.equal(hasStudentId("stu-499"), true);
    assert.throws(() => save({
      id: "duplicate-session",
      token: "duplicate-token",
      student: { name: "Duplicate", studentId: "stu-1" },
      skills: ["Backend"],
      role: "Developer",
      difficulty: "medium",
      total: 1,
      status: "completed",
      turns: [],
      updatedAt: 0,
    }), /UNIQUE constraint failed/i);
  } finally {
    const globalState = globalThis as typeof globalThis & { db?: Database.Database };
    globalState.db?.close();
    delete globalState.db;
    if (previousDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = previousDbPath;
    rmSync(directory, { recursive: true, force: true });
  }
});
