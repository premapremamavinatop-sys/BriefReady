import express from 'express';

const router = express.Router();

import { analyzeRequirements } from '../controllers/analyzeController.js';

router.post('/', analyzeRequirements);

router.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

export default router;