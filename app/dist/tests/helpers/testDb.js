"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectTestDb = connectTestDb;
exports.clearDatabase = clearDatabase;
exports.closeTestDb = closeTestDb;
const mongoose_1 = __importDefault(require("mongoose"));
const database_1 = require("../../src/config/database");
const env_1 = require("../../src/config/env");
async function connectTestDb() {
    if (!env_1.env.testMongoUri.includes('test')) {
        throw new Error('MONGODB_TEST_URI must point to a test database');
    }
    await (0, database_1.connectDatabase)(env_1.env.testMongoUri);
}
async function clearDatabase() {
    const collections = Object.values(mongoose_1.default.connection.collections);
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
}
async function closeTestDb() {
    await (0, database_1.disconnectDatabase)();
}
