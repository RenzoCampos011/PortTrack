# api/index.py
from fastapi import FastAPI, UploadFile, File, HTTPException
import os
import json
import requests
from datetime import datetime, timedelta
import google.generativeai as genai

app = FastAPI()

# 🔑 Las credenciales ahora se leen de las variables de entorno de Vercel
SINAY_API_KEY = os.getenv("SINAY_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel('gemini-2.5-flash')

PROMPT_GEMINI = """Actúa como un experto en logística portuaria y extracción de datos. Tu objetivo es analizar el documento adjunto (Bill of Lading / BL) y extraer la información.
Debes devolver exclusivamente un objeto JSON con:
1. "bill_of_lading": El número (ej. MAEU123456789).
2. "carrier_name": El nombre de la naviera.
3. "carrier_scac": El código SCAC de 4 letras. 
No añadas texto explicativo, solo el JSON."""

@app.post("/api/procesar-bl")
async def procesar_bl(file: UploadFile = File(...)):
    try:
        # 1. Leer el archivo subido en memoria (sin guardarlo en disco)
        contenido_archivo = await file.read()
        
        # Preparar el archivo para Gemini (usamos el formato de bytes)
        documento = {
            "mime_type": file.content_type,
            "data": contenido_archivo
        }

        # 2. Consultar a Gemini
        response = model.generate_content([documento, PROMPT_GEMINI])
        raw_text = response.text.replace("```json", "").replace("```", "").strip()
        datos_bl = json.loads(raw_text)
        
        bl_number = datos_bl.get("bill_of_lading")
        scac = datos_bl.get("carrier_scac")
        
        if not bl_number or not scac:
            raise HTTPException(status_code=400, detail="No se pudo extraer BL o SCAC del documento.")

        # 3. Consultar a Sinay
        url_sinay = f"https://api.sinay.ai/container-tracking/api/v2/shipment?shipmentNumber={bl_number}&sealine={scac}&type=bill_of_lading"
        res_sinay = requests.get(url_sinay, headers={"API_KEY": SINAY_API_KEY})
        datos_sinay = res_sinay.json()

        # 4. Extraer Datos (Misma lógica que tenías)
        ruta = datos_sinay.get("route", {})
        pod = ruta.get("pod", {})
        
        eta_raw = (
            datos_sinay.get("estimatedTimeOfArrival") or 
            pod.get("estimatedTimeOfArrival") or pod.get("eta") or 
            pod.get("date") or datos_sinay.get("eta") or "Fecha no encontrada"
        )

        eta_str = "Fecha no encontrada"
        alerta_critica = False

        if eta_raw != "Fecha no encontrada":
            try:
                dt = datetime.fromisoformat(str(eta_raw).replace("Z", "+00:00"))
                eta_str = dt.strftime("%Y-%m-%d %H:%M:%S")
                
                # Lógica de alerta
                ahora = datetime.now(dt.tzinfo)
                diferencia = dt - ahora
                if timedelta(hours=-48) <= diferencia <= timedelta(hours=24):
                    alerta_critica = True
            except:
                eta_str = str(eta_raw).replace(",", " ")

        # 5. Devolver JSON al Frontend para que lo muestre bonito
        return {
            "status": "success",
            "bl_number": bl_number,
            "scac": scac,
            "eta": eta_str,
            "alerta_critica": alerta_critica
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))