#!/usr/bin/env python3
"""
Stable Diffusion XL Image Generator Service
This script generates images using Stable Diffusion XL base + refiner models
"""

import sys
import json
import base64
import os
from io import BytesIO

try:
    from diffusers import DiffusionPipeline
    import torch
    from PIL import Image
except ImportError as e:
    error_msg = f"Missing dependencies: {str(e)}. Please install: pip install diffusers torch pillow"
    print(json.dumps({"error": error_msg, "success": False}), file=sys.stderr)
    print(json.dumps({"error": error_msg, "success": False}))
    sys.exit(1)

def generate_image(prompt, num_steps=40, high_noise_frac=0.8, guidance_scale=7.5, width=1024, height=1024):
    """
    Generate image using Stable Diffusion XL
    """
    try:
        print("Loading models...", file=sys.stderr)
        
        # Check if CUDA is available
        device = "cuda" if torch.cuda.is_available() else "cpu"
        dtype = torch.float16 if device == "cuda" else torch.float32
        
        print(f"Using device: {device}, dtype: {dtype}", file=sys.stderr)
        
        # Load base model
        print("Loading base model...", file=sys.stderr)
        print("This may take a few minutes on first run...", file=sys.stderr)
        base = DiffusionPipeline.from_pretrained(
            "stabilityai/stable-diffusion-xl-base-1.0",
            torch_dtype=dtype,
            variant="fp16" if dtype == torch.float16 else None,
            use_safetensors=True,
            resume_download=True  # Resume if download was interrupted
        )
        base.to(device)
        print("Base model loaded successfully!", file=sys.stderr)
        
        # Load refiner
        print("Loading refiner model...", file=sys.stderr)
        print("This may take a few minutes on first run...", file=sys.stderr)
        refiner = DiffusionPipeline.from_pretrained(
            "stabilityai/stable-diffusion-xl-refiner-1.0",
            text_encoder_2=base.text_encoder_2,
            vae=base.vae,
            torch_dtype=dtype,
            use_safetensors=True,
            variant="fp16" if dtype == torch.float16 else None,
            resume_download=True  # Resume if download was interrupted
        )
        refiner.to(device)
        print("Refiner model loaded successfully!", file=sys.stderr)
        
        print("Generating image...", file=sys.stderr)
        print("This will take 30-120 seconds on CPU...", file=sys.stderr)
        
        # Run base pipeline
        print("Running base pipeline...", file=sys.stderr)
        image = base(
            prompt=prompt,
            num_inference_steps=num_steps,
            denoising_end=high_noise_frac,
            output_type="latent",
            guidance_scale=guidance_scale,
        ).images
        print("Base pipeline completed!", file=sys.stderr)
        
        # Run refiner
        print("Running refiner...", file=sys.stderr)
        image = refiner(
            prompt=prompt,
            num_inference_steps=num_steps,
            denoising_start=high_noise_frac,
            image=image,
            guidance_scale=guidance_scale,
        ).images[0]
        print("Refiner completed!", file=sys.stderr)
        
        # Resize if needed
        if image.size != (width, height):
            image = image.resize((width, height), Image.Resampling.LANCZOS)
        
        # Convert to base64
        buffered = BytesIO()
        image.save(buffered, format="PNG")
        img_base64 = base64.b64encode(buffered.getvalue()).decode()
        
        return {
            "success": True,
            "imageUrl": f"data:image/png;base64,{img_base64}",
            "prompt": prompt
        }
        
    except Exception as e:
        return {
            "error": str(e),
            "success": False
        }

if __name__ == "__main__":
    try:
        # Read input from command line
        input_data = json.loads(sys.argv[1])
        
        prompt = input_data.get("prompt", "")
        num_steps = input_data.get("num_steps", 40)
        high_noise_frac = input_data.get("high_noise_frac", 0.8)
        guidance_scale = input_data.get("guidance_scale", 7.5)
        width = input_data.get("width", 1024)
        height = input_data.get("height", 1024)
        
        result = generate_image(prompt, num_steps, high_noise_frac, guidance_scale, width, height)
        
        # Output JSON result
        print(json.dumps(result))
        
    except Exception as e:
        print(json.dumps({"error": str(e), "success": False}))
        sys.exit(1)

