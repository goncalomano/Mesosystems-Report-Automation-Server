"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const config_1 = __importDefault(require("./config"));
const reportRoute_1 = __importDefault(require("./routes/reportRoute"));
const app = (0, express_1.default)();
app.use(express_1.default.json({ limit: '1mb' }));
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api', reportRoute_1.default);
app.use((error, _req, res, _next) => {
    console.error(error);
    const status = error.status ?? 500;
    res.status(status).json({ error: error.message ?? 'Internal server error' });
});
app.listen(config_1.default.port, () => {
    console.log(`Report Automation API listening on port ${config_1.default.port}`);
});
exports.default = app;
