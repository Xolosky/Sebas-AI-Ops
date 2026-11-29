"""Configuración global de Sebas AI Ops.

Los valores sensibles o dependientes del equipo se leen de variables de
entorno (ver `.env.example`). Nada interno de empresa va hardcodeado aquí.
"""
import os

try:  # .env opcional
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

BASE_DIR = os.getenv("SEBAS_BASE_DIR", r"C:\Zpython")

EDGE_DEBUG_PORT = int(os.getenv("EDGE_DEBUG_PORT", "9222"))
EDGE_USER_DIR = os.getenv("EDGE_USER_DIR", r"C:\ZedgeTemp")
EDGE_DRIVER_PATH = os.getenv(
    "EDGE_DRIVER_PATH", os.path.join(BASE_DIR, "edgedriver_win64", "msedgedriver.exe")
)

TESSERACT_PATH = os.getenv(
    "TESSERACT_PATH", os.path.join(BASE_DIR, "OCR", "Tesseract-OCR", "tesseract.exe")
)
VSCODE_PATH = os.getenv("VSCODE_PATH", "")  # vacío = usar `code` del PATH

OUTPUT_FOLDER = os.getenv("OUTPUT_FOLDER", os.path.join(BASE_DIR, "OCR", "Salidas"))

# URL de Jira a analizar (definir en .env, no subir al repo)
JIRA_URL = os.getenv("JIRA_URL", "")
