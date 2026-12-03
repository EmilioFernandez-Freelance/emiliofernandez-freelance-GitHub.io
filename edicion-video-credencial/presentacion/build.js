const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const { applyTheme } = require(process.env.APPLY_THEME || "./apply_theme.js");

const THEME = { name: "CUCEA Credencial", headFontFace: "Arial", bodyFontFace: "Arial",
  colors: { dk1: "0A2344", lt1: "FFFFFF", dk2: "5A6478", lt2: "EEF1F6",
    accent1: "F4A522", accent2: "15325E", accent3: "B8C4D8", accent4: "C77F0E",
    accent5: "D5DBE6", accent6: "1F3F70", hlink: "C77F0E", folHlink: "5A6478" } };
const HEX = THEME.colors;
const px = v => v / 192;              // diseño original en 1920x1080 px -> pulgadas
const pt = v => Math.round(v * 0.375 * 2) / 2; // px de 1080p -> puntos

async function icon(name, color, size = 512) {
  const svg = RDS.renderToStaticMarkup(React.createElement(lu[name], { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "Reposición de credencial · CUCEA";
  pres.subject = "Pasos para reponer la credencial de estudiante";
  const C = pres.SchemeColor;

  const header = (color) => ({ text: { text: "CUCEA · Reposición de credencial", options: {
    x: px(150), y: px(52), w: px(900), h: px(56), fontSize: pt(30), color, margin: 0, isTextBox: true } } });
  const kicker = (color) => ({ placeholder: { options: { name: "kicker", type: "body", x: px(150), y: px(146),
    w: px(1300), h: px(50), fontSize: pt(32), bold: true, color, margin: 0, valign: "middle", align: "left" }, text: "" } });
  const title = (color) => ({ placeholder: { options: { name: "title", type: "title", x: px(150), y: px(200),
    w: px(1620), h: px(110), fontSize: pt(76), bold: true, color, margin: 0, valign: "middle", align: "left" }, text: "" } });

  pres.defineSlideMaster({ title: "OSCURO_TITULO", background: { path: "bg_dark.png" },
    objects: [header(C.accent3), kicker(C.accent1), title(C.background1)] });
  pres.defineSlideMaster({ title: "CLARO_TITULO", background: { path: "bg_light.png" },
    objects: [header(C.text2), kicker(C.accent4), title(C.text1)] });
  pres.defineSlideMaster({ title: "OSCURO_ETIQUETA", background: { path: "bg_dark.png" },
    objects: [header(C.accent3), kicker(C.accent1)] });
  pres.defineSlideMaster({ title: "CLARO_ETIQUETA", background: { path: "bg_light.png" },
    objects: [header(C.text2), kicker(C.accent4)] });
  pres.defineSlideMaster({ title: "OSCURO_DESTACADO", background: { path: "bg_dark.png" },
    objects: [header(C.accent3)] });

  // Indicador de pasos (1-2-3) y barra de avance, como en el video
  const TOTAL = 12;
  function chrome(s, n, step, dark) {
    [1, 2, 3].forEach((k, i) => {
      const x = px(1620 + i * 70), y = px(52), d = px(46);
      let fill, line, txt;
      if (k === step || step === 4) { fill = C.accent1; line = C.accent1; txt = C.text1; }
      else if (step && k < step) { fill = dark ? C.accent6 : C.accent5; line = fill; txt = dark ? C.background1 : C.text1; }
      else { fill = null; line = C.accent3; txt = dark ? C.accent3 : C.text2; }
      s.addText(String(k), { shape: pres.shapes.OVAL, x, y, w: d, h: d, fill: fill ? { color: fill } : { type: "none" },
        line: { color: line, width: 1.25 }, fontSize: pt(28), bold: true, color: txt, align: "center", valign: "middle",
        margin: 0, objectName: "Paso " + k });
    });
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: px(1068), w: 10, h: px(12), fill: { color: dark ? C.accent6 : C.accent5 },
      line: { type: "none" }, objectName: "Barra de avance" });
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: px(1068), w: 10 * Math.min(n, TOTAL) / TOTAL, h: px(12),
      fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Avance" });
  }
  const T = (s, text, o) => s.addText(text, Object.assign({ margin: 0, isTextBox: true, valign: "top" }, o));
  const card = (s, x, y, w, h, color, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE,
    { x: px(x), y: px(y), w: px(w), h: px(h), rectRadius: 0.12, fill: { color }, line: { type: "none" }, objectName: name });
  const img = async (s, name, color, x, y, size, objName) => s.addImage({ data: await icon(name, color),
    x: px(x), y: px(y), w: px(size), h: px(size), altText: objName, objectName: objName });

  // Diapositiva de paso (separador)
  async function divider(n, label, text) {
    const s = pres.addSlide({ masterName: "OSCURO_DESTACADO", sectionTitle: "Paso " + n });
    s.addText(String(n), { shape: pres.shapes.OVAL, x: px(260), y: px(390), w: px(300), h: px(300), fill: { color: C.accent1 },
      line: { type: "none" }, fontSize: pt(200), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Número de paso" });
    T(s, label, { x: px(652), y: px(430), w: px(1000), h: px(60), fontSize: pt(42), bold: true, color: C.accent1 });
    T(s, text, { x: px(650), y: px(500), w: px(1180), h: px(280), fontSize: pt(84), bold: true, color: C.background1 });
    return s;
  }

  // 1 · Portada
  pres.addSection({ title: "Inicio" });
  let s = pres.addSlide({ masterName: "OSCURO_DESTACADO", sectionTitle: "Inicio" });
  chrome(s, 1, 0, true);
  await img(s, "LuIdCard", HEX.lt2, 200, 360, 420, "Credencial");
  s.addText("?", { shape: pres.shapes.OVAL, x: px(500), y: px(300), w: px(150), h: px(150), fill: { color: C.accent1 },
    line: { type: "none" }, fontSize: pt(100), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Pregunta" });
  T(s, "¿Perdiste tu credencial?", { x: px(800), y: px(330), w: px(900), h: px(270), fontSize: pt(96), bold: true, color: C.background1 });
  T(s, "¿O se dañó?", { x: px(805), y: px(615), w: px(700), h: px(80), fontSize: pt(52), bold: true, color: C.accent3 });
  s.addText("Repónla en 3 pasos", { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.25, x: px(805), y: px(722), w: px(520), h: px(96),
    fill: { color: C.accent1 }, line: { type: "none" }, fontSize: pt(46), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Llamado" });
  T(s, "PRESENTAN", { x: px(805), y: px(850), w: px(900), h: px(40), fontSize: pt(28), bold: true, color: C.accent1, charSpacing: 1 });
  T(s, [{ text: "Briana Valentina Sánchez Romero", options: { breakLine: true } }, { text: "David Emilio Fernández Carrillo" }],
    { x: px(805), y: px(895), w: px(1000), h: px(110), fontSize: pt(38), bold: true, color: C.background1, lineSpacingMultiple: 1.05 });
  s.addNotes("¿Perdiste tu credencial o ya no sirve? Tranquilo. Reponerla es más fácil de lo que crees y aquí te lo explicamos en tres pasos.");

  // 2 · Antes de empezar
  s = pres.addSlide({ masterName: "CLARO_TITULO", sectionTitle: "Inicio" });
  chrome(s, 2, 0, false);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: px(128), y: px(140), w: px(370), h: px(62), rectRadius: 0.16,
    fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Etiqueta" });
  s.addText([{ text: "ANTES DE EMPEZAR", options: { color: C.text1 } }], { placeholder: "kicker", x: px(150) });
  s.addText("Revisa primero si alguien ya la encontró", { placeholder: "title" });
  for (const [i, ic, txt] of [[0, "LuPackageSearch", "Objetos perdidos del CUCEA"], [1, "LuMessageSquareMore", "Redes y grupos de atención de Control Escolar"]]) {
    const x = 150 + i * 840;
    card(s, x, 400, 780, 280, C.background1, "Tarjeta " + (i + 1));
    s.addShape(pres.shapes.RECTANGLE, { x: px(x), y: px(400), w: px(14), h: px(280), fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Borde " + (i + 1) });
    await img(s, ic, HEX.dk1, x + 60, 470, 140, "Ícono " + (i + 1));
    T(s, txt, { x: px(x + 240), y: px(420), w: px(500), h: px(240), fontSize: pt(44), bold: true, color: C.text1, valign: "middle" });
  }
  T(s, "Las credenciales extraviadas dentro del campus suelen resguardarse ahí.", { x: px(150), y: px(760), w: px(1620), h: px(70), fontSize: pt(40), color: C.text2 });
  s.addNotes("Antes, un consejo: si la perdiste dentro del campus, revisa en objetos perdidos o en las redes y grupos de atención de Control Escolar del CUCEA. Muchas credenciales terminan resguardadas ahí.");

  // 3 · Paso 1
  pres.addSection({ title: "Paso 1" });
  s = await divider(1, "PASO 1 DE 3", "Cancela tu credencial anterior en CUCEA");
  chrome(s, 3, 1, true);
  s.addNotes("Si no apareció, el primer paso es cancelar tu credencial anterior aquí en el CUCEA.");

  // 4 · Pérdida o robo
  s = pres.addSlide({ masterName: "CLARO_TITULO", sectionTitle: "Paso 1" });
  chrome(s, 4, 1, false);
  s.addText("PASO 1 · CANCELA TU CREDENCIAL", { placeholder: "kicker" });
  s.addText("Si fue pérdida o robo", { placeholder: "title" });
  for (const [i, ic, txt] of [[0, "LuFilePen", "Llena en ventanilla la Solicitud de Cancelación de Credencial de Estudiante"],
                              [1, "LuSmartphone", "Lleva impresa por ambos lados tu credencial digital de la App LEO-UdeG"]]) {
    const y = 350 + i * 200;
    card(s, 150, y, 1620, 170, C.background1, "Requisito " + (i + 1));
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: px(186), y: px(y + 45), w: px(80), h: px(80), fill: { color: C.accent1 },
      line: { type: "none" }, fontSize: pt(44), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Número " + (i + 1) });
    await img(s, ic, HEX.dk1, 305, y + 30, 110, "Ícono requisito " + (i + 1));
    T(s, txt, { x: px(462), y: px(y + 15), w: px(1270), h: px(140), fontSize: pt(40), bold: true, color: C.text1, valign: "middle" });
  }
  card(s, 150, 780, 1620, 200, C.text1, "Recomendación");
  await img(s, "LuShieldCheck", HEX.accent1, 195, 815, 130, "Escudo");
  T(s, "RECOMENDADO", { x: px(362), y: px(805), w: px(800), h: px(50), fontSize: pt(32), bold: true, color: C.accent1 });
  T(s, "Levanta una constancia o denuncia por extravío en la Fiscalía del Estado de Jalisco.", { x: px(362), y: px(855), w: px(1360), h: px(110), fontSize: pt(40), color: C.background1 });
  s.addNotes("Si la perdiste o te la robaron, pide en ventanilla el formato de solicitud de cancelación de credencial de estudiante. Llénalo y lleva impresa, por ambos lados, tu credencial digital de la App LEO-UdeG. Y por seguridad, te recomendamos levantar una constancia o denuncia por extravío en la Fiscalía del Estado de Jalisco.");

  // 5 · Dañada
  s = pres.addSlide({ masterName: "OSCURO_TITULO", sectionTitle: "Paso 1" });
  chrome(s, 5, 1, true);
  s.addText("PASO 1 · CANCELA TU CREDENCIAL", { placeholder: "kicker" });
  s.addText("Si tu credencial está dañada", { placeholder: "title" });
  await img(s, "LuFileX2", HEX.lt1, 460, 370, 250, "Credencial dañada");
  await img(s, "LuArrowRight", HEX.accent1, 860, 400, 190, "Flecha");
  await img(s, "LuLandmark", HEX.lt1, 1200, 370, 250, "Control Escolar");
  T(s, "Lleva el plástico a las ventanillas de Control Escolar CUCEA", { x: px(150), y: px(700), w: px(1620), h: px(80), fontSize: pt(48), bold: true, color: C.background1, align: "center" });
  T(s, "para darla de baja en el sistema.", { x: px(150), y: px(790), w: px(1620), h: px(60), fontSize: pt(40), color: C.accent3, align: "center" });
  s.addNotes("¿Está rota o dañada? Más fácil: lleva el plástico directamente a las ventanillas de Control Escolar del CUCEA y ahí la dan de baja en el sistema.");

  // 6 · Paso 2
  pres.addSection({ title: "Paso 2" });
  s = await divider(2, "PASO 2 DE 3", "Solicita el duplicado en línea y paga");
  chrome(s, 6, 2, true);
  s.addNotes("Paso 2. Solicita el duplicado en línea.");

  // 7 · Verifica estatus
  s = pres.addSlide({ masterName: "CLARO_TITULO", sectionTitle: "Paso 2" });
  chrome(s, 7, 2, false);
  s.addText("PASO 2 · SOLICITA EL DUPLICADO", { placeholder: "kicker" });
  s.addText("Antes, verifica tu estatus", { placeholder: "title" });
  for (const [i, txt] of ["Control Escolar ya confirmó tu cancelación", "Tienes materias registradas en el ciclo actual", "No tienes adeudos vencidos"].entries()) {
    const y = 370 + i * 190;
    card(s, 150, y, 1560, 150, C.background1, "Requisito " + (i + 1));
    s.addShape(pres.shapes.OVAL, { x: px(190), y: px(y + 35), w: px(80), h: px(80), fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Marca " + (i + 1) });
    await img(s, "LuCheck", HEX.dk1, 205, y + 50, 50, "Palomita " + (i + 1));
    T(s, txt, { x: px(320), y: px(y + 30), w: px(1340), h: px(90), fontSize: pt(44), bold: true, color: C.text1, valign: "middle" });
  }
  s.addNotes("Antes, verifica tres cosas: que Control Escolar ya confirmó tu cancelación, que tienes materias registradas en el ciclo actual y que no tienes adeudos vencidos.");

  // 8 · SIIAU
  s = pres.addSlide({ masterName: "OSCURO_TITULO", sectionTitle: "Paso 2" });
  chrome(s, 8, 2, true);
  s.addText("PASO 2 · SOLICITA EL DUPLICADO", { placeholder: "kicker" });
  s.addText("Solicítalo en SIIAU", { placeholder: "title" });
  let x = 150;
  for (const [i, [txt, w]] of [["Código + NIP", 330], ["Mi Ventanilla", 330], ["Duplicado de Credencial", 560]].entries()) {
    s.addText(txt, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.24, x: px(x), y: px(370), w: px(w), h: px(96),
      fill: { color: C.background1 }, line: { type: "none" }, fontSize: pt(40), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Pantalla " + (i + 1) });
    x += w;
    if (i < 2) { await img(s, "LuArrowRight", HEX.accent1, x + 15, 383, 70, "Flecha " + (i + 1)); x += 100; }
  }
  T(s, "+ holograma vigente, si lo necesitas", { x: px(150), y: px(495), w: px(1200), h: px(60), fontSize: pt(40), color: C.accent3 });
  card(s, 150, 620, 1620, 310, C.accent2, "Pago");
  await img(s, "LuReceiptText", HEX.lt1, 220, 690, 170, "Orden de pago");
  T(s, "Descarga tu orden de pago o paga en línea", { x: px(450), y: px(670), w: px(1250), h: px(70), fontSize: pt(42), color: C.background1 });
  T(s, "Aprox. $116 – $121 MXN", { x: px(450), y: px(745), w: px(1250), h: px(130), fontSize: pt(96), bold: true, color: C.accent1 });
  s.addNotes("Ahora sí, entra a SIIAU con tu código y tu NIP. Ve a Mi Ventanilla y selecciona Duplicado de credencial; si también necesitas el holograma vigente, agrégalo. Después, descarga tu orden de pago o paga en línea. El arancel ronda entre 116 y 121 pesos.");

  // 9 · Paso 3
  pres.addSection({ title: "Paso 3" });
  s = await divider(3, "PASO 3 DE 3", "Recoge tu credencial en el campus");
  chrome(s, 9, 3, true);
  s.addNotes("Paso 3. Recoge tu credencial.");

  // 10 · Tiempo
  s = pres.addSlide({ masterName: "CLARO_ETIQUETA", sectionTitle: "Paso 3" });
  chrome(s, 10, 3, false);
  s.addText("PASO 3 · RECOGE TU CREDENCIAL", { placeholder: "kicker" });
  await img(s, "LuCalendarDays", HEX.dk1, 400, 380, 360, "Calendario");
  T(s, "10 a 15", { x: px(850), y: px(330), w: px(950), h: px(260), fontSize: pt(210), bold: true, color: C.text1, valign: "middle" });
  T(s, "días hábiles", { x: px(855), y: px(590), w: px(950), h: px(120), fontSize: pt(88), bold: true, color: C.accent4 });
  T(s, "de impresión, contados desde que tu pago se refleja en el sistema.", { x: px(855), y: px(730), w: px(900), h: px(130), fontSize: pt(42), color: C.text2 });
  s.addNotes("La impresión tarda alrededor de 10 a 15 días hábiles, contados desde que tu pago se refleja en el sistema.");

  // 11 · Dónde recoger
  s = pres.addSlide({ masterName: "OSCURO_ETIQUETA", sectionTitle: "Paso 3" });
  chrome(s, 11, 3, true);
  s.addText("PASO 3 · RECOGE TU CREDENCIAL", { placeholder: "kicker" });
  await img(s, "LuMapPin", HEX.accent1, 140, 210, 170, "Ubicación");
  T(s, "Control Escolar CUCEA", { x: px(370), y: px(215), w: px(1300), h: px(110), fontSize: pt(80), bold: true, color: C.background1, valign: "middle" });
  T(s, "Periférico Norte N° 799, Zapopan", { x: px(375), y: px(320), w: px(1300), h: px(70), fontSize: pt(46), color: C.accent3 });
  T(s, "LLEVA CONTIGO", { x: px(150), y: px(460), w: px(800), h: px(50), fontSize: pt(32), bold: true, color: C.accent1 });
  for (const [i, ic, txt] of [[0, "LuContactRound", "Identificación oficial"], [1, "LuReceiptText", "Comprobante de pago"]]) {
    const cx = 150 + i * 840;
    card(s, cx, 520, 780, 180, C.background1, "Documento " + (i + 1));
    await img(s, ic, HEX.dk1, cx + 50, 555, 110, "Ícono documento " + (i + 1));
    T(s, txt, { x: px(cx + 200), y: px(545), w: px(560), h: px(130), fontSize: pt(46), bold: true, color: C.text1, valign: "middle" });
  }
  T(s, "¿Cómo va tu trámite? Consulta tu estatus en la Ventanilla Escolar CUCEA.", { x: px(150), y: px(770), w: px(1620), h: px(70), fontSize: pt(42), color: C.accent3 });
  s.addNotes("Acude a las ventanillas de Control Escolar del CUCEA, en Periférico Norte 799, en Zapopan. Lleva tu identificación oficial y tu comprobante de pago. Y si quieres saber cómo va tu trámite, consulta tu estatus en la Ventanilla Escolar del CUCEA.");

  // 12 · Cierre
  pres.addSection({ title: "Cierre" });
  s = pres.addSlide({ masterName: "OSCURO_DESTACADO", sectionTitle: "Cierre" });
  chrome(s, 12, 4, true);
  s.addShape(pres.shapes.LINE, { x: px(460), y: px(340), w: px(1000), h: 0, line: { color: C.accent1, width: 3 }, objectName: "Línea de pasos" });
  for (const [i, lab] of ["Cancela", "Solicita y paga", "Recoge"].entries()) {
    const cx = 460 + i * 500;
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: px(cx - 60), y: px(280), w: px(120), h: px(120), fill: { color: C.accent1 },
      line: { type: "none" }, fontSize: pt(72), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Paso final " + (i + 1) });
    T(s, lab, { x: px(cx - 200), y: px(420), w: px(400), h: px(60), fontSize: pt(42), bold: true, color: C.background1, align: "center" });
  }
  T(s, "¡Tu credencial, de vuelta!", { x: px(150), y: px(560), w: px(1620), h: px(150), fontSize: pt(110), bold: true, color: C.background1, align: "center", valign: "middle" });
  T(s, "CUCEA · Universidad de Guadalajara", { x: px(150), y: px(735), w: px(1620), h: px(60), fontSize: pt(42), bold: true, color: C.accent1, align: "center" });
  s.addNotes("Así de fácil: cancela, solicita y paga, y recoge. Guarda bien tu nueva credencial y nos vemos en el campus.");

  // 13 · Referencias
  s = pres.addSlide({ masterName: "OSCURO_TITULO", sectionTitle: "Cierre" });
  s.addText("FUENTES CONSULTADAS", { placeholder: "kicker" });
  s.addText("Referencias", { placeholder: "title" });
  const refs = [
    ["Universidad de Guadalajara, Centro Universitario de Ciencias Económico Administrativas. (2026). Coordinación de Control Escolar CUCEA.", "https://www.cucea.udg.mx"],
    ["Universidad de Guadalajara. (2026). Coordinación General de Control Escolar: trámites y servicios escolares.", "https://www.escolar.udg.mx"],
    ["Universidad de Guadalajara. (2026). SIIAU Escolar — Sistema Integral de Información y Administración Universitaria.", "https://siiauescolar.siiau.udg.mx"],
    ["Fiscalía del Estado de Jalisco. (2026). Constancia de extravío de documentos.", "https://fiscalia.jalisco.gob.mx"],
  ];
  refs.forEach(([a, url], i) => {
    const y = 360 + i * 165;
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: px(150), y: px(y + 4), w: px(60), h: px(60), fill: { color: C.accent1 },
      line: { type: "none" }, fontSize: pt(32), bold: true, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Ref " + (i + 1) });
    T(s, [{ text: a, options: { bold: true, color: C.background1, breakLine: true } },
          { text: url, options: { color: C.accent3, hyperlink: { url } } }],
      { x: px(250), y: px(y), w: px(1520), h: px(145), fontSize: 14 });
  });

  await pres.writeFile({ fileName: "reposicion_credencial_CUCEA.pptx" });
  await applyTheme("reposicion_credencial_CUCEA.pptx", THEME);
  console.log("ok");
})().catch(e => { console.error(e); process.exit(1); });
