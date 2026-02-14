/**
 * Validates the request body for POST /analyze.
 * @param {object} body - Request body (e.g. req.body)
 * @returns {{ valid: true } | { valid: false, error: string }}
 */
function validateAnalyzeRequest(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Missing or invalid transcript' };
  }
  const transcript = body.transcript;
  if (typeof transcript !== 'string') {
    return { valid: false, error: 'Missing or invalid transcript' };
  }
  if (transcript.trim() === '') {
    return { valid: false, error: 'Missing or invalid transcript' };
  }
  return { valid: true };
}

module.exports = { validateAnalyzeRequest };
