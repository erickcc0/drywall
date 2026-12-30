/* ==================================================
   CONFIGURACIÓN
   ================================================== */
const WHATSAPP = "51992050831"; // código de país + número, sin espacios
const SEGUNDOS_POR_FOTO = 6.5; // duración de cada foto de la portada

/* Atajos para buscar elementos */
const $ = (selector, base = document) => base.querySelector(selector);
const $$ = (selector, base = document) => [...base.querySelectorAll(selector)];

/* Preferencias y herramientas disponibles */
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hayGsap = Boolean(window.gsap && window.ScrollTrigger && window.SplitText);
const animar = hayGsap && !sinMovimiento;
if (hayGsap) gsap.registerPlugin(ScrollTrigger, SplitText);

/* ==================================================
   WHATSAPP: función central de enlaces
   Todo elemento con data-wa="mensaje" abre el chat
   con ese mensaje ya escrito.
   ================================================== */
function enlaceWhatsApp(mensaje) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

function prepararEnlace(enlace) {
  enlace.href = enlaceWhatsApp(enlace.dataset.wa);
  enlace.target = "_blank";
  enlace.rel = "noopener";
}

$$("[data-wa]").forEach(prepararEnlace);
$("#anio").textContent = new Date().getFullYear();

/* ==================================================
   HEADER: fondo sólido, menú móvil y sección actual
   ================================================== */
const cabecera = $("#cabecera");
const menu = $("#menu");
const hamburguesa = $(".hamburguesa");

const revisarCabecera = () => cabecera.classList.toggle("solida", scrollY > 40);
addEventListener("scroll", revisarCabecera, { passive: true });
revisarCabecera();

function abrirMenu(abierto) {
  menu.classList.toggle("abierto", abierto);
  hamburguesa.setAttribute("aria-expanded", abierto);
  hamburguesa.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  document.documentElement.style.overflow = abierto ? "hidden" : "";
}
hamburguesa.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
menu.addEventListener("click", (e) => e.target.closest("a") && abrirMenu(false));
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("abierto")) {
    abrirMenu(false);
    hamburguesa.focus();
  }
});
matchMedia("(min-width: 1101px)").addEventListener("change", () => abrirMenu(false));

/* Subraya en el menú la sección visible */
const vigia = new IntersectionObserver(
  (entradas) => {
    entradas.forEach(({ isIntersecting, target }) => {
      const enlace = $(`a[href="#${target.id}"]`, menu);
      if (enlace) enlace.classList.toggle("actual", isIntersecting);
    });
  },
  { rootMargin: "-45% 0px -50% 0px" },
);
$$("main > section[id]").forEach((seccion) => vigia.observe(seccion));

/* ==================================================
   HERO: slider con cambio por paneles verticales
   La foto nueva baja en cinco franjas, como placas
   que se van montando sobre la estructura.
   ================================================== */
(function slider() {
  const fotos = $$(".hero-foto");
  const barras = $$(".hero-barras button");
  const pausa = $(".hero-pausa");
  const PANELES = 5;
  let actual = 0;
  let enPausa = sinMovimiento;
  let visible = true;
  let transcurrido = 0;
  let ultimo = performance.now();
  let cambiando = false;

  const pintarBarras = () =>
    barras.forEach((barra, i) => {
      const avance = i < actual ? 1 : i === actual ? transcurrido / SEGUNDOS_POR_FOTO : 0;
      barra.firstElementChild.style.setProperty("--avance", Math.min(avance, 1));
      barra.setAttribute("aria-current", i === actual);
    });

  /* Dibuja las cinco franjas con distinta altura */
  function recorte(alturas) {
    const ancho = 100 / PANELES;
    const puntos = ["0% 0%", "100% 0%"];
    for (let i = PANELES - 1; i >= 0; i--) {
      puntos.push(`${(i + 1) * ancho}% ${alturas[i]}%`, `${i * ancho}% ${alturas[i]}%`);
    }
    return `polygon(${puntos.join(",")})`;
  }

  function acercar(foto) {
    if (!animar) return;
    gsap.fromTo(
      $("img", foto),
      { scale: 1.14 },
      { scale: 1, duration: SEGUNDOS_POR_FOTO + 2, ease: "power1.out", overwrite: true },
    );
  }

  function mostrar(siguiente) {
    if (siguiente === actual || cambiando) return;
    const sale = fotos[actual];
    const entra = fotos[siguiente];
    actual = siguiente;
    transcurrido = 0;
    pintarBarras();
    $("img", entra).loading = "eager";
    entra.classList.add("activa");

    if (!animar) {
      sale.classList.remove("activa");
      return;
    }
    cambiando = true;
    entra.style.zIndex = 1;
    sale.style.zIndex = 0;
    acercar(entra);
    const alturas = Array(PANELES).fill(0);
    const orden = [2, 0, 3, 1, 4]; // orden en que baja cada panel
    const linea = gsap.timeline({
      onUpdate: () => (entra.style.clipPath = recorte(alturas)),
      onComplete: () => {
        entra.style.clipPath = "";
        sale.classList.remove("activa");
        cambiando = false;
      },
    });
    entra.style.clipPath = recorte(alturas);
    orden.forEach((panel, i) =>
      linea.to(alturas, { [panel]: 100, duration: 1.1, ease: "expo.inOut" }, i * 0.11),
    );
  }

  /* Reloj del slider: se detiene en pausa o fuera de pantalla */
  function reloj(ahora) {
    const paso = Math.min((ahora - ultimo) / 1000, 0.1);
    ultimo = ahora;
    if (!enPausa && visible && !document.hidden) {
      transcurrido += paso;
      if (transcurrido >= SEGUNDOS_POR_FOTO) mostrar((actual + 1) % fotos.length);
      pintarBarras();
    }
    requestAnimationFrame(reloj);
  }

  barras.forEach((barra, i) => barra.addEventListener("click", () => mostrar(i)));
  const pintarPausa = () => {
    pausa.classList.toggle("en-pausa", enPausa);
    pausa.setAttribute("aria-label", enPausa ? "Reproducir fotografías" : "Pausar fotografías");
  };
  pausa.addEventListener("click", () => {
    enPausa = !enPausa;
    pintarPausa();
  });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe($(".hero"));

  pintarPausa();
  pintarBarras();
  acercar(fotos[0]);
  requestAnimationFrame(reloj);
  /* Prepara las otras fotos cuando la página ya cargó */
  addEventListener("load", () => fotos.forEach((f) => ($("img", f).loading = "eager")));
})();

