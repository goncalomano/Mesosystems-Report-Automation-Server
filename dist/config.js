"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const config = {
    port: Number(process.env.PORT ?? 4000),
    openAiApiKey: process.env.OPENAI_API_KEY,
    salesApi: {
        baseUrl: process.env.SALES_API_BASE_URL ??
            'https://8ix33tt85hbq5mvzv8a69n0zbd8oi4z7.up.railway.app/api/aisales',
        key: process.env.SALES_API_KEY ?? '7xmi6wqec1zwsky9lelftoo5381jp9bf'
    },
    salesRequestTimeoutMs: Number(process.env.SALES_API_TIMEOUT_MS ?? 60000)
};
exports.default = config;
