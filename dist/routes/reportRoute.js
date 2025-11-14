"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const reportService_1 = require("../services/reportService");
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024 // 2 MB
    }
});
const router = (0, express_1.Router)();
router.post('/reports/sales', upload.single('template'), async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Template CSV file is required.' });
        }
        const { from, to } = req.body;
        if (!from || !to) {
            return res.status(400).json({ error: '`from` and `to` parameters are required.' });
        }
        const result = await (0, reportService_1.generateReport)({
            template: req.file.buffer,
            from,
            to
        });
        return res.json({ csv: result.csv });
    }
    catch (error) {
        return next(error);
    }
});
exports.default = router;
