const monedas = {
  dolar: { nombre: "Dólar estadounidense", simbolo: "USD" },
  euro:  { nombre: "Euro",                 simbolo: "EUR" },
  uf:    { nombre: "Unidad de Fomento",    simbolo: "UF"  },
  utm:   { nombre: "UTM",                  simbolo: "UTM" },
};

let chartInstance = null;

const inputMonto    = document.getElementById("monto");
const selectMoneda  = document.getElementById("moneda");
const btnConvertir  = document.getElementById("btn-convertir");
const resultadoEl   = document.getElementById("resultado");
const errorEl       = document.getElementById("error");
const chartSection  = document.getElementById("chart-section");
const ctx           = document.getElementById("grafico").getContext("2d");

async function fetchIndicador(codigo) {
  const res = await fetch(`https://mindicador.cl/api/${codigo}`);
  if (!res.ok) throw new Error(`Error ${res.status}: no se pudo obtener la respuesta del servidor.`);
  return res.json();
}

function convertirMonto(monto, valorMoneda) {
  return monto / valorMoneda;
}

function mostrarResultado(monto, resultado, codigo) {
  const { nombre, simbolo } = monedas[codigo];
  const montoCLP  = Number(monto).toLocaleString("es-CL");
  const valorConv = resultado.toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  resultadoEl.innerHTML = `
    <p class="resultado__label">Resultado de la conversión</p>
    <p class="resultado__valor">$ ${montoCLP} CLP</p>
    <p class="resultado__igual">=</p>
    <p class="resultado__converted">${valorConv} <span>${simbolo}</span></p>
    <p class="resultado__nombre">${nombre}</p>
  `;
  resultadoEl.classList.remove("hidden");
}

function mostrarError(mensaje) {
  errorEl.textContent = mensaje;
  errorEl.classList.remove("hidden");
  resultadoEl.classList.add("hidden");
  chartSection.classList.add("hidden");
}

function limpiarError() {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
}

function renderGrafico(serie, codigo) {
  const datos  = serie.slice(0, 10).reverse();
  const labels = datos.map((d) => new Date(d.fecha).toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit" }));
  const values = datos.map((d) => d.valor);

  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: `Valor ${monedas[codigo].simbolo} (últimos 10 días)`,
          data: values,
          borderColor: "#e94560",
          backgroundColor: "rgba(233, 69, 96, 0.08)",
          borderWidth: 2.5,
          pointBackgroundColor: "#e94560",
          pointRadius: 4,
          tension: 0.35,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#444", font: { size: 13 } } },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ` ${ctx.parsed.y.toLocaleString("es-CL", { minimumFractionDigits: 2 })} CLP`,
          },
        },
      },
      scales: {
        x: { ticks: { color: "#666" }, grid: { color: "#f0f0f0" } },
        y: { ticks: { color: "#666" }, grid: { color: "#f0f0f0" } },
      },
    },
  });

  chartSection.classList.remove("hidden");
}

async function handleConvertir() {
  limpiarError();

  const monto  = inputMonto.value.trim();
  const codigo = selectMoneda.value;

  if (!monto || isNaN(monto) || Number(monto) <= 0) {
    mostrarError("Por favor ingresa un monto válido en pesos chilenos (número mayor a 0).");
    return;
  }

  btnConvertir.disabled = true;
  btnConvertir.textContent = "Consultando...";

  try {
    const data     = await fetchIndicador(codigo);
    const valor    = data.serie[0].valor;
    const resultado = convertirMonto(Number(monto), valor);
    mostrarResultado(monto, resultado, codigo);
    renderGrafico(data.serie, codigo);
  } catch (err) {
    mostrarError(`No se pudo completar la conversión. ${err.message}`);
  } finally {
    btnConvertir.disabled = false;
    btnConvertir.textContent = "Convertir";
  }
}

btnConvertir.addEventListener("click", handleConvertir);

inputMonto.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleConvertir();
});
