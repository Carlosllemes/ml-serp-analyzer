// Campo de filtro flutuante
const filtroDiv = document.createElement("div");
filtroDiv.innerHTML = `
  <div id="ml-filtro-panel" style="position:fixed;top:10px;right:270px;background:#fff;border:1.5px solid #555;padding:9px 10px;z-index:10001;border-radius:8px;font-family:sans-serif;box-shadow:2px 2px 8px #0001">
    <label style="font-size:14px">Ignorar produtos que contenham:<br>
      <input id="ml-filtro-palavras" type="text" style="width:180px;font-size:13px" placeholder="Kit&Combo&Caixa">
    </label>
    <button id="ml-filtro-btn" style="margin-left:10px;font-size:13px;padding:2px 8px;border-radius:4px;border:1px solid #aaa;cursor:pointer">Filtrar</button>
  </div>
`;
document.body.appendChild(filtroDiv);


function analisarSERP(ignorarPalavras = "") {
  // Remove painéis antigos
  document.querySelectorAll('.ml-metricas-panel').forEach(el => el.remove());

  // Prepara palavras para filtrar (case-insensitive)
  const palavras = ignorarPalavras.split('&').map(p => p.trim().toLowerCase()).filter(Boolean);

  // Lógica dos cards...
  const cards = document.querySelectorAll(".poly-component__price")
    ? Array.from(document.querySelectorAll(".poly-component__price")).map(el => el.closest('.ui-search-layout__item') || el.closest('[data-testid="product-card"]')).filter(Boolean)
    : [];

  let precos = [], notas = [], avaliacoes = [], descontos = [];
  let contFull = 0, contMaisVendido = 0, contDesconto = 0, totalAnalise = 0;

  cards.forEach(card => {
    // Título do produto
    const titulo = (card.querySelector('h2, h3, .ui-search-item__title, .poly-component__title')?.textContent || "").toLowerCase();
    // Ignorar se título contém alguma das palavras
    if (palavras.some(palavra => titulo.includes(palavra))) {
      card.style.opacity = "0.35"; // Desbotar visualmente os ignorados (opcional)
      return;
    }

    totalAnalise++;

    // Preço
    const priceEl = card.querySelector(".poly-component__price .andes-money-amount");
    let valor = null;
    if (priceEl) {
      const inteiro = priceEl.querySelector(".andes-money-amount__fraction")?.innerText || "0";
      const centavos = priceEl.querySelector(".andes-money-amount__cents")?.innerText || "00";
      valor = parseFloat(`${inteiro}.${centavos}`);
      if (!isNaN(valor)) precos.push(valor);
    }

    // FULL
    let isFull = !!card.querySelector('svg[aria-label="FULL"]');
    if (isFull) {
      card.style.border = "2px solid #4caf50";
      contFull++;
    }

    // MAIS VENDIDO
    let mvEl = card.querySelector('.poly-component__highlight');
    let isMaisVendido = mvEl && mvEl.textContent.includes('MAIS VENDIDO');
    if (isMaisVendido) {
      card.style.boxShadow = "0 0 10px 2px orange";
      contMaisVendido++;
    }

    // Avaliação
    let nota = null, qntAval = null;
    let avaliacaoEl = card.querySelector('.andes-visually-hidden');
    if (avaliacaoEl && avaliacaoEl.textContent.includes('Avaliação')) {
      nota = extrairNota(avaliacaoEl.textContent);
      qntAval = extrairAvaliacoes(avaliacaoEl.textContent);
      if (nota) notas.push(nota);
      if (qntAval) avaliacoes.push(qntAval);
      if (nota >= 5) card.style.background = "#e0f7fa";
    }

    // Desconto
    let descEl = card.querySelector('.andes-money-amount__discount');
    if (descEl) {
      descontos.push(parseInt(descEl.textContent));
      card.style.outline = "2px solid #d32f2f";
      contDesconto++;
    }
  });

  // Monta painel de métricas atualizado
  let painelHTML = `<div class="ml-metricas-panel" style="position:fixed;top:10px;right:10px;background:#fff;border:2px solid #000;padding:14px;z-index:9999;font-family:sans-serif;box-shadow:2px 2px 8px #0002;border-radius:8px;min-width:230px">
  <strong>📊 Métricas de Preço</strong><br>
  <span style="font-size:12px">Produtos analisados: <b>${totalAnalise}</b></span><br>`;

  if (precos.length) {
    const min = Math.min(...precos), max = Math.max(...precos), avg = precos.reduce((a,b)=>a+b,0)/precos.length;
    painelHTML += `
      Mais barato: <b style="color:green">R$ ${min.toFixed(2)}</b><br>
      Mais caro: <b style="color:red">R$ ${max.toFixed(2)}</b><br>
      Média: <b>R$ ${avg.toFixed(2)}</b><br>
    `;
  }
  if (notas.length) {
    const notaMedia = notas.reduce((a,b)=>a+b,0)/notas.length;
    painelHTML += `Nota média: <b>${notaMedia.toFixed(2)}</b><br>`;
  }
  if (avaliacoes.length) {
    painelHTML += `Mais avaliações: <b>${Math.max(...avaliacoes)}</b><br>`;
  }
  painelHTML += `
  Produtos FULL: <b>${contFull}</b><br>
  "Mais Vendido": <b>${contMaisVendido}</b><br>
  Com desconto: <b>${contDesconto}</b><br>
  </div>
  `;
  document.body.insertAdjacentHTML('beforeend', painelHTML);
}


function extrairAvaliacoes(str) {
  const match = /\((\d+)\s+avaliações?\)/.exec(str);
  return match ? parseInt(match[1]) : null;
}
function extrairNota(str) {
  const match = /Avaliação\s([\d.,]+)\sde\s5/.exec(str);
  return match ? parseFloat(match[1].replace(',', '.')) : null;
}


// Roda análise ao carregar a página
analisarSERP();

// Botão de filtro: reexecuta análise ao clicar
document.getElementById('ml-filtro-btn').onclick = () => {
  const palavras = document.getElementById('ml-filtro-palavras').value;
  analisarSERP(palavras);
};
