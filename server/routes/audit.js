const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');

// קבל את היסטוריית השינויים לפי מזהה יצירה
router.get('/:artworkId', async (req, res) => {
  try {
    const logs = await AuditLog.find({ artworkId: req.params.artworkId })
      .sort({ updatedAt: -1 }) // מהחדש לישן
      .lean();

    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
