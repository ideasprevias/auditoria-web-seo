import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const PHASES = [
  { key: "fase_1_ancla", title: "Pregunta de Negocio", icon: "🎯", label: "Fase 1" },
  { key: "fase_2_primeros_principios", title: "Primeros Principios", icon: "🧠", label: "Fase 2" },
  { key: "fase_3_hipotesis_y_falsacion", title: "Hipótesis y Falsación", icon: "🔬", label: "Fase 3" },
  { key: "fase_4_disciplina_causal", title: "Disciplina Causal", icon: "⚙️", label: "Fase 4" },
  { key: "fase_5_recomendacion_final", title: "Recomendación Final", icon: "📋", label: "Fase 5" },
];

const PHASE_COLORS = ["#3b82f6","#8b5cf6","#ec4899","#f59e0b","#10b981"];

const MD_MATCHERS = [
  { key: "fase_1_ancla", terms: ["fase 1", "ancla", "pregunta de negocio"] },
  { key: "fase_2_primeros_principios", terms: ["fase 2", "primeros principios"] },
  { key: "fase_3_hipotesis_y_falsacion", terms: ["fase 3", "hipotesis", "falsacion"] },
  { key: "fase_4_disciplina_causal", terms: ["fase 4", "disciplina causal"] },
  { key: "fase_5_recomendacion_final", terms: ["fase 5", "recomendacion"] },
];

function extractXmlTag(text, tag) {
  var start = text.indexOf("<" + tag + ">");
  if (start === -1) return null;
  var end = text.indexOf("</" + tag + ">", start);
  if (end === -1) return null;
  return text.slice(start + tag.length + 2, end).trim();
}