/* ==================================================
   DESPLEGABLES: comportamiento común
   ================================================== */
function desplegar(item, abierto) {
  item.classList.toggle("abierto", abierto);
  $("h3 button", item).setAttribute("aria-expanded", abierto);
}
/* Las alturas cambian: se recalculan las animaciones de scroll */
$$(".desplegable").forEach((panel) =>
  panel.addEventListener("transitionend", (e) => {
    if (hayGsap && e.propertyName === "grid-template-rows") ScrollTrigger.refresh();
  }),
);

/* ==================================================
   SERVICIOS: foto y descripción según la selección
   ================================================== */
const servicios = $$(".servicio");
const fotosServicio = $$(".servicios-visor img");
const esAcordeon = matchMedia("(max-width: 900px)");

function elegirServicio(indice) {
  servicios.forEach((servicio, i) => desplegar(servicio, i === indice));
  const nueva = fotosServicio[indice];
  if (!nueva || nueva.classList.contains("activa")) return;
  fotosServicio.forEach((foto) => {
    foto.classList.toggle("previa", foto.classList.contains("activa"));
    foto.classList.remove("activa");
  });
  nueva.classList.add("activa");
}

servicios.forEach((servicio, i) =>
  $("h3 button", servicio).addEventListener("click", () => {
    if (esAcordeon.matches && servicio.classList.contains("abierto")) {
      desplegar(servicio, false);
      return;
    }
    elegirServicio(i);
    /* En celular, evita que el título elegido quede fuera de pantalla */
    if (esAcordeon.matches) {
      setTimeout(() => {
        const arriba = servicio.getBoundingClientRect().top;
        if (arriba < 72) scrollBy({ top: arriba - 90, behavior: "smooth" });
      }, 580);
    }
  }),
);
/* Los enlaces del pie abren el servicio correspondiente */
$$("[data-servicio]").forEach((enlace) =>
  enlace.addEventListener("click", () => elegirServicio(Number(enlace.dataset.servicio))),
);

/* ==================================================
   ANTES Y DESPUÉS: comparador arrastrable
   ================================================== */
(function comparador() {
  const caja = $("#comparador");
  const control = $("input", caja);
  let arrastrando = false;

  const mover = (valor) => {
    const corte = Math.max(0, Math.min(100, valor));
    caja.style.setProperty("--corte", `${corte}%`);
    control.value = corte;
  };
  const desdePuntero = (e) => {
    const { left, width } = caja.getBoundingClientRect();
    mover(((e.clientX - left) / width) * 100);
  };

  caja.addEventListener("pointerdown", (e) => {
    arrastrando = true;
    caja.setPointerCapture(e.pointerId);
    if (hayGsap) gsap.killTweensOf(caja);
    desdePuntero(e);
  });
  caja.addEventListener("pointermove", (e) => arrastrando && desdePuntero(e));
  ["pointerup", "pointercancel"].forEach((tipo) => caja.addEventListener(tipo, () => (arrastrando = false)));
  control.addEventListener("input", () => mover(Number(control.value)));

  /* Al aparecer, la línea se mueve sola para mostrar que se puede arrastrar */
  if (animar) {
    const demo = { corte: 88 };
    mover(88);
    gsap.to(demo, {
      corte: 50,
      duration: 1.8,
      ease: "power3.inOut",
      onUpdate: () => !arrastrando && !caja.dataset.usado && mover(demo.corte),
      scrollTrigger: { trigger: caja, start: "top 55%", once: true },
    });
    caja.addEventListener("pointerdown", () => (caja.dataset.usado = "1"), { once: true });
    control.addEventListener("keydown", () => (caja.dataset.usado = "1"), { once: true });
  }
})();

