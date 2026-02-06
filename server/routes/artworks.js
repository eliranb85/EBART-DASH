// const express = require('express');
// const router = express.Router();
// const Artwork = require('../models/Artwork');
// const XLSX = require('xlsx');

// // GET all artworks
// router.get('/', async (req, res) => {
//   const artworks = await Artwork.find().sort({ createdAt: -1 });
//   res.json(artworks);
// });

// router.get('/export', async (req, res) => {
//   const artworks = await Artwork.find().lean();
//   const data = artworks.map(art => ({
//     ID: art.wpId,
//     Title: art.title,
//     Price: art.price,
//     Currency: art.currency,
//     SaleStatus: art.saleStatus,
//     Year: art.year,
//     Height: art.height,
//     Width: art.width,
//     Unit: art.unit,
//     InventoryNumber: art.inventory,
//     Location: art.location,
//     Status: art.status,
//     CreatedAt: art.createdAt,
//     UpdatedAt: art.updatedAt
//   }));

//   const ws = XLSX.utils.json_to_sheet(data);
//   const wb = XLSX.utils.book_new();
//   XLSX.utils.book_append_sheet(wb, ws, "Artworks");

//   const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
//   res.setHeader('Content-Disposition', 'attachment; filename="artworks_export.xlsx"');
//   res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
//   res.send(buffer);
// });
// // CREATE artwork
// router.post('/', async (req, res) => {
//   try {
//     const {
//       title,
//       excerpt,
//       price,
//       saleStatus,
//       status,
//       imageUrl,
//       wpMediaId,
//       categories,
//       height,
//       width,
//       year,
//       unit,
//       currency,
//       inventory,
//       location,
//       notes
//     } = req.body;

//     const newArtwork = new Artwork({
//       title,
//       excerpt,
//       price,
//       saleStatus,
//       status,
//       imageUrl,
//       wpId: wpMediaId,
//       categories,
//       height,
//       width,
//       year,
//       unit,
//       currency,
//       inventory,
//       location,
//       notes
//     });

//     await newArtwork.save();
//     res.status(201).json(newArtwork);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// // UPDATE artwork
// router.put('/:id', async (req, res) => {
//   try {
//     const {
//       title,
//       excerpt,
//       price,
//       saleStatus,
//       status,
//       imageUrl,
//       categories,
//       height,
//       width,
//       year,
//       unit,
//       currency,
//       inventory,
//       location,
//       notes
//     } = req.body;

//     const artwork = await Artwork.findById(req.params.id);
//     if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

//     Object.assign(artwork, {
//       title,
//       excerpt,
//       price,
//       saleStatus,
//       status,
//       imageUrl,
//       categories,
//       height,
//       width,
//       year,
//       unit,
//       currency,
//       inventory,
//       location,
//       notes
//     });

//     await artwork.save();
//     res.json(artwork);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// // DELETE artwork
// router.delete('/:id', async (req, res) => {
//   try {
//     await Artwork.findByIdAndDelete(req.params.id);
//     res.json({ success: true });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// module.exports = router;
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Artwork = require('../models/Artwork');
const ArtworkVersion = require('../models/ArtworkVersion');
const AuditLog = require('../models/AuditLog');
const Client = require('../models/Client');
const XLSX = require('xlsx');
const socketService = require('../services/socketService');

/** יוצר snapshot של יצירה (לפני שינוי) */
function createArtworkSnapshot(artwork) {
  const doc = artwork.toObject ? artwork.toObject() : { ...artwork };
  delete doc._id;
  delete doc.__v;
  return doc;
}

// GET all artworks
router.get('/', async (req, res) => {
  const artworks = await Artwork.find().sort({ createdAt: -1 });
  res.json(artworks);
});

