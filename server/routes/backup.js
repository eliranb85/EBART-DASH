const express = require('express');
const router = express.Router();
const { backupArtworksToGCS, listBackups } = require('../services/artworksBackupService');

// POST - גיבוי ידני
router.post('/artworks', async (req, res) => {
  try {
    const result = await backupArtworksToGCS();
    if (result.success) {
      res.json({
        message: `גיבוי הושלם: ${result.count} יצירות${result.imagesUploaded != null ? `, ${result.imagesUploaded} תמונות` : ''}`,
        filename: result.filename,
        count: result.count,
        imagesUploaded: result.imagesUploaded
      });
    } else {
      res.status(500).json({
        error: 'שגיאה בגיבוי',
        message: result.error
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET - רשימת גיבויים
router.get('/artworks', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const backups = await listBackups(limit);
    res.json({ backups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
