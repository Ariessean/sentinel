import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import path from "path";

const rawUrl = process.env.DATABASE_URL ?? `file:${path.join(process.cwd(), "dev.db")}`;
// Ensure we have a proper file:// URL for libsql
const dbUrl = rawUrl.startsWith("file:") ? rawUrl : `file:${rawUrl}`;

const adapter = new PrismaLibSql({ url: dbUrl });

export const db = new PrismaClient({ adapter });