// EXPORT to Excel
router.get('/export', async (req, res) => {
  const artworks = await Artwork.find().lean();
  const data = artworks.map(art => ({
    ID: art.wpId,
    Title: art.title,
    Price: art.price,
    Currency: art.currency,
    SaleStatus: art.saleStatus,
    Year: art.year,
    Height: art.height,
    Width: art.width,
    Unit: art.unit,
    InventoryNumber: art.inventory,
    Location: art.location,
    Status: art.status,
    CreatedAt: art.createdAt,
    UpdatedAt: art.updatedAt
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Artworks");

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename="artworks_export.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
});

// CREATE artwork
router.post('/', async (req, res) => {
  try {
    console.log('📥 POST /api/artworks - Received request');
    console.log('📦 Request body:', JSON.stringify(req.body, null, 2));
    
    // יצירת אובייקט עבודה עם הנתונים
    const artworkData = { ...req.body };
    
    // אם אין wpId, ניצור אחד אוטומטית
    if (!artworkData.wpId || artworkData.wpId === null || artworkData.wpId === undefined || artworkData.wpId === '') {
      console.log('⚠️ No wpId provided, generating one...');
      try {
        // מציאת ה-wpId הגבוה ביותר
        const maxArtwork = await Artwork.findOne().sort({ wpId: -1 }).select('wpId').lean();
        let nextWpId;
        
        if (maxArtwork && maxArtwork.wpId && !isNaN(maxArtwork.wpId)) {
          nextWpId = Number(maxArtwork.wpId) + 1;
          console.log('✅ Found max wpId:', maxArtwork.wpId, '-> Next:', nextWpId);
        } else {
          // אם אין יצירות, ניצור wpId חדש על בסיס timestamp
          nextWpId = Math.floor(Date.now() / 1000); // timestamp בשניות
          console.log('✅ No existing artworks, using timestamp:', nextWpId);
        }
        
        artworkData.wpId = nextWpId;
        console.log('✅ Generated wpId:', nextWpId);
      } catch (wpIdError) {
        console.error('❌ Error generating wpId:', wpIdError);
        // אם יש שגיאה, נשתמש ב-timestamp
        artworkData.wpId = Math.floor(Date.now() / 1000);
        console.log('✅ Using fallback wpId:', artworkData.wpId);
      }
    } else {
      console.log('✅ wpId provided:', artworkData.wpId);
      // וידוא ש-wpId הוא מספר
      artworkData.wpId = Number(artworkData.wpId);
    }
    
    // וידוא ש-wpId הוא מספר תקין
    if (isNaN(artworkData.wpId)) {
      artworkData.wpId = Math.floor(Date.now() / 1000);
      console.log('⚠️ wpId was not a number, using timestamp:', artworkData.wpId);
    }
    
    // וידוא ש-wpId קיים לפני יצירת המודל
    if (!artworkData.wpId || isNaN(artworkData.wpId)) {
      artworkData.wpId = Math.floor(Date.now() / 1000);
      console.log('⚠️ Final check - wpId was missing/invalid, using timestamp:', artworkData.wpId);
    }
    
    console.log('📦 Final artwork data:', JSON.stringify(artworkData, null, 2));
    console.log('📦 wpId type:', typeof artworkData.wpId, 'value:', artworkData.wpId);
    console.log('📦 wpId exists?', artworkData.wpId !== undefined && artworkData.wpId !== null);
    
    // יצירת המודל עם הנתונים
    const newArtwork = new Artwork(artworkData);
    
    // בדיקה נוספת לפני שמירה
    if (!newArtwork.wpId) {
      newArtwork.wpId = Math.floor(Date.now() / 1000);
      console.log('⚠️ Model wpId was missing, setting to:', newArtwork.wpId);
    }
    
    await newArtwork.save();
    console.log('✅ Artwork saved with ID:', newArtwork._id, 'wpId:', newArtwork.wpId);
    socketService.emit('newArtwork', { title: newArtwork.title, id: newArtwork._id });
    res.status(201).json(newArtwork);
  } catch (err) {
    console.error('❌ Error creating artwork:', err);
    console.error('❌ Error details:', {
      message: err.message,
      name: err.name,
      errors: err.errors,
      stack: err.stack
    });
    res.status(500).json({ error: err.message });
  }
});

// UPDATE artwork with audit logging + version snapshot
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updatedFields = req.body;
    const artwork = await Artwork.findById(id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const changedFields = Object.keys(updatedFields).filter(key => {
      const oldVal = artwork[key];
      const newVal = updatedFields[key];
      if (oldVal === newVal) return false;
      if (oldVal == null && newVal == null) return false;
      return JSON.stringify(oldVal) !== JSON.stringify(newVal);
    });

    // שמירת Snapshot אוטומטי לפני כל שינוי (אם מופעל בהגדרות)
    if (changedFields.length > 0 && req.body.versioningEnabled !== false) {
      const versionCount = await ArtworkVersion.countDocuments({ artworkId: artwork._id });
      await ArtworkVersion.create({
        artworkId: artwork._id,
        snapshot: createArtworkSnapshot(artwork),
        versionNumber: versionCount + 1,
        updatedBy: req.body.updatedBy || 'system'
      });
    }

    delete updatedFields.versioningEnabled;
    Object.assign(artwork, updatedFields);
    await artwork.save();

    if (updatedFields.soldToClientId && artwork.soldToClientId) {
      const client = await Client.findById(artwork.soldToClientId).select('name').lean();
      socketService.emit('clientLinked', { artworkTitle: artwork.title, clientName: client?.name || 'לקוח' });
    }

    if (changedFields.length > 0) {
      await AuditLog.create({
        artworkId: artwork._id,
        changes: changedFields,
        updatedBy: 'system'
      });
    }

    res.json(artwork);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET גרסאות יצירה (להשוואה ושחזור)
router.get('/:id/versions', async (req, res) => {
  try {
    const versions = await ArtworkVersion.find({ artworkId: req.params.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json(versions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST שחזר לגרסה זו
router.post('/:id/restore/:versionId', async (req, res) => {
  try {
    const { id, versionId } = req.params;
    const version = await ArtworkVersion.findById(versionId);
    if (!version || version.artworkId.toString() !== id) {
      return res.status(404).json({ error: 'גרסה לא נמצאה' });
    }

    const artwork = await Artwork.findById(id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const snapshot = version.snapshot;
    // מעדכן את היצירה מתוך ה-snapshot (מחזיר למצב הקודם)
    const restoreFields = {
      title: snapshot.title,
      content: snapshot.content,
      excerpt: snapshot.excerpt,
      status: snapshot.status,
      imageUrl: snapshot.imageUrl,
      price: snapshot.price,
      priceIls: snapshot.priceIls,
      saleStatus: snapshot.saleStatus,
      year: snapshot.year,
      height: snapshot.height,
      width: snapshot.width,
      unit: snapshot.unit,
      currency: snapshot.currency,
      inventory: snapshot.inventory,
      location: snapshot.location,
      artistName: snapshot.artistName,
      medium: snapshot.medium,
      description: snapshot.description,
      quote: snapshot.quote,
      cta: snapshot.cta,
      cta2: snapshot.cta2,
      order: snapshot.order,
      notes: snapshot.notes,
      altText: snapshot.altText
    };

    Object.assign(artwork, restoreFields);
    await artwork.save();

    res.json(artwork);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH עדכון מעקב פנימי בלבד - לא משפיע על וורדפרס
const INTERNAL_FIELDS = [
  'internalLoanToGallery',
  'internalLoanToExhibition',
  'internalTrackingDate',
  'internalTrackingLocation',
  'internalPhysicalCondition'
];
router.patch('/:id/internal', async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const updates = {};
    for (const key of INTERNAL_FIELDS) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }
    Object.assign(artwork, updates);
    await artwork.save();
    res.json(artwork);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE artwork
router.delete('/:id', async (req, res) => {
  try {
    await Artwork.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
