const express = require('express');
const analyzeRouter = require('./routes/analyze');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

app.use('/api/analyze', analyzeRouter);

app.listen(PORT, () => {
  console.log(`Clinic phone assistant API listening on http://localhost:${PORT}`);
});
