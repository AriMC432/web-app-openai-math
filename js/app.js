// ===============================================
// Obtener la API Key de OpenAI desde MockAPI (GET)
// ===============================================
const getOpenAIKey = async () => {
  try {
    const res = await fetch("https://690a3d7d1a446bb9cc21e87b.mockapi.io/apiKeyOpenAI");
    if (!res.ok) throw new Error("No se pudo acceder a MockAPI");
    const data = await res.json();
    console.log("Respuesta de MockAPI:", data);

    // Si MockAPI devuelve varios registros, usamos el primero
    return data[0].apikey;
  } catch (err) {
    console.error("Error al obtener la API Key:", err);
    throw err;
  }
};

// =======================================================
// Referencias a los elementos del DOM (HTML)
// =======================================================
const btnEvaluate = document.getElementById("btnEvaluate");  
const btnClear = document.getElementById("btnClear");        
const operationInput = document.getElementById("operationInput"); 
const statusMessage = document.getElementById("statusMessage");   
const resultValue = document.getElementById("resultValue");       
const resultLatex = document.getElementById("resultLatex");       

// =======================================================
// Evento principal: al hacer clic en el botón "Evaluar"
// =======================================================
btnEvaluate.addEventListener("click", async () => {
  const operation = operationInput.value.trim(); 

  if (!operation) {
    statusMessage.textContent = "Escribe una operación primero.";
    statusMessage.classList.remove("text-muted");
    statusMessage.classList.add("text-danger");
    return;
  }

  statusMessage.textContent = "Obteniendo API Key y consultando OpenAI...";
  statusMessage.classList.remove("text-danger");
  statusMessage.classList.add("text-muted");

  resultValue.innerHTML = '<span class="text-muted">Calculando…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Calculando…</span>';

  try {
    // ==========================================
    // 1️⃣ Obtener la API Key desde MockAPI
    // ==========================================
    const OPENAI_API_KEY = await getOpenAIKey();
    console.log("API Key obtenida:", OPENAI_API_KEY);

    // ==========================================
    // 2️⃣ Llamada POST a OpenAI usando la API Key obtenida
    // ==========================================
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`, // 👈 clave obtenida dinámicamente
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: `
          Eres una calculadora matemática.
          Debes evaluar la siguiente operación de manera precisa.

          Reglas IMPORTANTES:
          - Responde ÚNICAMENTE un JSON válido.
          - El JSON debe tener exactamente estos campos:
            {
              "resultado": number,
              "latex": string
            }
          - "resultado" es el valor numérico final de la operación.
          - "latex" es una expresión en LaTeX que muestre la operación y el resultado.
          - NO uses bloques de código, NO uses \`\`\`, NO pongas la palabra json.
          - Responde solo el JSON, sin texto adicional.

          Operación: ${operation}
        `,
        temperature: 0,
      }),
    });

    // ==========================================
    // Manejo de errores HTTP
    // ==========================================
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error HTTP:", response.status, errorText);
      throw new Error(`Error HTTP ${response.status}`);
    }

    // ==========================================
    // 3️⃣ Procesar la respuesta de OpenAI
    // ==========================================
    const data = await response.json();
    console.log("Respuesta completa de OpenAI:", data);

    let rawText = data.output_text;
    if (!rawText && data.output && data.output[0]?.content?.[0]?.text) {
      rawText = data.output[0].content[0].text;
    }

    if (!rawText) throw new Error("No se encontró el texto de salida.");

    rawText = rawText.trim();
    if (rawText.startsWith("```")) {
      const firstNewline = rawText.indexOf("\n");
      if (firstNewline !== -1) rawText = rawText.slice(firstNewline + 1);
      if (rawText.endsWith("```")) rawText = rawText.slice(0, -3);
      rawText = rawText.trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      console.error("No se pudo hacer JSON.parse(rawText):", rawText);
      throw new Error("La IA no regresó un JSON válido.");
    }

    const { resultado, latex } = parsed;
    if (resultado === undefined || typeof latex !== "string") {
      throw new Error("El JSON no contiene los campos esperados.");
    }

    // ==========================================
    // 4️⃣ Mostrar resultados en pantalla
    // ==========================================
    resultValue.textContent = resultado;
    resultLatex.innerHTML = `$$${latex}$$`;

    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise();
    }

    statusMessage.textContent = "Operación evaluada correctamente ✅";
    statusMessage.classList.remove("text-danger");
    statusMessage.classList.add("text-success");
  } catch (err) {
    // ==========================================
    // Manejador de errores
    // ==========================================
    console.error(err);
    statusMessage.textContent = "Ocurrió un error al obtener la clave o llamar a la API.";
    statusMessage.classList.remove("text-success", "text-muted");
    statusMessage.classList.add("text-danger");
    resultValue.innerHTML = '<span class="text-muted">Sin resultado por error…</span>';
    resultLatex.innerHTML = '<span class="text-muted">Sin resultado por error…</span>';
  }
});

// =======================================================
// Evento del botón "Limpiar"
// =======================================================
btnClear.addEventListener("click", () => {
  operationInput.value = "";
  statusMessage.textContent = "";
  resultValue.innerHTML = '<span class="text-muted">Sin resultado aún…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Sin resultado aún…</span>';
});
