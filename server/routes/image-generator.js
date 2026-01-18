const express = require('express');
const router = express.Router();
const { spawn, exec, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

// GET - Health check
router.get('/', (req, res) => {
  console.log('📥 GET /api/generate-image - Health check');
  const pythonScriptPath = path.join(__dirname, '../services/imageGenerator.py');
  const hasPythonService = fs.existsSync(pythonScriptPath);
  
  res.json({
    status: 'ok',
    service: 'Image Generator',
    pythonServiceAvailable: hasPythonService,
    pythonScriptPath: pythonScriptPath
  });
});

// POST - Generate image
router.post('/', async (req, res) => {
  try {
    console.log('📥 POST /api/generate-image - Received request');
    console.log('📦 Request body:', req.body);
    
    const { prompt, num_steps, high_noise_frac, guidance_scale, width, height } = req.body;
    
    if (!prompt) {
      console.log('❌ Missing prompt');
      return res.status(400).json({ error: 'Prompt is required' });
    }

    console.log('🎨 Image generation request:', { prompt, num_steps, high_noise_frac });

    // בדיקה אם יש Python service
    const pythonScriptPath = path.join(__dirname, '../services/imageGenerator.py');
    const hasPythonService = fs.existsSync(pythonScriptPath);
    console.log('🔍 Python service check:', { 
      path: pythonScriptPath, 
      exists: hasPythonService 
    });

    if (hasPythonService) {
      // קריאה ל-Python service
      console.log('✅ Using Python service');
      await generateImageWithPython(req, res);
    } else {
      // Fallback - שימוש ב-Hugging Face Inference API דרך השרת
      console.log('⚠️ Python service not found, using Hugging Face API');
      await generateImageWithHuggingFace(req, res);
    }
  } catch (err) {
    console.error('❌ Error in image generation route:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
});

async function generateImageWithPython(req, res) {
  const { prompt, num_steps, high_noise_frac, guidance_scale, width, height } = req.body;
  
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, '../services/imageGenerator.py');
    console.log('🐍 Running Python script:', pythonScript);
    
    // בדיקה אם Python מותקן - נסה python3 או python (לא py כי הוא לא מטפל נכון בנתיבים עם רווחים)
    const pythonCommands = ['python3', 'python'];
    let pythonCommand = 'python';
    let pythonFound = false;
    
    // נסה למצוא את הפקודה הנכונה
    const { execSync } = require('child_process');
    for (const cmd of pythonCommands) {
      try {
        execSync(`${cmd} --version`, { stdio: 'ignore', shell: true });
        pythonCommand = cmd;
        pythonFound = true;
        console.log(`✅ Found Python: ${cmd}`);
        break;
      } catch (e) {
        // המשך לנסות את הבא
        console.log(`⚠️ Python command '${cmd}' not found, trying next...`);
      }
    }
    
    // אם לא מצאנו python או python3, נסה py אבל עם טיפול מיוחד
    if (!pythonFound) {
      try {
        execSync('py --version', { stdio: 'ignore', shell: true });
        // py נמצא, אבל נשתמש בו רק אם אין אפשרות אחרת
        // ננסה למצוא את הנתיב המלא של python.exe דרך py
        try {
          const pythonPath = execSync('py -c "import sys; print(sys.executable)"', { encoding: 'utf8', shell: true }).trim();
          pythonCommand = pythonPath;
          pythonFound = true;
          console.log(`✅ Found Python via py launcher: ${pythonCommand}`);
        } catch (e) {
          pythonCommand = 'py';
          pythonFound = true;
          console.log(`⚠️ Using py launcher (may have issues with paths containing spaces)`);
        }
      } catch (e) {
        // py לא נמצא
      }
    }
    
    if (!pythonFound) {
      console.error('❌ Python not found in PATH');
      if (!res.headersSent) {
        return res.status(500).json({ 
          error: 'Python not found',
          details: 'Python is not installed or not in PATH. Please install Python 3.8+ and ensure it is accessible.',
          instructions: [
            '1. Install Python from https://www.python.org/downloads/',
            '2. Make sure to check "Add Python to PATH" during installation',
            '3. Restart your terminal/server after installation'
          ]
        });
      }
      return;
    }
    
    // הכנת ה-JSON argument
    const jsonArg = JSON.stringify({
      prompt,
      num_steps: num_steps || 40,
      high_noise_frac: high_noise_frac || 0.8,
      guidance_scale: guidance_scale || 7.5,
      width: width || 1024,
      height: height || 1024
    });
    
    // ב-Windows, השתמש ב-spawn עם array format - זה מטפל נכון בנתיבים עם רווחים
    // spawn עם array format לא צריך מרכאות - הוא מטפל בזה אוטומטית
    const isWindows = process.platform === 'win32';
    
    if (isWindows) {
      // ב-Windows, השתמש ב-execFile עם הנתיב המלא - זה מטפל נכון בנתיבים עם רווחים
      // execFile מטפל נכון בנתיבים עם רווחים ב-Windows
      console.log('🐍 Running command (Windows):', pythonCommand, pythonScript);
      console.log('🐍 Script path:', pythonScript);
      console.log('🐍 JSON arg length:', jsonArg.length);
      
      // execFile עם הנתיב המלא של python.exe והנתיב המלא של הסקריפט
      pythonProcess = execFile(pythonCommand, [pythonScript, jsonArg], {
        env: process.env,
        cwd: path.dirname(pythonScript), // עבוד מתוך התיקייה של הסקריפט
        maxBuffer: 50 * 1024 * 1024, // 50MB buffer for large outputs (images are big)
        timeout: 600000 // 10 minutes timeout - models take time to download and generate
      });
    } else {
      // ב-Linux/Mac, השתמש ב-spawn עם array
      console.log('🐍 Running command (Unix):', pythonCommand, pythonScript);
      pythonProcess = spawn(pythonCommand, [pythonScript, jsonArg], {
        shell: false,
        env: process.env
      });
    }

    let output = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (data) => {
      const dataStr = data.toString();
      output += dataStr;
      console.log('🐍 Python stdout:', dataStr.substring(0, 200));
    });

    pythonProcess.stderr.on('data', (data) => {
      const dataStr = data.toString();
      errorOutput += dataStr;
      console.log('🐍 Python stderr:', dataStr.substring(0, 200));
    });

    pythonProcess.on('error', (err) => {
      console.error('❌ Failed to start Python process:', err);
      if (!res.headersSent) {
        return res.status(500).json({ 
          error: `Failed to start Python: ${err.message}. Make sure Python is installed and in your PATH.`,
          details: 'Python might not be installed or not found in PATH. Please install Python 3.8+ and ensure it is accessible.'
        });
      }
    });

    pythonProcess.on('close', (code) => {
      console.log('🐍 Python process closed with code:', code);
      console.log('🐍 Full output length:', output.length);
      console.log('🐍 Full error length:', errorOutput.length);
      
      // אם זה timeout
      if (code === null) {
        console.error('❌ Python process timed out');
        if (!res.headersSent) {
          return res.status(500).json({ 
            error: 'Image generation timed out',
            details: 'The process took too long. This might happen on first run when downloading models (13GB). Please try again - subsequent runs will be faster.',
            timeout: true
          });
        }
        return;
      }
      
      if (code !== 0) {
        const fullError = errorOutput || output || 'Unknown error';
        console.error('❌ Python script error (full):', fullError);
        
        // בדיקה אם זה שגיאת התקנה
        if (fullError.includes('ModuleNotFoundError') || fullError.includes('No module named')) {
          if (!res.headersSent) {
            return res.status(500).json({ 
              error: 'Python dependencies not installed',
              details: 'Please install required packages: pip install diffusers torch transformers accelerate safetensors pillow numpy',
              fullError: fullError.substring(0, 1000)
            });
          }
        }
        
        if (!res.headersSent) {
          return res.status(500).json({ 
            error: `Python script failed: ${fullError.substring(0, 500)}`,
            exitCode: code,
            fullError: fullError.substring(0, 1000)
          });
        }
        return;
      }

      // אם אין output אבל גם אין שגיאה, זה יכול להיות שהסקריפט לא החזיר כלום
      if (!output.trim()) {
        console.error('❌ Python script returned no output');
        if (!res.headersSent) {
          return res.status(500).json({ 
            error: 'Python script returned no output. Check if the script is working correctly.',
            stderr: errorOutput.substring(0, 500)
          });
        }
        return;
      }

      try {
        // ה-output יכול להיות multiline - צריך למצוא את ה-JSON בתוכו
        // ה-JSON מתחיל ב-{ ומסתיים ב-}
        const jsonStart = output.indexOf('{');
        const jsonEnd = output.lastIndexOf('}') + 1;
        
        if (jsonStart === -1 || jsonEnd === 0) {
          throw new Error('No JSON found in output');
        }
        
        const jsonString = output.substring(jsonStart, jsonEnd);
        console.log('📦 Parsing JSON (length:', jsonString.length, 'chars)');
        console.log('📦 JSON start:', jsonString.substring(0, 100));
        
        const result = JSON.parse(jsonString);
        
        if (result.error) {
          console.error('❌ Python returned error:', result.error);
          if (!res.headersSent) {
            return res.status(500).json({ error: result.error });
          }
          return;
        }
        
        if (!result.success || !result.imageUrl) {
          console.error('❌ Invalid result structure:', result);
          if (!res.headersSent) {
            return res.status(500).json({ 
              error: 'Invalid result from Python script',
              result: result
            });
          }
          return;
        }
        
        console.log('✅ Image generated successfully');
        console.log('✅ Image URL length:', result.imageUrl.length);
        // החזרת URL של התמונה שנוצרה
        if (!res.headersSent) {
          res.json(result);
        }
      } catch (parseError) {
        console.error('❌ Error parsing Python output:', parseError);
        console.error('❌ Parse error message:', parseError.message);
        console.error('Raw output (first 500 chars):', output.substring(0, 500));
        console.error('Raw output (last 500 chars):', output.substring(Math.max(0, output.length - 500)));
        if (!res.headersSent) {
          res.status(500).json({ 
            error: 'Failed to parse Python script output',
            details: parseError.message,
            rawOutputStart: output.substring(0, 1000),
            rawOutputEnd: output.substring(Math.max(0, output.length - 1000))
          });
        }
      }
    });
  });
}

