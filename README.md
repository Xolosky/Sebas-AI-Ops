# 🧠 Sebas-AI-Ops

> Sistema creativo y operativo para automatizar y potenciar proyectos personales y profesionales con inteligencia artificial.

## 🔥 Propósito

Centralizar scripts, automatizaciones, plantillas y herramientas desarrolladas por **Sebas AI** para potenciar flujos de trabajo, contenido y soluciones inteligentes.

## 🗂️ Estructura del proyecto

```
├── scripts/      Herramientas ejecutables
│   ├── Field_Sniffer.py        Extrae campos (select / multi-tag) de una página Jira abierta en Edge → JSON + Excel
│   └── text_sniper_live_v2.py  OCR por selección de pantalla (Ctrl+Shift+C) → archivo de texto
├── src/          Configuración compartida (sebas_ai_config.py)
├── docs/         Documentación
├── plantillas/   Plantillas
├── assets/       Recursos
├── logs/         Logs (ignorados por git)
└── *.bat         Utilidades de Windows (setup, push, .gitkeep)
```

## ⚙️ Configuración

1. `pip install -r requirements.txt`
2. Copia `.env.example` a `.env` y ajusta rutas y `JIRA_URL` (no se sube a git).
3. Descarga [msedgedriver](https://developer.microsoft.com/microsoft-edge/tools/webdriver/) con la misma versión que tu Edge y apunta `EDGE_DRIVER_PATH` a él. Instala [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki) y define `TESSERACT_PATH`.

Requiere Windows (usa `ctypes.windll` y `keyboard`).
