/**
 * Single PrismaClient shared by the whole server, so only one connection pool is opened.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default prisma;
