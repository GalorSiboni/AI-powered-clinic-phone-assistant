const express = require('express');
const { validateAnalyzeRequest } = require('../utils/validation');
const { analyzeTranscript } = require('../services/llm');

const router = express.Router();

router.post('/', async (req, res) => {
  const validation = validateAnalyzeRequest(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const transcript = req.body.transcript.trim();

  try {
    const result = await analyzeTranscript(transcript);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({
      error: 'Analysis failed',
      message: err.message || 'Unknown error',
    });
  }
});

module.exports = router;
