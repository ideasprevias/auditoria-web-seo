# 🎯 Auditoría Web y SEO — El Arquitecto de Decisiones (Gemini)

Herramienta de diagnóstico estratégico para sitios web de PYMEs, basada en el marco **BADIR** y el pensamiento de **primeros principios**. Versión local para Windows con **Google Gemini** como motor de análisis.

![Stack](https://img.shields.io/badge/React-18-blue) ![Stack](https://img.shields.io/badge/Express-4-green) ![API](https://img.shields.io/badge/Gemini-2.0_Flash-orange)

---

## ¿Qué hace?

Introduce la URL de cualquier PYME y obtén un informe de auditoría estructurado en 5 fases analíticas:

| Fase | Nombre | Qué analiza |
|------|--------|-------------|
| 🎯 1 | Pregunta de Negocio | Define la decisión, el decisor y el resultado medible |
| 🧠 2 | Primeros Principios | Modelo mental del usuario, descarte de métricas de vanidad |
| 🔬 3 | Hipótesis y Falsación | Diagnósticos falsables con criterios explícitos |
| ⚙️ 4 | Disciplina Causal | Clasifica hallazgos: Descriptivo / Predictivo / Causal |
| 📋 5 | Recomendación Final | Impacto esperado + próxima acción + condición de falsación |

Cada hallazgo incluye nivel de certeza y un criterio de falsación — lo que lo convertiría en incorrecto.

## Arquitectura

```
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   Frontend       │      │   Servidor       │      │   Gemini API     │
│   React + Vite   │─────▶│   Express proxy  │─────▶│   Google AI      │
│   :5173          │◀─────│   :3001          │◀─────│                  │
└──────────────────┘      └──────────────────┘      └──────────────────┘
                               ▲
                               │ API key segura
                               │ (solo en .env)
```

**¿Por qué un proxy?** La API key de Gemini nunca llega al navegador. Vive en el archivo `.env` del servidor, que Git ignora.

## Funcionalidades

- **Auditoría en 5 fases** con parsing XML automático
- **Análisis comparativo** — pega una auditoría anterior para detectar evolución
- **Exportación a PDF/HTML** de cada informe
- **Historial de sesión** con re-auditoría en un clic
- **Guardrails epistémicos** — separación observación/suposición
- **Scripts Windows** — `INSTALAR.bat` e `INICIAR.bat` para arrancar con doble clic

## Inicio rápido en Windows

### Requisitos previos

1. **Node.js 18+** → [Descargar aquí](https://nodejs.org) (elige la versión LTS)
2. **API key de Gemini** → [Consigue una gratis aquí](https://aistudio.google.com/apikey)

### Pasos

```
1.  Descarga o clona este repositorio
2.  Doble clic en INSTALAR.bat
3.  Edita .env → pega tu GEMINI_API_KEY
4.  Doble clic en INICIAR.bat
5.  Se abre http://localhost:5173 en tu navegador
```

### Setup manual (macOS / Linux)

```bash
git clone https://github.com/TU-USUARIO/auditoria-web-seo-gemini.git
cd auditoria-web-seo-gemini

cp .env.example .env
# Edita .env con tu GEMINI_API_KEY

cd server && npm install
cd ../frontend && npm install

# Terminal 1:
cd server && npm run dev

# Terminal 2:
cd frontend && npm run dev
```

## Modelos soportados

Cambia `GEMINI_MODEL` en `.env`:

| Modelo | Velocidad | Calidad | Coste |
|--------|-----------|---------|-------|
| `gemini-2.0-flash` (default) | Rápido | Buena | Gratis con límites |
| `gemini-2.5-flash` | Rápido | Muy buena | Gratis con límites |
| `gemini-2.5-pro` | Medio | Excelente | Pago |

## Seguridad

- La API key vive solo en `.env` (nunca llega al frontend)
- `.gitignore` excluye `.env` del repositorio
- CORS restringido al origen del frontend

## Stack

- **Frontend:** React 18, Vite
- **Backend:** Express, dotenv
- **API:** Google Gemini (generativelanguage API)

## Marco Teórico

Esta herramienta implementa una síntesis de:

- **BADIR Framework** (Aryng) — Business question → Analysis plan → Data → Insights → Recommendation
- **Epistemología de primeros principios** (Feynman) — Construir modelos mentales antes de medir
- **Falsación popperiana** — Cada diagnóstico debe poder ser refutado

## Licencia

MIT

---

*Desarrollado como herramienta de portfolio para análisis de datos y auditoría de IA.*
