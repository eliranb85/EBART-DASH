// שימוש ב-Hugging Face Inference API דרך השרת (כדי להימנע מ-CORS)
const API_BASE = 'http://localhost:5000';

export async function generateImage(prompt, settings = {}) {
  try {
    console.log('🎨 Generating image with Hugging Face API (via server)');
    console.log('📦 Prompt:', prompt);
    console.log('📦 Settings:', settings);
    
    const url = `${API_BASE}/api/generate-image`;
    const requestBody = {
      prompt: prompt,
      num_steps: settings.numSteps || 20,
      guidance_scale: settings.guidanceScale || 7.5,
      width: settings.width || 512,
      height: settings.height || 512
    };

    console.log('🌐 Sending request to server:', url);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    console.log('📥 Response status:', response.status, response.statusText);

    if (!response.ok) {
      let errorData = {};
      try {
        const errorText = await response.text();
        errorData = errorText ? JSON.parse(errorText) : {};
      } catch (e) {
        console.error('❌ Failed to parse error response:', e);
      }
      
      const errorMessage = errorData.error || `HTTP error! status: ${response.status}`;
      console.error('❌ Error:', errorMessage);
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('✅ Image generated successfully');
    return data;
  } catch (error) {
    console.error('❌ Error generating image:', error);
    
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error('❌ לא ניתן להתחבר לשרת. ודא שהשרת רץ על פורט 5000.');
    }
    
    throw error;
  }
}

