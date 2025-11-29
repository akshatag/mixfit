import { NextResponse } from "next/server"
import { GoogleGenAI } from "@google/genai"
import fs from "fs"
import path from "path"

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Read model image from public folder
    const modelPath = path.join(process.cwd(), "public", "model.jpg")
    const modelImageBuffer = fs.readFileSync(modelPath)
    const modelImageBase64 = modelImageBuffer.toString("base64")

    // Construct the parts array for the prompt
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [
      { text: "You are a fashion stylist. I will provide a picture of a man (the model) and several articles of clothing. Please describe in vivid detail how this man would look wearing these specific clothes. Visualize the fit, the color combination, and the overall style. Make sure to maintain the original pose of the model and composition of the model picture. Respond with an image only. Furthermore, make sure the background is plain white. There should be no background behind the model." },
      { 
        inlineData: { 
          data: modelImageBase64, 
          mimeType: "image/jpeg" 
        } 
      }
    ]

    // Add uploaded items from formData
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        const buffer = Buffer.from(await value.arrayBuffer())
        parts.push({
          text: `Clothing Item (${key}):`
        })
        parts.push({
          inlineData: {
            data: buffer.toString("base64"),
            mimeType: value.type
          }
        })
      }
    }

    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: parts,
        config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
            aspectRatio: '16:9',
            imageSize: 'LARGE',
        },
        },
    });

    const candidate = response.candidates?.[0];
    let generatedImageBase64 = null;
    let generatedText = "";

    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.text) {
          generatedText += part.text;
        } else if (part.inlineData) {
          generatedImageBase64 = part.inlineData.data;
        }
      }
    }
    
    console.log("Gemini Response Text:", generatedText);

    return NextResponse.json({ 
      success: true, 
      message: generatedText,
      image: generatedImageBase64
    })
  } catch (error) {
    console.error("Error processing request:", error)
    return NextResponse.json({ 
      success: false, 
      message: "Failed to process visualization request" 
    }, { status: 500 })
  }
}
