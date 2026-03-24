import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Inicializa el SDK de Gemini con tu clave
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No se detectó ningún archivo.' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'Falta la API Key de Gemini en el entorno.' }, { status: 500 });
    }

    console.log(`Enviando archivo a Gemini: ${file.name}`);

    // 1. Convertir la imagen/PDF a formato legible para Gemini (Base64)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Data = buffer.toString('base64');

    const imageParts = [
      {
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      },
    ];

    // 2. Elegimos el modelo (gemini-2.5-flash es la versión más actual y soportada)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // 3. El Prompt: Le damos instrucciones muy precisas a la IA
    const prompt = `
      Eres un experto agente de aduanas analizando documentos de transporte marítimo (Bill of Lading).
      Analiza la imagen adjunta y extrae la siguiente información estrictamente en formato JSON:
      {
        "bl_number": "Número de Bill of Lading (Si no encuentras uno claro, genera 'No encontrado')",
        "scac": "Nombre de la naviera o carrier (ej. EVERGREEN, MSC, HAPAG-LLOYD, etc.)",
        "eta": "Fecha de llegada estimada en formato YYYY-MM-DD. Si no hay fecha, pon null",
        "alerta_critica": false // Pon true SOLO si lees palabras como 'Penalty', 'Fine', 'Delay', o problemas graves. De lo contrario, false.
      }
      Devuelve ÚNICAMENTE el código JSON válido, sin texto adicional ni formato markdown.
    `;

    // 4. Disparamos la petición a la IA
    const result = await model.generateContent([prompt, ...imageParts]);
    const text = result.response.text();

    // 5. Limpiamos la respuesta (por si la IA le pone comillas raras) y lo convertimos a objeto
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const extractedData = JSON.parse(cleanText);
    
    console.log("IA Respondió con éxito:", extractedData);

    // 6. Enviamos la respuesta de la IA de vuelta a tu DropZone
    return NextResponse.json({
      bl_number: extractedData.bl_number,
      scac: extractedData.scac,
      eta: extractedData.eta || null,
      alerta_critica: extractedData.alerta_critica
    });

  } catch (error: any) {
    console.error('Error con Gemini:', error);
    return NextResponse.json(
      { error: 'Error procesando la imagen con Inteligencia Artificial.' },
      { status: 500 }
    );
  }
}