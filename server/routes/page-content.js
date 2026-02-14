const express = require('express');
const router = express.Router();
const PageContent = require('../models/PageContent');

/**
 * GET /api/page-content
 * רשימת כל דפי התוכן (לאפליקציה).
 */
router.get('/', async (req, res) => {
  try {
    const list = await PageContent.find().sort({ pageId: 1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/page-content/:pageId
 * תוכן לדף ספציפי – ציבורי, לשימוש באתר (וורדפרס וכו').
 */
router.get('/:pageId', async (req, res) => {
  try {
    const doc = await PageContent.findOne({ pageId: req.params.pageId });
    if (!doc) {
      return res.status(404).json({ error: 'Page content not found', pageId: req.params.pageId });
    }
    res.json({
      pageId: doc.pageId,
      title: doc.title || '',
      text: doc.text || '',
      imageUrl: doc.imageUrl || '',
      buttonLabel: doc.buttonLabel || '',
      buttonLink: doc.buttonLink || ''
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/page-content/:pageId
 * עדכון/יצירת תוכן לדף (מהאפליקציה).
 */
router.put('/:pageId', async (req, res) => {
  try {
    const pageId = req.params.pageId;
    const { title, text, imageUrl, buttonLabel, buttonLink } = req.body;

    const doc = await PageContent.findOneAndUpdate(
      { pageId },
      {
        title: title ?? '',
        text: text ?? '',
        imageUrl: imageUrl ?? '',
        buttonLabel: buttonLabel ?? '',
        buttonLink: buttonLink ?? ''
      },
      { new: true, upsert: true, runValidators: true }
    );
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