// Generate image using Hugging Face Inference API
async function generateImageWithHuggingFace(req, res) {
  const { prompt, num_steps, guidance_scale, width, height } = req.body;
  
  const HF_API_URL = 'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0';
  
  try {
    console.log('🌐 Sending request to Hugging Face API...');
    
    const requestBody = {
      inputs: prompt,
      parameters: {
        num_inference_steps: num_steps || 20,
        guidance_scale: guidance_scale || 7.5,
        width: width || 512,
        height: height || 512
      },
      options: {
        wait_for_model: true
      }
    };

    try {
      const response = await axios.post(HF_API_URL, requestBody, {
        headers: {
          'Content-Type': 'application/json'
        },
        responseType: 'arraybuffer', // לקבל את התמונה כ-buffer
        timeout: 300000 // 5 דקות timeout
      });

      console.log('✅ Hugging Face API response status:', response.status);

      // המרת buffer ל-base64
      const imageBuffer = Buffer.from(response.data);
      const base64Image = imageBuffer.toString('base64');
      
      console.log('✅ Image generated successfully via Hugging Face API');
      
      return res.json({
        success: true,
        imageUrl: `data:image/png;base64,${base64Image}`,
        prompt: prompt
      });
    } catch (axiosError) {
      // אם המודל לא זמין (503), מחכה ומנסה שוב
      if (axiosError.response && axiosError.response.status === 503) {
        const errorData = axiosError.response.data ? JSON.parse(Buffer.from(axiosError.response.data).toString()) : {};
        
        if (errorData.error?.includes('model is currently loading') || errorData.error?.includes('loading')) {
          console.log('⏳ Model is loading, waiting 10 seconds and retrying...');
          await new Promise(resolve => setTimeout(resolve, 10000));
          
          // נסה שוב (רק פעם אחת)
          try {
            const retryResponse = await axios.post(HF_API_URL, requestBody, {
              headers: {
                'Content-Type': 'application/json'
              },
              responseType: 'arraybuffer',
              timeout: 300000
            });
            
            const imageBuffer = Buffer.from(retryResponse.data);
            const base64Image = imageBuffer.toString('base64');
            
            console.log('✅ Image generated successfully after retry');
            
            return res.json({
              success: true,
              imageUrl: `data:image/png;base64,${base64Image}`,
              prompt: prompt
            });
          } catch (retryError) {
            const retryErrorData = retryError.response?.data ? JSON.parse(Buffer.from(retryError.response.data).toString()) : {};
            throw new Error(retryErrorData.error || `Model still loading. Please try again in a few minutes.`);
          }
        }
      }
      
      // שגיאה אחרת
      const errorData = axiosError.response?.data ? JSON.parse(Buffer.from(axiosError.response.data).toString()) : {};
      throw new Error(errorData.error || axiosError.message || `HTTP error! status: ${axiosError.response?.status || 'unknown'}`);
    }
  } catch (err) {
    console.error('❌ Error in Hugging Face API:', err);
    if (!res.headersSent) {
      return res.status(500).json({ 
        error: err.message || 'Failed to generate image via Hugging Face API',
        details: 'The Hugging Face API might be unavailable or the model is loading. Please try again later.'
      });
    }
  }
}

module.exports = router;

