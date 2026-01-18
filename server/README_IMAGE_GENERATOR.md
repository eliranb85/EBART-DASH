# 🎨 Image Generator Setup Instructions

## התקנת Python Dependencies

כדי להשתמש ב-Image Generator, צריך להתקין את הספריות הבאות:

### 1. התקנת Python (אם עדיין לא מותקן)
- הורד מ: https://www.python.org/downloads/
- ודא ש-Python 3.8+ מותקן

### 2. התקנת PyTorch עם CUDA (למחשבים עם GPU)

**למחשבים עם NVIDIA GPU:**
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

**למחשבים ללא GPU (CPU בלבד):**
```bash
pip install torch torchvision torchaudio
```

### 3. התקנת שאר ה-Dependencies

```bash
cd server
pip install -r requirements.txt
```

או ידנית:
```bash
pip install diffusers transformers accelerate safetensors pillow numpy
```

## שימוש

1. פתח את הטאב "🎨 Image Generator" באפליקציה
2. הזן prompt (תיאור התמונה)
3. התאם הגדרות (אופציונלי)
4. לחץ "צור תמונה"

## הערות חשובות

- **זמן יצירה**: יצירת תמונה יכולה לקחת 30-120 שניות, תלוי בחומרה
- **זיכרון**: המודלים דורשים לפחות 8GB RAM (מומלץ 16GB+)
- **GPU**: מומלץ מאוד להשתמש ב-GPU (NVIDIA עם CUDA) - זה מאיץ את התהליך פי 10-50
- **דיסק**: המודלים תופסים כ-13GB דיסק (SDXL Base + Refiner)

## פתרון בעיות

### שגיאה: "CUDA out of memory"
- הקטן את `num_steps` או `width`/`height`
- או השתמש ב-CPU במקום GPU

### שגיאה: "Module not found"
- ודא שהתקנת את כל ה-dependencies: `pip install -r requirements.txt`

### יצירה איטית מאוד
- ודא שיש לך GPU עם CUDA
- בדוק ש-PyTorch מזהה את ה-GPU: `python -c "import torch; print(torch.cuda.is_available())"`

## אלטרנטיבה: שימוש ב-API חיצוני

אם אין לך GPU או לא רוצה להתקין את המודלים, אפשר להשתמש ב-API חיצוני כמו:
- Replicate API
- Stability AI API
- Hugging Face Inference API

ערוך את `server/routes/image-generator.js` כדי להשתמש ב-API חיצוני במקום Python script.

