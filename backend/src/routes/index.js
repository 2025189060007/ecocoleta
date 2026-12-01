const { Router } = require('express');

const router = Router();

router.get('/status', (req, res) => {
  res.json({ status: 'ok', sistema: 'EcoColeta' });
});

module.exports = router;