/* ==================================================
   GALERÍA: filtros y lightbox
   ================================================== */
(function galeria() {
  const piezas = $$(".pieza");
  const filtros = $$(".filtros button");

  /* El filtro atenúa lo que no corresponde y conserva la composición */
  filtros.forEach((filtro) =>
    filtro.addEventListener("click", () => {
      const categoria = filtro.dataset.filtro;
      filtros.forEach((f) => f.setAttribute("aria-pressed", f === filtro));
      piezas.forEach((pieza) =>
        pieza.classList.toggle("apagada", categoria !== "todos" && pieza.dataset.categoria !== categoria),
      );
    }),
  );

  const visor = $("#visor");
  const imagen = $("img", visor);
  const cotizar = $("[data-wa]", visor);
  const botones = piezas.map((pieza) => $("button", pieza));
  let indice = 0;

  function ver(nuevo) {
    indice = (nuevo + botones.length) % botones.length;
    const { titulo, categoriaNombre, texto } = botones[indice].dataset;
    const foto = $("img", botones[indice]);
    imagen.src = foto.src.replace(/w=\d+/, "w=1700");
    imagen.alt = foto.alt;
    $("h2", visor).textContent = titulo;
    $("p", visor).textContent = `${categoriaNombre}. ${texto} Imagen de referencia.`;
    cotizar.dataset.wa = `Hola, vi uno de sus proyectos y quisiera realizar algo similar: ${titulo} (${categoriaNombre}).`;
    prepararEnlace(cotizar);
    if (animar) {
      gsap.fromTo(
        imagen,
        { clipPath: "inset(0 0 100% 0)" },
        { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "expo.out", overwrite: true },
      );
    }
  }

  botones.forEach((boton, i) =>
    boton.addEventListener("click", () => {
      ver(i);
      visor.showModal();
      document.documentElement.style.overflow = "hidden";
    }),
  );
  $(".visor-antes").addEventListener("click", () => ver(indice - 1));
  $(".visor-despues").addEventListener("click", () => ver(indice + 1));
  $(".visor-cerrar").addEventListener("click", () => visor.close());
  visor.addEventListener("click", (e) => e.target === visor && visor.close());
  visor.addEventListener("close", () => (document.documentElement.style.overflow = ""));
  visor.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") ver(indice - 1);
    if (e.key === "ArrowRight") ver(indice + 1);
  });
})();

/* ==================================================
   PREGUNTAS FRECUENTES: una abierta a la vez
   ================================================== */
const preguntas = $$(".pregunta");
preguntas.forEach((pregunta) =>
  $("button", pregunta).addEventListener("click", () => {
    const abrir = !pregunta.classList.contains("abierto");
    preguntas.forEach((p) => desplegar(p, p === pregunta && abrir));
  }),
);

/* ==================================================
   BOTÓN FLOTANTE: saludo y visibilidad
   ================================================== */
(function flotante() {
  const boton = $(".flotante");
  setTimeout(() => boton.classList.add("saluda"), 7000);
  setTimeout(() => boton.classList.remove("saluda"), 12000);
  new IntersectionObserver(([e]) => boton.classList.toggle("oculto", e.isIntersecting), {
    threshold: 0.45,
  }).observe($("#contacto"));
})();

/* ==================================================
   ANIMACIONES (GSAP + ScrollTrigger)
   Sin GSAP o con movimiento reducido, todo el
   contenido se muestra directamente.
   ================================================== */
