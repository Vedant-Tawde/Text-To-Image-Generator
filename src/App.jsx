import { useState } from 'react'
import './index.css'

function App() {
  const [prompt, setPrompt] = useState('')
  const [image, setImage] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  // Use the API and handle both JSON (base64) and Blob responses
  async function query(data) {
    const token = import.meta.env.VITE_HF_TOKEN || "";
    
    const response = await fetch(
      "https://router.huggingface.co/nscale/v1/images/generations",
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        method: "POST",
        body: JSON.stringify(data),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      let errMsg = "Failed to generate image";
      try { const errObj = JSON.parse(errText); errMsg = errObj.error || errMsg; } catch(e) { errMsg = errText || errMsg; }
      throw new Error(errMsg);
    }
    
    // The API might return JSON containing the base64 string because we passed response_format: 'b64_json'
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      const json = await response.json();
      
      // OpenAI compatible response format
      if (json.data && json.data.length > 0) {
        if (json.data[0].b64_json) {
          return `data:image/jpeg;base64,${json.data[0].b64_json}`;
        } else if (json.data[0].url) {
          return json.data[0].url;
        }
      }
      
      // Fallback if structure is different
      throw new Error("Invalid image format received from server API.");
    }

    // Standard Hugging Face inference returns an image blob
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const imageUrl = await query({
        response_format: "b64_json", 
        prompt: prompt.trim(),
        model: "stabilityai/stable-diffusion-xl-base-1.0"
      });
      
      setImage(imageUrl);
    } catch (err) {
      console.error("Error generating image:", err);
      setError(err.message || "An unexpected error occurred while generating the image.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app-container">
      <div className="header">
        <h1>AI Image Generator</h1>
        <p>Powered by SDXL & Hugging Face</p>
      </div>

      <div className="input-container">
        <textarea 
          className="prompt-input"
          placeholder="Describe the image you want to generate (e.g. 'Astronaut riding a horse')..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          disabled={isLoading}
        />
        
        <button 
          className="generate-btn" 
          onClick={handleGenerate} 
          disabled={isLoading || !prompt.trim()}
        >
          {isLoading ? (
            <>
              <div className="spinner"></div>
              Generating...
            </>
          ) : (
            'Generate Image'
          )}
        </button>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="image-display">
        {isLoading ? (
            <div className="spinner image-spinner"></div>
        ) : image ? (
           <img src={image} alt={`Generated visual for: ${prompt}`} className="generated-image" />
        ) : (
          <div className="placeholder-text">
            <span className="placeholder-icon">✨</span>
            Your generated image will appear here
          </div>
        )}
      </div>
    </div>
  )
}

export default App
