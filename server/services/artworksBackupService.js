/**
 * גיבוי אוטומטי של יצירות מ-MongoDB ל-Google Cloud Storage
 * כולל העלאת תמונות היצירות לענן
 */
const { Storage } = require('@google-cloud/storage');
const path = require('path');
const axios = require('axios');
const Artwork = require('../models/Artwork');

const storage = new Storage({
  keyFilename: path.join(__dirname, '../keys/ebart-managment-0ed97542da63.json'),
  projectId: 'ebart-managment'
});

const BUCKET_NAME = 'ebart-artworks-storage';
const BACKUP_PREFIX = 'backups/artworks/';

function getImageExtension(url, contentType) {
  try {
    const parsed = new URL(url, 'http://localhost');
    const extFromUrl = path.extname(parsed.pathname).toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extFromUrl)) return extFromUrl.replace('.', '');
  } catch (_) {}
  if (contentType) {
    const map = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };
    return map[contentType.split(';')[0]] || 'jpg';
  }
  return 'jpg';
}

async function uploadImageToGCS(bucket, imageUrl, gcsPath) {
  try {
    if (!imageUrl || typeof imageUrl !== 'string') return null;
    const url = imageUrl.startsWith('http') ? imageUrl : (imageUrl.startsWith('/') ? `http://localhost${imageUrl}` : null);
    if (!url) return null;

    const res = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000,
      maxContentLength: 15 * 1024 * 1024,
      validateStatus: () => true
    });
    if (res.status !== 200) return null;

    const ext = getImageExtension(url, res.headers['content-type']);
    const fullPath = `${gcsPath}.${ext}`;
    const buffer = Buffer.from(res.data);
    const file = bucket.file(fullPath);

    await file.save(buffer, {
      metadata: {
        contentType: res.headers['content-type'] || `image/${ext}`
      }
    });
    return fullPath;
  } catch (err) {
    console.warn('  ⚠️ לא הצלחתי להעלות תמונה:', imageUrl?.slice(0, 50), err.message);
    return null;
  }
}

/**
 * מבצע גיבוי של כל היצירות ל-GCS כולל תמונות
 * @returns {{ success: boolean, filename?: string, count?: number, imagesUploaded?: number, error?: string }}
 */
async function backupArtworksToGCS() {
  try {
    const artworks = await Artwork.find().lean();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupFolder = `${BACKUP_PREFIX}artworks-${timestamp}/`;
    const dataFilename = `${backupFolder}data.json`;
    const imagesFolder = `${backupFolder}images/`;

    const bucket = storage.bucket(BUCKET_NAME);
    let imagesUploaded = 0;

    // העלאת תמונות
    for (const artwork of artworks) {
      const imageUrl = artwork.imageUrl;
      if (!imageUrl) continue;

      const gcsPath = `${imagesFolder}${artwork._id}`;
      const uploadedPath = await uploadImageToGCS(bucket, imageUrl, gcsPath);
      if (uploadedPath) {
        artwork.backupImagePath = uploadedPath;
        imagesUploaded++;
      }
    }

    const backupData = {
      exportedAt: new Date().toISOString(),
      count: artworks.length,
      imagesUploaded,
      artworks
    };

    const buffer = Buffer.from(JSON.stringify(backupData, null, 2), 'utf-8');
    const file = bucket.file(dataFilename);

    await file.save(buffer, {
      metadata: {
        contentType: 'application/json',
        metadata: {
          type: 'artworks-backup',
          count: String(artworks.length),
          imagesUploaded: String(imagesUploaded)
        }
      }
    });

    console.log(`✅ גיבוי יצירות הושלם: ${artworks.length} יצירות, ${imagesUploaded} תמונות → ${backupFolder}`);
    return { success: true, filename: backupFolder, count: artworks.length, imagesUploaded };
  } catch (error) {
    console.error('❌ שגיאה בגיבוי יצירות:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * מחזיר רשימת גיבויים אחרונים
 * @param {number} limit - מקסימום מספר גיבויים להחזיר
 * @returns {Promise<Array>}
 */
async function listBackups(limit = 20) {
  try {
    const bucket = storage.bucket(BUCKET_NAME);
    const [files] = await bucket.getFiles({ prefix: BACKUP_PREFIX });
    
    const dataFiles = files.filter(f => f.name.endsWith('data.json'));
    const backups = await Promise.all(
      dataFiles.map(async (file) => {
        const [metadata] = await file.getMetadata().catch(() => [{ size: 0, timeCreated: null }]);
        const match = file.name.match(/artworks-(.+)\/data\.json$/);
        return {
          filename: file.name.replace('/data.json', '/'),
          date: match ? match[1] : '',
          size: parseInt(metadata?.size || 0, 10),
          created: metadata?.timeCreated
        };
      })
    );

    return backups
      .sort((a, b) => new Date(b.created || 0) - new Date(a.created || 0))
      .slice(0, limit);
  } catch (error) {
    console.error('❌ שגיאה ברשימת גיבויים:', error.message);
    return [];
  }
}

module.exports = {
  backupArtworksToGCS,
  listBackups
};
