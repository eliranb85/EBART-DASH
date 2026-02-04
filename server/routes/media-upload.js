const express = require('express');
const router = express.Router();
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const upload = multer({ dest: uploadDir });

const { getValidToken } = require('../utils/tokenManager');

router.post('/media-upload', upload.single('image'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ message: 'לא נבחר קובץ' });

    const wpToken = await getValidToken();
    const fileStream = fs.createReadStream(file.path);

    const form = new FormData();
    form.append('file', fileStream, file.originalname);

    const wpRes = await axios.post(
      'https://ebartocp.com/wp-json/wp/v2/media',
      form,
      {
        headers: {
          Authorization: `Bearer ${wpToken}`,
          ...form.getHeaders()
        }
      }
    );

    fs.unlinkSync(file.path); // מחיקת הקובץ המקומי אחרי העלאה

    res.json({ id: wpRes.data.id, url: wpRes.data.source_url });
  } catch (err) {
    console.error('❌ שגיאה בהעלאת תמונה ל-WP:', err.message);
    if (err.response) console.error('🔍 WP:', err.response.data);
    res.status(500).json({ message: 'שגיאה בהעלאת תמונה' });
  }
});

module.exports = router;
