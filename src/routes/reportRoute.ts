import { Router } from 'express';
import multer from 'multer';
import { generateReport } from '../services/reportService';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024 // 2 MB
  }
});

const router = Router();

router.post('/reports/sales', upload.single('template'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Template CSV file is required.' });
    }

    const { from, to } = req.body as { from?: string; to?: string };

    if (!from || !to) {
      return res.status(400).json({ error: '`from` and `to` parameters are required.' });
    }

    const result = await generateReport({
      template: req.file.buffer,
      from,
      to
    });

    return res.json({ csv: result.csv });
  } catch (error) {
    return next(error);
  }
});

export default router;
