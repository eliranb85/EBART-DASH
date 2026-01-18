const API_KEY = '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';
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export async function analyzeImage(imageFile, prompt = 'תאר את התמונה בפירוט') {
  try {
    console.log('🔍 Analyzing image:', imageFile.name, 'with prompt:', prompt);
    
    // Convert image file to base64
    const base64Image = await fileToBase64(imageFile);
    
    // Prepare the request
    const messages = [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: prompt
          },
          {
            type: 'image_url',
            image_url: {
              url: base64Image
            }
          }
        ]
      }
    ];

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'HTTP-Referer': window.location.origin || 'http://localhost:3000',
        'X-Title': 'EB Art Management',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemma-3-4b-it:free',
        messages: messages
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const analysis = data.choices[0].message.content;
      console.log('✅ Image analysis completed');
      return { analysis };
    } else {
      throw new Error('Invalid response format from API');
    }
  } catch (error) {
    console.error('❌ Error analyzing image:', error);
    throw error;
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

