/* =========================================================
   BEDCOL — comportamento da página
   ========================================================= */


(function () {
  'use strict';

  const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ano no rodapé ---------- */
  const ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- traços SVG que se desenham ---------- */
  document.querySelectorAll('.desenha *, .linha').forEach(function (el) {
    el.setAttribute('pathLength', '1');
  });

  /* ---------- menu em telemóvel ---------- */
  const botaoMenu = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');

  function fecharMenu() {
    botaoMenu.setAttribute('aria-expanded', 'false');
    botaoMenu.setAttribute('aria-label', 'Abrir menu');
    menu.classList.remove('aberto');
  }
  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', function () {
      const aberto = botaoMenu.getAttribute('aria-expanded') === 'true';
      botaoMenu.setAttribute('aria-expanded', String(!aberto));
      botaoMenu.setAttribute('aria-label', aberto ? 'Abrir menu' : 'Fechar menu');
      menu.classList.toggle('aberto', !aberto);
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) fecharMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aberto')) { fecharMenu(); botaoMenu.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('aberto') && !e.target.closest('.cabecalho')) fecharMenu();
    });
  }

  /* ---------- scroll: cabeçalho, progresso, parallax ---------- */
  const cabecalho = document.querySelector('.cabecalho');
  const barra = document.querySelector('.progresso span');
  const parallax = reduzMovimento ? [] : Array.from(document.querySelectorAll('[data-parallax]'));
  const desvanece = reduzMovimento ? null : document.querySelector('[data-desvanece]');
  const logoGrande = document.querySelector('.hero__logo');
  let pedido = false;

  function aoRolar() {
    const y = window.scrollY;
    cabecalho.classList.toggle('rolado', y > 20);
    // o logótipo do cabeçalho só aparece quando o logótipo grande do topo sai de vista
    const limite = logoGrande ? logoGrande.getBoundingClientRect().bottom + y - cabecalho.offsetHeight : 20;
    cabecalho.classList.toggle('com-marca', y > limite);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (barra) barra.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    if (y < window.innerHeight * 1.5) {
      const forca = window.innerWidth < 600 ? 0.35 : 1; // parallax mais suave em telemóvel
      parallax.forEach(function (el) {
        let t = 'translate3d(0,' + (y * parseFloat(el.dataset.parallax) * forca).toFixed(1) + 'px,0)';
        // o colchão aproxima-se (cresce um pouco) enquanto se desce a página
        if (el.dataset.escala) t += ' scale(' + Math.min(1.25, 1 + y * parseFloat(el.dataset.escala) * forca * forca).toFixed(4) + ')';
        el.style.transform = t;
      });
      if (desvanece) desvanece.style.opacity = Math.min(1, Math.max(0, 1 - (y - 120) / (window.innerHeight * 0.9))).toFixed(3);
    }
    pedido = false;
  }
  /* ---------- topo: as camadas seguem o rato (só em computador) ---------- */
  const areaRato = document.querySelector('[data-rato-area]');
  if (areaRato && !reduzMovimento && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let pedidoRato = false, ultimo = null;
    areaRato.addEventListener('pointermove', function (e) {
      ultimo = e;
      if (pedidoRato) return;
      pedidoRato = true;
      requestAnimationFrame(function () {
        const r = areaRato.getBoundingClientRect();
        areaRato.style.setProperty('--mx', (((ultimo.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        areaRato.style.setProperty('--my', (((ultimo.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
        pedidoRato = false;
      });
    });
    areaRato.addEventListener('pointerleave', function () {
      areaRato.style.setProperty('--mx', 0);
      areaRato.style.setProperty('--my', 0);
    });
  }

  window.addEventListener('scroll', function () {
    if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); }
  }, { passive: true });
  aoRolar();

  /* ---------- aparecer ao fazer scroll ---------- */
  const alvos = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduzMovimento) {
    const obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('visivel');
          if (en.target.classList.contains('camadas__palco')) {
            // deixa a caixa aparecer e depois "abre" o colchão
            setTimeout(function () { en.target.classList.add('explodido'); }, 250);
          }
          obs.unobserve(en.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
    alvos.forEach(function (el) { obs.observe(el); });
  } else {
    alvos.forEach(function (el) { el.classList.add('visivel', 'explodido'); });
  }

  /* ---------- menu: secção ativa ---------- */
  const linksMenu = document.querySelectorAll('.menu a[href^="#"]:not(.btn)');
  if ('IntersectionObserver' in window) {
    const mapa = {};
    linksMenu.forEach(function (a) { mapa[a.getAttribute('href').slice(1)] = a; });
    const obsSec = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        const link = mapa[en.target.id];
        if (link && en.isIntersecting) {
          linksMenu.forEach(function (l) { l.classList.remove('ativo'); l.removeAttribute('aria-current'); });
          link.classList.add('ativo');
          link.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(mapa).forEach(function (id) {
      const s = document.getElementById(id);
      if (s) obsSec.observe(s);
    });
  }

  /* ---------- fotos dos modelos (só aparecem se o ficheiro existir) ---------- */
  document.querySelectorAll('[data-foto]').forEach(function (caixa) {
    const img = new Image();
    img.onload = function () {
      img.alt = 'Fotografia do modelo de colchão';
      img.width = 800; img.height = 600;
      img.loading = 'lazy';
      caixa.innerHTML = '';
      caixa.appendChild(img);
    };
    img.src = caixa.dataset.foto;
  });

  /* ---------- seletor de medidas ---------- */
  document.querySelectorAll('[data-medidas]').forEach(function (bloco) {
    const cama = bloco.querySelector('.medidas__cama');
    const leitura = bloco.querySelector('.medidas__leitura');
    const botoes = bloco.querySelectorAll('button');
    function escolher(b) {
      botoes.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      cama.style.setProperty('--l', b.dataset.l);
      cama.style.setProperty('--c', b.dataset.c);
      leitura.textContent = b.dataset.l + ' × ' + b.dataset.c + ' cm';
      bloco.dataset.escolha = b.textContent;
    }
    botoes.forEach(function (b) { b.addEventListener('click', function () { escolher(b); }); });
    escolher(bloco.querySelector('[aria-pressed="true"]') || botoes[0]);
  });

  /* ---------- contacto: copiar o email ---------- */
  document.querySelectorAll("[data-copiar]").forEach(function (botao) {
    const aviso = botao.closest(".contacto__cartao").querySelector(".contacto__aviso");
    const rotulo = botao.querySelector("span");
    botao.addEventListener("click", function () {
      const texto = botao.dataset.copiar;
      const feito = function () {
        rotulo.textContent = "Copiado!";
        if (aviso) aviso.textContent = "Email copiado: " + texto;
        setTimeout(function () { rotulo.textContent = "Copiar email"; }, 2200);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(texto).then(feito, function () { if (aviso) aviso.textContent = "Não foi possível copiar. O email é " + texto + "."; });
      } else {
        const t = document.createElement("textarea");
        t.value = texto; t.setAttribute("readonly", ""); t.style.position = "absolute"; t.style.left = "-9999px";
        document.body.appendChild(t); t.select();
        let ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        document.body.removeChild(t);
        if (ok) feito(); else if (aviso) aviso.textContent = "Não foi possível copiar. O email é " + texto + ".";
      }
    });
  });
})();