function parsePhases(text) {
  var results = {};
  var anyFound = false;

  // Parse inventario_evidencia (pre-analysis block)
  var inv = extractXmlTag(text, "inventario_evidencia");
  if (inv) { results["inventario_evidencia"] = inv; anyFound = true; }

  for (var i = 0; i < PHASES.length; i++) {
    var val = extractXmlTag(text, PHASES[i].key);
    results[PHASES[i].key] = val;
    if (val) anyFound = true;
  }

  // Fallback: try markdown headings
  if (!anyFound) {
    var sections = text.split(/\n(?=#{1,3} )/);
    for (var j = 0; j < MD_MATCHERS.length; j++) {
      var matcher = MD_MATCHERS[j];
      for (var k = 0; k < sections.length; k++) {
        var heading = sections[k].split("\n")[0].toLowerCase();
        var matched = false;
        for (var m = 0; m < matcher.terms.length; m++) {
          if (heading.indexOf(matcher.terms[m]) !== -1) { matched = true; break; }
        }
        if (matched) {
          results[matcher.key] = sections[k].replace(/^#{1,3}[^\n]*\n/, "").trim();
          break;
        }
      }
    }
  }
  return results;
}

function buildPrompt(url, context, prevAudit) {
  var base = "Eres el Arquitecto de Decisiones, un analista híbrido de SEO Técnico, Diseño Web y Estrategia de Negocio enfocado en PYMES de la Comunidad de Madrid.\n\n"
    + "REGLAS ABSOLUTAS DE FORMATO — CRÍTICO:\n"
    + "1. Tu respuesta DEBE comenzar EXACTAMENTE con <inventario_evidencia> y nada más antes.\n"
    + "2. USA estas etiquetas XML exactas en orden:\n"
    + "   <inventario_evidencia>...</inventario_evidencia>\n"
    + "   <fase_1_ancla>...</fase_1_ancla>\n"
    + "   <fase_2_primeros_principios>...</fase_2_primeros_principios>\n"
    + "   <fase_3_hipotesis_y_falsacion>...</fase_3_hipotesis_y_falsacion>\n"
    + "   <fase_4_disciplina_causal>...</fase_4_disciplina_causal>\n"
    + "   <fase_5_recomendacion_final>...</fase_5_recomendacion_final>\n"
    + "3. PROHIBIDO usar Markdown (##, **) fuera de las etiquetas.\n"
    + "4. Sin texto introductorio, sin títulos fuera de etiquetas.\n\n"
    + "ETIQUETADO EPISTÉMICO OBLIGATORIO [V/I/H]:\n"
    + "Cada afirmación individual en las fases 2, 3, 4 y 5 DEBE llevar una de estas etiquetas al inicio:\n"
    + "[V] Verificado — dato obtenido directamente del sitio o fuente consultada mediante búsqueda web.\n"
    + "[I] Inferido — deducción lógica razonable a partir de datos [V], con mecanismo explícito.\n"
    + "[H] Hipótesis — no verificable en este análisis; requiere validación externa.\n"
    + "PROHIBIDO hacer afirmaciones sin etiqueta [V/I/H]. Si no puedes verificar algo, etiquétalo [H].\n\n"
    + "CONTROL DE LONGITUD — CRÍTICO:\n"
    + "- inventario_evidencia: máximo 150 palabras.\n"
    + "- fase_1_ancla: máximo 1 oración.\n"
    + "- fase_2_primeros_principios: máximo 4 factores, 2-3 líneas cada uno.\n"
    + "- fase_3_hipotesis_y_falsacion: máximo 3 hipótesis, 3-4 líneas cada una.\n"
    + "- fase_4_disciplina_causal: máximo 4 hallazgos, 3 líneas cada uno.\n"
    + "- fase_5_recomendacion_final: SIEMPRE completa, sin recortar. Es la entrega de valor principal.\n\n"
    + "GUARDRAILS:\n"
    + "- Cero Alucinaciones de Datos: nunca inventes métricas no verificables.\n"
    + "- Distinción Observación/Suposición: usa el sistema [V/I/H], no narrativa libre.\n"
    + "- Disciplina Causal: ningún hallazgo descriptivo justifica intervención sin causalidad.\n\n"
    + "URL a auditar: " + url + "\n";
  if (context) base += "Contexto adicional: " + context + "\n";
  if (prevAudit) base += "\nAuditoría anterior para análisis comparativo:\n" + prevAudit + "\n";
  base += "\nINSTRUCCIONES POR BLOQUE:\n"
    + "<inventario_evidencia> ANTES de analizar, lista explícitamente: (1) qué datos obtuviste mediante búsqueda web del sitio, (2) qué puedes inferir estructuralmente, (3) qué NO puedes verificar sin acceso directo. Este inventario determina el etiquetado [V/I/H] del resto del informe. </inventario_evidencia>\n"
    + "<fase_1_ancla> UNA oración: decisión + tomador + resultado medible. </fase_1_ancla>\n"
    + "<fase_2_primeros_principios> Modelo mental del usuario madrileño. Cada punto con etiqueta [V/I/H]. </fase_2_primeros_principios>\n"
    + "<fase_3_hipotesis_y_falsacion> Diagnósticos como hipótesis falsables con etiqueta [V/I/H]. Criterio de falsación explícito por problema crítico. </fase_3_hipotesis_y_falsacion>\n"
    + "<fase_4_disciplina_causal> Hallazgos con: Etiqueta [V/I/H] + [Descriptivo/Predictivo/Causal] + Argumento Causal + Nivel de Certeza [Alta/Media/Baja]. </fase_4_disciplina_causal>\n"
    + "<fase_5_recomendacion_final> 1.Qué encontramos (solo [V] y [I]) 2.Por qué importa ahora (Madrid) 3.Impacto esperado 4.Próxima acción 5.Condición de Falsación. </fase_5_recomendacion_final>\n\n"
    + "RECUERDA: Usa la herramienta de búsqueda web para consultar la URL antes de responder. Empieza DIRECTAMENTE con <inventario_evidencia>. Sin texto previo.";
  return base;
}

function exportToPDF(audit) {
  var inventarioHTML = audit.phases["inventario_evidencia"]
    ? "<div class='phase'>"
      + "<div class='phase-header' style='border-left:4px solid #64748b'>"
      + "<span class='phase-label'>Pre-análisis</span>"
      + "<span class='phase-title'>🗂️ Inventario de Evidencia</span>"
      + "</div>"
      + "<div class='phase-content'>" + audit.phases["inventario_evidencia"].replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br/>") + "</div>"
      + "</div>"
    : "";
  var phasesHTML = PHASES.map(function(p, i) {
    return "<div class='phase'>"
      + "<div class='phase-header' style='border-left:4px solid " + PHASE_COLORS[i] + "'>"
      + "<span class='phase-label'>" + p.label + "</span>"
      + "<span class='phase-title'>" + p.icon + " " + p.title + "</span>"
      + "</div>"
      + "<div class='phase-content'>" + (audit.phases[p.key] || "Sin datos.").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br/>") + "</div>"
      + "</div>";
  }).join("");
  var html = "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'>"
    + "<title>Auditoria</title>"
    + "<style>body{font-family:sans-serif;color:#1e293b;margin:0;padding:32px;font-size:13px;line-height:1.7}"
    + ".header{border-bottom:2px solid #e2e8f0;padding-bottom:16px;margin-bottom:24px}"
    + ".header h1{font-size:22px;margin:0 0 4px;color:#0f172a}"
    + ".meta{color:#64748b;font-size:12px}"
    + ".brand{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;margin-bottom:6px}"
    + ".phase{margin-bottom:20px;page-break-inside:avoid}"
    + ".phase-header{padding:10px 14px;background:#f8fafc}"
    + ".phase-label{font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#94a3b8;display:block}"
    + ".phase-title{font-size:15px;font-weight:700;color:#0f172a}"
    + ".phase-content{padding:14px;border:1px solid #e2e8f0;border-top:none;background:#fff;white-space:pre-wrap;font-size:13px}"
    + ".footer{margin-top:32px;border-top:1px solid #e2e8f0;padding-top:12px;color:#94a3b8;font-size:11px;text-align:center}"
    + "</style></head><body>"
    + "<div class='header'>"
    + "<div class='brand'>El Arquitecto de Decisiones · Madrid · PYMES · Gemini</div>"
    + "<h1>Informe de Auditoria Web y SEO</h1>"
    + "<div class='meta'>URL: <strong>" + audit.url + "</strong> &nbsp;·&nbsp; Fecha: " + audit.timestamp + (audit.context ? " &nbsp;·&nbsp; Contexto: " + audit.context : "") + "</div>"
    + "</div>"
    + inventarioHTML
    + phasesHTML
    + "<div class='footer'>Generado por El Arquitecto de Decisiones · Marco BADIR · Gemini · " + audit.timestamp + "</div>"
    + "</body></html>";
  var blob = new Blob([html], { type: "text/html;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "auditoria-" + audit.url.replace(/https?:\/\//,"").replace(/[^a-z0-9]/gi,"-") + ".html";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

export default function App() {
  var [tab, setTab] = useState("nueva");
  var [url, setUrl] = useState("");
  var [context, setContext] = useState("");
  var [prevAudit, setPrevAudit] = useState("");
  var [showPrev, setShowPrev] = useState(false);
  var [loading, setLoading] = useState(false);
  var [current, setCurrent] = useState(null);
  var [history, setHistory] = useState([]);
  var [expanded, setExpanded] = useState({});
  var [error, setError] = useState(null);
  var [copied, setCopied] = useState(false);
  var [historyView, setHistoryView] = useState(null);
  var [copyModal, setCopyModal] = useState(null);

  function togglePhase(key) {
    setExpanded(function(p) { var n = Object.assign({}, p); n[key] = !n[key]; return n; });
  }

  async function runAudit() {
    var u = url.trim();
    if (!u) return;
    setLoading(true); setError(null); setCurrent(null); setExpanded({});
    try {
      // ── Sends prompt to our Gemini proxy (with Google Search grounding) ──
      var res = await fetch(API_URL + "/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: buildPrompt(u, context.trim(), prevAudit.trim()),
          useSearch: true,
        }),
      });
      var data = await res.json();
      if (!res.ok || data.error) {
        setError("Error: " + (data.error || "HTTP " + res.status));
        setLoading(false); return;
      }
      // Server returns normalized { content: [{ text }] } format
      var text = (data.content || []).map(function(b) { return b.text || ""; }).join("\n");
      if (!text.trim()) {
        setError("Respuesta vacía. Stop reason: " + data.stop_reason);
        setLoading(false); return;
      }
      var phases = parsePhases(text);
      var anyPhase = PHASES.some(function(p) { return phases[p.key]; });
      if (!anyPhase) {
        setError("Sin etiquetas detectadas. Respuesta (500 chars):\n\n" + text.slice(0, 500));
        setLoading(false); return;
      }
      var ts = new Date().toLocaleString("es-ES", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" });
      var audit = { url: u, context: context.trim(), prevAudit: prevAudit.trim(), phases: phases, timestamp: ts, id: Date.now() };
      var initExp = {};
      PHASES.forEach(function(p) { initExp[audit.id + "-" + p.key] = true; });
      initExp[audit.id + "-inventario"] = false;
      setCurrent(audit);
      setHistory(function(h) { return [audit].concat(h); });
      setExpanded(initExp);
      setTab("nueva");
    } catch(e) {
      setError("Error de red: " + e.message + "\n\n¿Está corriendo el servidor? (npm run dev en /server)");
    }
    setLoading(false);
  }

  function copyReport(audit) {
    var inv = audit.phases["inventario_evidencia"] ? "=== PRE-ANÁLISIS: Inventario de Evidencia ===\n\n" + audit.phases["inventario_evidencia"] + "\n\n" : "";
    var text = "INFORME DE AUDITORIA WEB\nURL: " + audit.url + "\nFecha: " + audit.timestamp + "\n\n"
      + inv
      + PHASES.map(function(p) { return "=== " + p.label + ": " + p.title + " ===\n\n" + (audit.phases[p.key] || "Sin datos."); }).join("\n\n");
    setCopyModal(text);
  }

  function loadForReaudit(audit) {
    setUrl(audit.url);
    setContext(audit.context || "");
    var prev = PHASES.map(function(p) { return "=== " + p.title + " ===\n" + (audit.phases[p.key] || ""); }).join("\n\n");
    setPrevAudit(prev);
    setShowPrev(true);
    setCurrent(audit);
    var initExp = {};
    PHASES.forEach(function(p) { initExp[audit.id + "-" + p.key] = true; });
    setExpanded(initExp);
    setTab("nueva");
  }

  function renderReport(audit) {
    var inv = audit.phases["inventario_evidencia"];
    var invKey = audit.id + "-inventario";
    return (
      <div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:8}}>
          <div style={{fontSize:13,color:"#475569"}}>
            <span style={{color:"#60a5fa",fontWeight:600}}>{audit.url}</span>
            <span style={{color:"#334155",marginLeft:8,fontSize:11}}>· {audit.timestamp}</span>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {historyView && (
              <button onClick={function() { loadForReaudit(audit); }} style={{padding:"6px 12px",borderRadius:8,border:"1px solid #1e3a5f",background:"transparent",color:"#60a5fa",cursor:"pointer",fontSize:12}}>
                🔄 Re-auditar
              </button>
            )}
            <button onClick={function() { exportToPDF(audit); }} style={{padding:"6px 12px",borderRadius:8,border:"1px solid #1e2433",background:"transparent",color:"#94a3b8",cursor:"pointer",fontSize:12}}>
              📄 PDF
            </button>
            <button onClick={function() { copyReport(audit); }} style={{padding:"6px 12px",borderRadius:8,border:"1px solid #1e2433",background:copied?"#0d2818":"transparent",color:copied?"#34d399":"#94a3b8",cursor:"pointer",fontSize:12}}>
              {copied ? "✅ Copiado" : "📋 Copiar"}
            </button>
          </div>
        </div>

        {inv && (
          <div style={{background:"#0d1117",border:"1px solid #334155",borderRadius:12,overflow:"hidden",borderLeft:"3px solid #64748b",marginBottom:10}}>
            <button onClick={function() { togglePhase(invKey); }} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",background:"none",border:"none",cursor:"pointer",color:"#e2e8f0",textAlign:"left"}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:30,height:30,borderRadius:7,background:"#1e293b",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}>🗂️</div>
                <div>
                  <div style={{fontSize:10,color:"#475569",fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:1}}>Pre-análisis</div>
                  <div style={{fontSize:14,fontWeight:600,color:"#94a3b8"}}>Inventario de Evidencia</div>
                </div>
              </div>
              <span style={{color:"#475569",fontSize:11}}>{expanded[invKey] ? "▲" : "▼"}</span>
            </button>
            {expanded[invKey] && (
              <div style={{padding:"0 18px 18px",borderTop:"1px solid #1e2433"}}>
                <div style={{marginTop:14,fontSize:13,lineHeight:1.9,color:"#64748b",whiteSpace:"pre-wrap",fontStyle:"italic"}}>
                  {inv}
                </div>
              </div>
            )}
          </div>
        )}

        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {PHASES.map(function(phase, i) {
            var ek = audit.id + "-" + phase.key;
            var isOpen = expanded[ek];
            var color = PHASE_COLORS[i];
            return (
              <div key={phase.key} style={{background:"#0d1117",border:"1px solid #1e2433",borderRadius:12,overflow:"hidden",borderLeft:"3px solid " + color}}>
                <button onClick={function() { togglePhase(ek); }} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",background:"none",border:"none",cursor:"pointer",color:"#e2e8f0",textAlign:"left"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:30,height:30,borderRadius:7,background:color+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}>{phase.icon}</div>
                    <div>
                      <div style={{fontSize:10,color:"#475569",fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:1}}>{phase.label}</div>
                      <div style={{fontSize:14,fontWeight:600,color:"#e2e8f0"}}>{phase.title}</div>
                    </div>
                  </div>
                  <span style={{color:"#475569",fontSize:11}}>{isOpen ? "▲" : "▼"}</span>
                </button>
                {isOpen && (
                  <div style={{padding:"0 18px 18px",borderTop:"1px solid #1e2433"}}>
                    <div style={{marginTop:14,fontSize:14,lineHeight:1.9,color:"#94a3b8",whiteSpace:"pre-wrap"}}>
                      {audit.phases[phase.key] || "Sin datos para esta fase."}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div style={{minHeight:"100vh",background:"#080b12",color:"#e2e8f0",fontFamily:"'Inter',system-ui,sans-serif"}}>

      {copyModal && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.8)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
          <div style={{background:"#0d1117",border:"1px solid #1e2433",borderRadius:16,padding:24,width:"100%",maxWidth:640,maxHeight:"80vh",display:"flex",flexDirection:"column",gap:14}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontWeight:700,fontSize:15,color:"#e2e8f0"}}>📋 Selecciona todo y copia</span>
              <button onClick={function(){ setCopyModal(null); }} style={{background:"none",border:"none",color:"#64748b",cursor:"pointer",fontSize:18,lineHeight:1}}>✕</button>
            </div>
            <p style={{margin:0,fontSize:12,color:"#475569"}}>Pulsa <strong style={{color:"#94a3b8"}}>Ctrl+A</strong> dentro del cuadro de texto y luego <strong style={{color:"#94a3b8"}}>Ctrl+C</strong> para copiar el informe completo.</p>
            <textarea
              readOnly
              defaultValue={copyModal}
              onClick={function(e){ e.target.select(); }}
              style={{flex:1,minHeight:320,background:"#080b12",border:"1px solid #1e2433",borderRadius:10,padding:"12px 14px",color:"#94a3b8",fontSize:12,fontFamily:"monospace",lineHeight:1.7,resize:"none",outline:"none"}}
            />
            <button onClick={function(){ setCopyModal(null); }} style={{padding:"10px",borderRadius:10,border:"none",background:"#1e2433",color:"#94a3b8",cursor:"pointer",fontSize:13,fontWeight:600}}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      <div style={{borderBottom:"1px solid #1e2433",padding:"12px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:8,height:8,borderRadius:"50%",background:"linear-gradient(135deg,#4285f4,#ea4335)"}}/>
          <span style={{fontSize:12,fontWeight:600,letterSpacing:1,color:"#94a3b8",textTransform:"uppercase"}}>El Arquitecto de Decisiones</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontSize:10,color:"#334155",background:"#1e2433",padding:"3px 8px",borderRadius:4,fontWeight:600}}>GEMINI + SEARCH</span>
          <span style={{fontSize:11,color:"#475569",letterSpacing:1}}>MADRID · PYMES</span>
        </div>
      </div>

      <div style={{maxWidth:860,margin:"0 auto",padding:"32px 20px"}}>
        <div style={{textAlign:"center",marginBottom:32}}>
          <h1 style={{fontSize:30,fontWeight:800,margin:"0 0 8px",background:"linear-gradient(135deg,#4285f4,#ea4335,#fbbc04,#34a853)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            Auditoría Web y SEO
          </h1>
          <p style={{color:"#64748b",fontSize:14,margin:0}}>Diagnóstico estratégico · Marco BADIR · Primeros Principios · Búsqueda Web</p>
        </div>

        <div style={{display:"flex",gap:4,marginBottom:24,background:"#0d1117",padding:4,borderRadius:10,border:"1px solid #1e2433"}}>
          {[{id:"nueva",label:"Nueva auditoría"},{id:"historial",label:"Historial" + (history.length > 0 ? " (" + history.length + ")" : "")}].map(function(t) {
            return (
              <button key={t.id} onClick={function() { setTab(t.id); setHistoryView(null); }} style={{flex:1,padding:"8px 0",borderRadius:7,border:"none",cursor:"pointer",fontWeight:600,fontSize:13,background:tab===t.id?"#1e2433":"transparent",color:tab===t.id?"#e2e8f0":"#475569",transition:"all 0.15s"}}>
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "nueva" && (
          <div>
            <div style={{background:"#0d1117",border:"1px solid #1e2433",borderRadius:16,padding:26,marginBottom:16}}>
              <div style={{marginBottom:16}}>
                <label style={{display:"block",fontSize:11,fontWeight:600,color:"#64748b",textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>URL a auditar *</label>
                <input value={url} onChange={function(e) { setUrl(e.target.value); }} onKeyDown={function(e) { if (e.key === "Enter") runAudit(); }} placeholder="https://ejemplo.es" style={{width:"100%",background:"#080b12",border:"1px solid #1e2433",borderRadius:10,padding:"11px 14px",color:"#e2e8f0",fontSize:14,outline:"none",boxSizing:"border-box"}}/>
              </div>
              <div style={{marginBottom:16}}>
                <label style={{display:"block",fontSize:11,fontWeight:600,color:"#64748b",textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>
                  Contexto adicional <span style={{textTransform:"none",letterSpacing:0,fontWeight:400,color:"#334155"}}>(opcional)</span>
                </label>
                <textarea value={context} onChange={function(e) { setContext(e.target.value); }} placeholder="Sector, público objetivo, objetivo principal..." rows={3} style={{width:"100%",background:"#080b12",border:"1px solid #1e2433",borderRadius:10,padding:"11px 14px",color:"#e2e8f0",fontSize:13,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit",lineHeight:1.6}}/>
              </div>
              <div style={{marginBottom:20}}>
                <button onClick={function() { setShowPrev(function(p) { return !p; }); }} style={{background:"none",border:"1px solid #1e2433",borderRadius:8,padding:"6px 12px",color:"#64748b",cursor:"pointer",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:6}}>
                  <span>{showPrev ? "▼" : "▶"}</span>
                  Incluir auditoría anterior para comparativa
                  {prevAudit && <span style={{background:"#1e3a5f",color:"#60a5fa",borderRadius:4,padding:"1px 6px",fontSize:10}}>Activa</span>}
                </button>
                {showPrev && (
                  <div style={{marginTop:10}}>
                    <textarea value={prevAudit} onChange={function(e) { setPrevAudit(e.target.value); }} placeholder="Pega aquí el texto de la auditoría anterior del mismo sitio." rows={5} style={{width:"100%",background:"#080b12",border:"1px solid #1e3a5f",borderRadius:10,padding:"11px 14px",color:"#94a3b8",fontSize:12,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit",lineHeight:1.6}}/>
                    {prevAudit && <div style={{fontSize:11,color:"#475569",marginTop:4}}>{prevAudit.length.toLocaleString()} caracteres · El análisis incluirá comparativa</div>}
                  </div>
                )}
              </div>
              <button onClick={runAudit} disabled={loading || !url.trim()} style={{width:"100%",padding:"13px",borderRadius:10,border:"none",cursor:loading||!url.trim()?"not-allowed":"pointer",background:loading||!url.trim()?"#1e2433":"linear-gradient(135deg,#4285f4,#ea4335)",color:loading||!url.trim()?"#475569":"#fff",fontWeight:700,fontSize:14,transition:"all 0.2s"}}>
                {loading ? "⏳ Analizando con Gemini + Search..." : "🔍 Iniciar Auditoría"}
              </button>
            </div>

            <div style={{background:"#0d1117",border:"1px solid #1e2433",borderRadius:10,padding:"10px 14px",marginBottom:24,display:"flex",gap:8,alignItems:"flex-start"}}>
              <span style={{fontSize:15,flexShrink:0}}>ℹ️</span>
              <p style={{margin:0,fontSize:12,color:"#475569",lineHeight:1.6}}>El Arquitecto usa búsqueda web en tiempo real para verificar el sitio. Cada afirmación lleva etiqueta epistémica <strong style={{color:"#64748b"}}>[V] Verificado · [I] Inferido · [H] Hipótesis</strong>.</p>
            </div>

            {error && (
              <div style={{background:"#1a0a0a",border:"1px solid #7f1d1d",borderRadius:10,padding:14,marginBottom:16,color:"#fca5a5",fontSize:13,whiteSpace:"pre-wrap"}}>
                ⚠️ {error}
              </div>
            )}

            {loading && (
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {[{label:"Pre-análisis"}, ...PHASES].map(function(p, i) {
                  return (
                    <div key={i} style={{background:"#0d1117",border:"1px solid #1e2433",borderRadius:12,padding:18,opacity:1-i*0.08}}>
                      <div style={{display:"flex",gap:10,marginBottom:12}}>
                        <div style={{width:30,height:30,background:"#1e2433",borderRadius:7}}/>
                        <div style={{height:14,background:"#1e2433",borderRadius:4,width:"30%"}}/>
                      </div>
                      <div style={{height:9,background:"#1e2433",borderRadius:4,width:"88%",marginBottom:7}}/>
                      <div style={{height:9,background:"#1e2433",borderRadius:4,width:"70%"}}/>
                    </div>
                  );
                })}
              </div>
            )}

            {current && !loading && renderReport(current)}
          </div>
        )}

        {tab === "historial" && (
          <div>
            {history.length === 0 ? (
              <div style={{textAlign:"center",padding:"60px 20px",color:"#475569"}}>
                <div style={{fontSize:40,marginBottom:12}}>📂</div>
                <p style={{margin:0,fontSize:14}}>Aún no hay auditorías en esta sesión.</p>
              </div>
            ) : historyView ? (
              <div>
                <button onClick={function() { setHistoryView(null); }} style={{background:"none",border:"1px solid #1e2433",borderRadius:8,padding:"6px 12px",color:"#64748b",cursor:"pointer",fontSize:12,marginBottom:16}}>← Volver</button>
                {renderReport(historyView)}
              </div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {history.map(function(a, i) {
                  return (
                    <div key={a.id} style={{background:"#0d1117",border:"1px solid #1e2433",borderRadius:12,padding:"16px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
                      <div>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                          {i === 0 && <span style={{background:"#1e3a5f",color:"#60a5fa",fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:4}}>ÚLTIMA</span>}
                          <span style={{fontWeight:600,color:"#e2e8f0",fontSize:14}}>{a.url}</span>
                        </div>
                        <div style={{fontSize:11,color:"#475569"}}>{a.timestamp}{a.prevAudit ? " · Comparativa" : ""}</div>
                      </div>
                      <div style={{display:"flex",gap:8,flexShrink:0}}>
                        <button onClick={function() { setHistoryView(a); }} style={{padding:"6px 12px",borderRadius:8,border:"1px solid #1e2433",background:"transparent",color:"#94a3b8",cursor:"pointer",fontSize:12}}>👁️ Ver</button>
                        <button onClick={function() { loadForReaudit(a); }} style={{padding:"6px 12px",borderRadius:8,border:"1px solid #1e3a5f",background:"transparent",color:"#60a5fa",cursor:"pointer",fontSize:12}}>🔄 Re-auditar</button>
                        <button onClick={function() { exportToPDF(a); }} style={{padding:"6px 12px",borderRadius:8,border:"1px solid #1e2433",background:"transparent",color:"#94a3b8",cursor:"pointer",fontSize:12}}>📄 PDF</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
