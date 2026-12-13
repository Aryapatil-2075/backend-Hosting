"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const database_1 = require("./config/database");
const env_1 = require("./config/env");
async function start() {
    await (0, database_1.connectDatabase)(env_1.env.mongoUri);
    (0, app_1.createApp)().listen(env_1.env.port, () => {
        console.log(`API listening on port ${env_1.env.port}`);
    });
}
start().catch((err) => {
    console.error(err);
    process.exit(1);
});