function iniciarAnimaciones() {
  /* Entrada de la portada: título línea por línea, texto y botones */
  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .from(".hero-montantes i", { scaleY: 0, transformOrigin: "top", duration: 1.6, stagger: 0.1 })
    .fromTo(
      ".hero-linea",
      { clipPath: "inset(0 0 110% 0)", yPercent: 60 },
      {
        clipPath: "inset(-10% -5% -20% -5%)",
        yPercent: 0,
        duration: 1.4,
        stagger: 0.16,
        clearProps: "clipPath,transform",
      },
      0.25,
    )
    .from(".hero-pie p", { opacity: 0, y: 24, duration: 1 }, 0.85)
    .from(".hero-botones .boton", { opacity: 0, y: 24, duration: 0.9, stagger: 0.1, clearProps: "all" }, 1)
    .from(".hero-control", { opacity: 0, duration: 0.8 }, 1.3);

  /* La portada se aleja al bajar */
  gsap.to(".hero-fotos", {
    yPercent: 14,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });

  /* Títulos: revelado línea por línea */
  $$("[data-lineas]").forEach((titulo) => {
    SplitText.create(titulo, {
      type: "lines",
      mask: "lines",
      linesClass: "renglon",
      autoSplit: true,
      onSplit: (corte) =>
        gsap.from(corte.lines, {
          yPercent: 125,
          duration: 1.15,
          ease: "expo.out",
          stagger: 0.12,
          scrollTrigger: { trigger: titulo, start: "top 84%", once: true },
        }),
    });
  });

  /* Fotografías: revelado con clip-path */
  const inicio = { abajo: "inset(100% 0 0 0)", derecha: "inset(0 0 0 100%)" };
  $$("[data-revelar]").forEach((caja) =>
    gsap.fromTo(
      caja,
      { clipPath: inicio[caja.dataset.revelar] },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 1.5,
        ease: "expo.inOut",
        scrollTrigger: { trigger: caja, start: "top 78%", once: true },
      },
    ),
  );

  /* Parallax sutil dentro de cada marco */
  $$("[data-parallax]").forEach((foto) =>
    gsap.fromTo(
      foto,
      { yPercent: -6, scale: 1.14 },
      {
        yPercent: 6,
        scale: 1.14,
        ease: "none",
        scrollTrigger: {
          trigger: foto.parentElement,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    ),
  );

  /* Línea de cota que se dibuja con el scroll */
  gsap.from(".cota", {
    clipPath: "inset(0 100% 0 0)",
    ease: "none",
    scrollTrigger: { trigger: ".cota", start: "top 95%", end: "top 55%", scrub: true },
  });

  /* Ventajas: aparición escalonada */
  gsap.from(".ventajas li", {
    opacity: 0,
    x: -28,
    duration: 0.8,
    ease: "power3.out",
    stagger: 0.1,
    scrollTrigger: { trigger: ".ventajas", start: "top 82%", once: true },
  });

  /* Galería: cada foto se abre desde un lado distinto */
  const lados = ["inset(0 0 100% 0)", "inset(0 100% 0 0)", "inset(100% 0 0 0)", "inset(0 0 0 100%)"];
  $$(".pieza button").forEach((pieza, i) =>
    gsap.fromTo(
      pieza,
      { clipPath: lados[i % lados.length] },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 1.3,
        ease: "expo.inOut",
        clearProps: "clipPath",
        scrollTrigger: { trigger: pieza, start: "top 86%", once: true },
      },
    ),
  );

  /* Proceso: la línea se dibuja y activa cada paso */
  const medios = gsap.matchMedia();
  const pasos = $$(".paso");
  medios.add("(min-width: 901px)", () => {
    const linea = gsap.timeline({
      scrollTrigger: { trigger: ".linea-tiempo", start: "top 82%", end: "top 28%", scrub: 0.6 },
    });
    linea.fromTo(".linea-base i", { scaleX: 0 }, { scaleX: 1, duration: 4, ease: "none" }, 0);
    pasos.forEach((paso, i) => linea.from(paso, { opacity: 0.18, y: 36, duration: 0.8 }, i));
  });
  medios.add("(max-width: 900px)", () => {
    gsap.fromTo(
      ".linea-base i",
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: "none",
        scrollTrigger: { trigger: ".linea-tiempo", start: "top 70%", end: "bottom 70%", scrub: 0.4 },
      },
    );
    pasos.forEach((paso) =>
      gsap.from(paso, {
        opacity: 0.18,
        duration: 0.6,
        scrollTrigger: { trigger: paso, start: "top 72%", toggleActions: "play none none reverse" },
      }),
    );
  });

  /* Botones con efecto magnético, solo con mouse */
  medios.add("(hover: hover) and (pointer: fine)", () => {
    $$(".hero .boton, .contacto .boton, .cambio .boton, .cabecera-boton").forEach((boton) => {
      const x = gsap.quickTo(boton, "x", { duration: 0.5, ease: "power3.out" });
      const y = gsap.quickTo(boton, "y", { duration: 0.5, ease: "power3.out" });
      boton.addEventListener("pointermove", (e) => {
        const caja = boton.getBoundingClientRect();
        x((e.clientX - caja.left - caja.width / 2) * 0.16);
        y((e.clientY - caja.top - caja.height / 2) * 0.24);
      });
      boton.addEventListener("pointerleave", () => {
        x(0);
        y(0);
      });
    });
  });
}

if (animar) iniciarAnimaciones();
document.documentElement.classList.add("listo");
