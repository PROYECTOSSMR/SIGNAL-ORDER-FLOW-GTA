// Signal Order Flow · Gold Trading Academy · app (módulo)
if (window.top !== window.self) { try { window.top.location = window.self.location; } catch (e) { document.documentElement.innerHTML = ""; } }
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, collection, getDoc, getDocs, setDoc, updateDoc, onSnapshot, query, orderBy, limit, serverTimestamp, Timestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ====== CONFIGURACIÓN (mismo proyecto Firebase; suscripción propia en of_usuarios) ======
const FB = {
  apiKey: "AIzaSyCXmGNXBVFolxqdeRvTVFg-_6iw-NnDCHc",
  authDomain: "journal-trading-61c9d.firebaseapp.com",
  projectId: "journal-trading-61c9d",
  storageBucket: "journal-trading-61c9d.firebasestorage.app",
  messagingSenderId: "106942864827",
  appId: "1:106942864827:web:abdd6d2ff5193b1a9af89e"
};
const ADMIN_UID = "RzmhYB8ndpbslZ982ufSluTlxNG3";
const WHATSAPP = "573003840905";
const PRECIO = "";                 // ej.: "19 USD al mes". Vacío = «consulta el precio por WhatsApp»
const DIAS_PRUEBA = 7;
const ACT = {
  oro:    { nom: "ORO",    sub: "XAU/USD" },
  nasdaq: { nom: "NASDAQ", sub: "USTEC · NAS100" },
  eurusd: { nom: "EURUSD", sub: "EUR/USD" }
};
const ORDEN = ["oro", "nasdaq", "eurusd"];

const app = initializeApp(FB), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = t => { const e = $("toast"); e.textContent = t; e.classList.remove("hide"); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.add("hide"), 2600); };
const pct = v => (Math.round((+v || 0) * 1000) / 10).toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
const pr = (v, ref) => (+v || 0).toLocaleString("es-CO", { minimumFractionDigits: Math.abs(ref || v) > 100 ? 2 : 5, maximumFractionDigits: Math.abs(ref || v) > 100 ? 2 : 5 });
const hora = ms => new Date(ms).toLocaleString("es-CO", { timeZone: "America/New_York", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + " NY";
let uid = null, esAdmin = false, nombre = "", perfil = null, modo = "in", registrando = false, unsub = [], lect = {}, tab = "vivo";

// ====== cuentas (mismo usuario que el Journal e IA Gold Signals) ======
function emailDe(u) { const s = u.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._-]/g, "-").replace(/\.{2,}/g, ".").replace(/^[.-]+|[.]+$/g, ""); return s.length >= 3 ? s + "@journal.app" : null; }
function msgErr(e) {
  const c = (e && e.code) || ""; return ({
    "auth/email-already-in-use": "Ese usuario ya existe. Si es tuyo (del Journal o IA Gold Signals), usa «Entrar».",
    "auth/invalid-credential": "Usuario o contraseña incorrectos", "auth/wrong-password": "Usuario o contraseña incorrectos",
    "auth/user-not-found": "Usuario o contraseña incorrectos", "auth/invalid-login-credentials": "Usuario o contraseña incorrectos",
    "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.", "auth/network-request-failed": "Sin conexión a internet",
    "permission-denied": "Sin permiso: revisa que las reglas de Signal Order Flow estén publicadas en Firebase"
  }[c]) || ("Error: " + (c || (e && e.message) || "desconocido"));
}
function setModo(m) { modo = m; $("lTIn").className = m === "in" ? "on" : ""; $("lTNew").className = m === "new" ? "on" : ""; $("lNewBox").classList.toggle("hide", m !== "new"); $("lBtn").textContent = m === "in" ? "Entrar" : "Crear mi cuenta"; $("lErr").textContent = ""; }
$("lTIn").onclick = () => setModo("in"); $("lTNew").onclick = () => setModo("new");
["lUser", "lPass", "lPass2"].forEach(id => $(id).onkeydown = e => { if (e.key === "Enter") login(); });
$("lBtn").onclick = login;
function pantalla(p) { ["cargando", "login", "espera", "app"].forEach(x => $(x).classList.toggle("hide", x !== p)); }
function login() {
  const n = $("lUser").value.trim(), p = $("lPass").value, E = $("lErr"); E.textContent = "";
  if (!n) { E.textContent = "Escribe tu usuario"; return; } if (!p) { E.textContent = "Escribe tu contraseña"; return; }
  const em = emailDe(n); if (!em) { E.textContent = "Usuario no válido (mínimo 3 letras o números)"; return; }
  if (modo === "in") { signInWithEmailAndPassword(auth, em, p).catch(e => E.textContent = msgErr(e)); return; }
  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9._ -]{3,20}$/.test(n)) { E.textContent = "Usuario: 3 a 20 caracteres (letras, números, espacio, punto o guion)"; return; }
  if (p.length < 8 || !/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) { E.textContent = "La contraseña debe tener al menos 8 caracteres, con letras y números"; return; }
  if (p !== $("lPass2").value) { E.textContent = "Las contraseñas no coinciden"; return; }
  registrando = true;
  createUserWithEmailAndPassword(auth, em, p).then(c => setDoc(doc(db, "of_usuarios", c.user.uid), perfilPrueba(n))
    .then(() => { registrando = false; iniciar(c.user); })).catch(e => { registrando = false; E.textContent = msgErr(e); });
}
const perfilPrueba = n => ({ nombre: n, estado: "activo", prueba: true, vence: Timestamp.fromDate(new Date(Date.now() + DIAS_PRUEBA * 864e5)), creado: serverTimestamp() });
onAuthStateChanged(auth, u => { if (registrando) return; if (!u) { uid = null; pantalla("login"); return; } iniciar(u); });

async function iniciar(u) {
  uid = u.uid; esAdmin = uid === ADMIN_UID;
  try {
    if (esAdmin) { nombre = "Administrador"; perfil = null; return entrar(); }
    const ref = doc(db, "of_usuarios", uid); let d = await getDoc(ref);
    if (!d.exists()) { nombre = (u.email || "usuario").split("@")[0]; await setDoc(ref, perfilPrueba(nombre)); d = await getDoc(ref); }
    perfil = d.data(); nombre = perfil.nombre || "";
    const vence = perfil.vence && perfil.vence.toDate ? perfil.vence.toDate() : null;
    if (perfil.estado === "activo" && vence && vence > new Date()) return entrar();
    espera(perfil.estado === "bloqueado" ? "bloqueado" : "vencida", vence);
  } catch (e) { pantalla("login"); $("lErr").textContent = msgErr(e); }
}
function espera(est, vence) {
  pantalla("espera");
  $("esT").textContent = est === "bloqueado" ? "Acceso bloqueado" : (perfil && perfil.prueba ? "Tu prueba gratis terminó" : "Suscripción vencida");
  $("esM").textContent = est === "bloqueado" ? "Tu acceso fue desactivado. Comunícate por WhatsApp." :
    `Hola ${nombre}. ${perfil && perfil.prueba ? `Tus ${DIAS_PRUEBA} días gratis terminaron` : `Tu suscripción venció el ${vence ? vence.toLocaleDateString("es-CO") : "—"}`}. Escríbenos por WhatsApp para activarla.`;
  $("esP").textContent = PRECIO ? "Precio: " + PRECIO : "";
  $("esW").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, quiero activar Signal Order Flow. Mi usuario es: ${nombre}`)}`;
}
$("esR").onclick = () => { if (auth.currentUser) iniciar(auth.currentUser); };
$("esS").onclick = () => signOut(auth).then(() => location.reload());
$("tSalir").onclick = () => signOut(auth).then(() => location.reload());

// ====== app ======
function entrar() {
  pantalla("app");
  $("hola").textContent = "Gold Trading Academy · Hola, " + nombre;
  $("tAdm").classList.toggle("hide", !esAdmin);
  const bp = $("bPrueba");
  if (!esAdmin && perfil && perfil.prueba && perfil.vence) {
    const d = Math.max(0, Math.ceil((perfil.vence.toDate() - new Date()) / 864e5));
    bp.innerHTML = `<b class="ci">Prueba gratis</b> · te ${d === 1 ? "queda 1 día" : "quedan " + d + " días"}`; bp.classList.remove("hide");
  } else bp.classList.add("hide");
  unsub.forEach(f => f()); unsub = [];
  unsub.push(onSnapshot(collection(db, "of_senales"), s => { s.forEach(d => lect[d.id] = d.data()); pintar(); },
    e => { $("cards").innerHTML = `<div class="card">${esc(msgErr(e))}</div>`; estadoVivo(false); }));
  unsub.push(onSnapshot(query(collection(db, "of_hist"), orderBy("t", "desc"), limit(40)), s => pintarHist(s.docs.map(d => d.data())), () => {}));
  guia(); cuenta();
  clearInterval(entrar.h); entrar.h = setInterval(pintar, 1000);
}
$("tabs").onclick = e => { const t = e.target.getAttribute("data-t"); if (!t) return; tab = t;
  document.querySelectorAll("#tabs .tab").forEach(b => b.classList.toggle("on", b.getAttribute("data-t") === t));
  ["vivo", "hist", "guia", "cuenta", "admin"].forEach(x => $("v-" + x).classList.toggle("hide", x !== t));
  if (t === "admin") admin(); };

function estadoVivo(ok, txt) { $("vivo").innerHTML = `<i style="background:${ok ? "var(--up)" : "var(--ten)"};box-shadow:0 0 10px ${ok ? "var(--up)" : "transparent"}"></i><span>${esc(txt || (ok ? "En vivo" : "Sin datos"))}</span>`; }
function dur(ms) { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; }

function bip(nom, v, esc_) { const t = Math.max(-1, Math.min(1, (+v || 0) / esc_)), w = Math.abs(t) * 50, c = t >= 0 ? "var(--up)" : "var(--dn)";
  return `<div class="bip"><span class="mut">${nom}</span><div class="pista"><i style="${t >= 0 ? `left:50%;width:${w}%` : `left:${50 - w}%;width:${w}%`};background:${c};box-shadow:0 0 8px ${c}"></i></div><b style="color:${c}">${(v >= 0 ? "+" : "") + (+v || 0).toFixed(2)}</b></div>`; }

function tarjeta(k, x) {
  const A = ACT[k] || { nom: k.toUpperCase(), sub: "" };
  if (!x) return `<div class="card"><div class="cab"><div class="act">${A.nom}<small>${A.sub}</small></div><span class="est mut"><i style="background:var(--ten)"></i>SIN DATOS</span></div>
    <p class="mut" style="margin:18px 0 6px">Esperando la primera lectura. Llega al cerrar la próxima vela.</p></div>`;
  const ahora = Date.now(), seg = (x.seg || 900) * 1000, cierraLectura = x.t + seg, proxima = cierraLectura + seg;
  const vencida = ahora > proxima + 10 * 60000;
  const sube = +x.sube, baja = +x.baja, nada = +x.nada, mayor = Math.max(sube, baja, nada);
  const clase = mayor === sube ? 1 : mayor === baja ? -1 : 0, cc = clase > 0 ? "var(--up)" : clase < 0 ? "var(--dn)" : "var(--nada)";
  const s = +x.senal, idea = +x.idea;
  const grande = s > 0 ? "▲ COMPRA" : s < 0 ? "▼ VENTA" : "SIN SEÑAL", cg = s > 0 ? "var(--up)" : s < 0 ? "var(--dn)" : "var(--mut)";
  let ins, ci;
  if (vencida) { ins = "DATOS VENCIDOS"; ci = "var(--dn)"; }
  else if (s) { ins = "SEÑAL ACTIVA"; ci = cg; }
  else if (!x.ventaja) { ins = idea ? `SIN VENTAJA · observa: ${idea > 0 ? "sube" : "baja"}` : "SIN VENTAJA · NO OPERAR"; ci = "var(--dn)"; }
  else { ins = "ESPERAR · vela no clara"; ci = "var(--oro)"; }
  const lado = s || idea || (x.inclinacion >= 0 ? 1 : -1);
  const umb = Math.max(.05, 2 * (+x.umbral || .05));
  const hist = (x.hist || []).map(q => { const h = Math.min(1, Math.abs(q) / umb) * 50, f = Math.abs(q) >= x.umbral;
    return `<div><i style="${q >= 0 ? `bottom:50%;height:${h}%` : `top:50%;height:${h}%`};background:${q >= 0 ? "var(--up)" : "var(--dn)"};opacity:${f ? 1 : .4}"></i></div>`; }).join("");
  const horiz = x.H * (x.seg || 900);
  return `<div class="card">
  <div class="cab"><div class="act">${A.nom}<small>${esc(x.mercado || A.sub)}</small></div>
    <span class="est" style="color:${vencida ? "var(--dn)" : "var(--up)"}"><i style="background:${vencida ? "var(--dn)" : "var(--up)"}"></i>${vencida ? "VENCIDO" : "EN VIVO"}</span></div>
  <div class="prox">modelo ${esc(x.intervalo)} · lectura de ${hora(x.t)} · ${vencida ? "sin actualizar" : "próxima en " + dur(proxima - ahora)}</div>
  <div class="lin"></div>
  <div class="top">
    <div class="ring" style="background:conic-gradient(${vencida ? "var(--ten)" : cc} ${mayor * 360}deg, rgba(30,41,64,.9) 0)">
      <div><b>${Math.round(mayor * 100)}%</b><span style="color:${cc}">${clase > 0 ? "SUBE" : clase < 0 ? "BAJA" : "NADA"}</span></div></div>
    <div>
      <div class="sig" style="color:${vencida ? "var(--mut)" : cg};text-shadow:0 0 18px ${s && !vencida ? cg : "transparent"}">${grande}</div>
      <div class="sub">${x.H} velas de ${esc(x.intervalo)} · ~${Math.floor(horiz / 3600)} h ${String(Math.floor(horiz % 3600 / 60)).padStart(2, "0")} min</div>
      <div class="kv"><span>Entrada</span><b>${pr(x.cierre)}</b></div>
      <div class="kv"><span>Mov. típico</span><b style="color:var(--oro)">${pr(x.cierre + lado * x.tipico, x.cierre)}</b></div>
      <div class="kv"><span>En contra</span><b class="mut">${pr(x.cierre - lado * x.tipico, x.cierre)}</b></div>
    </div>
  </div>
  <span class="badge" style="color:${ci};border-color:${ci};background:color-mix(in srgb, ${ci} 12%, transparent)">${ins}</span>
  <div class="tres"><div style="width:${sube * 100}%;background:var(--up)"></div><div style="width:${nada * 100}%;background:var(--nada)"></div><div style="width:${baja * 100}%;background:var(--dn)"></div></div>
  <div class="tresL"><span class="up">Sube ${pct(sube)}</span><span style="color:var(--nada)">Nada ${pct(nada)}</span><span class="dn">Baja ${pct(baja)}</span></div>
  <div class="sec">ORDER FLOW <span>compras (+) / ventas (−)</span></div>
  ${bip("Delta vela", x.f_delta, .6)}${bip("CVD 5 velas", x.f_cvd5, .4)}${bip("CVD 20 velas", x.f_cvd20, .25)}${bip("VWAP día (ATR)", x.f_vwap, 2)}
  <div class="sec">ÚLTIMAS ${(x.hist || []).length} VELAS <span>inclinación del modelo</span></div>
  <div class="hist">${hist}</div>
  <div class="pie" style="color:${x.ventaja ? "var(--mut)" : "var(--dn)"}">Prueba final ${Math.round(x.final_gan * 100)}% gan · ${(x.final_r >= 0 ? "+" : "") + Math.round(x.final_r * 100)}% (${x.final_n}) · Vivo ${x.vivo_n ? Math.round(x.vivo_gan * 100) + "% de " + x.vivo_n : "—"}</div>
</div>`;
}
function pintar() {
  if (tab !== "vivo") return;
  const ks = ORDEN.concat(Object.keys(lect).filter(k => !ORDEN.includes(k)));
  $("cards").innerHTML = ks.map(k => tarjeta(k, lect[k])).join("");
  const algun = Object.values(lect).some(x => Date.now() < x.t + 2 * (x.seg || 900) * 1000 + 10 * 60000);
  estadoVivo(algun, algun ? "En vivo" : (Object.keys(lect).length ? "Datos vencidos" : "Sin datos"));
}
function pintarHist(L) {
  $("histT").innerHTML = L.length ? `<table><tr><th>Fecha</th><th>Activo</th><th>Tipo</th><th>Lado</th><th class="n">Entrada</th><th class="n">Mov. típico</th><th class="n">En contra</th><th>Sale en</th></tr>` +
    L.map(o => `<tr><td>${hora(o.t)}</td><td>${esc((ACT[o.activo] || {}).nom || o.activo)} <span class="mut">${esc(o.intervalo)}</span></td>
      <td>${o.tipo === "senal" ? '<b class="ci">Señal</b>' : '<span class="mut">Observación</span>'}</td>
      <td class="${o.lado > 0 ? "up" : "dn"}">${o.lado > 0 ? "▲ Compra" : "▼ Venta"}</td>
      <td class="n">${pr(o.entrada)}</td><td class="n" style="color:var(--oro)">${pr(o.objetivo, o.entrada)}</td><td class="n mut">${pr(o.contra, o.entrada)}</td>
      <td class="mut">${o.H} velas</td></tr>`).join("") + "</table>"
    : `<p class="mut">Todavía no hay avisos. Aparecen aquí cada vez que el indicador da una señal.</p>`;
}
function guia() {
  $("guia").innerHTML = `<h3>Qué es</h3><p>Un modelo de inteligencia artificial (machine learning + redes LSTM) que lee el <b>order flow</b> (quién empuja: compradores o vendedores) de oro, Nasdaq y EURUSD y estima si en las próximas velas el precio <b>sube</b>, <b>baja</b> o <b>no hace nada</b>.</p>
  <h3>Cómo leer cada tarjeta</h3><ul>
  <li><b>Círculo:</b> la opción más probable y su porcentaje.</li>
  <li><b>COMPRA / VENTA:</b> solo aparece si el modelo demostró ventaja en una prueba final con datos que nunca había visto. Si no, dice <b>SIN SEÑAL</b>.</li>
  <li><b>Observación:</b> hacia dónde se inclina el modelo cuando no tiene ventaja comprobada. Es contexto, no una señal.</li>
  <li><b>Entrada, mov. típico y en contra:</b> el precio de la lectura y cuánto suele moverse en ese plazo, a favor y en contra.</li>
  <li><b>Order flow:</b> delta de la última vela, CVD (suma de compras menos ventas) de 5 y 20 velas, y distancia al VWAP del día.</li>
  <li><b>Prueba final y Vivo:</b> cómo le fue al modelo en la prueba y en tiempo real desde que está encendido.</li></ul>
  <h3>Avisos</h3><p>Cada señal llega también por Telegram al canal de Gold Trading Academy. En «Historial» quedan todas.</p>
  <p class="mut">Herramienta educativa. No es asesoría financiera. Opera con gestión de riesgo.</p>`;
}
function cuenta() {
  if (esAdmin) { $("cuenta").innerHTML = `<p>Eres el administrador: acceso completo.</p>`; return; }
  const v = perfil && perfil.vence && perfil.vence.toDate ? perfil.vence.toDate() : null;
  $("cuenta").innerHTML = `<div class="sec">MI SUSCRIPCIÓN</div><p>Usuario: <b>${esc(nombre)}</b></p>
    <p>Estado: <b class="ci">${perfil && perfil.prueba ? "Prueba gratis" : "Activa"}</b> · vence el <b>${v ? v.toLocaleDateString("es-CO") : "—"}</b></p>
    ${PRECIO ? `<p class="mut">Precio: ${esc(PRECIO)}</p>` : ""}
    <a class="btn" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola, quiero renovar Signal Order Flow. Mi usuario es: " + nombre)}">Renovar por WhatsApp</a>`;
}
// ====== administrador: activar, extender o bloquear clientes ======
async function admin() {
  try {
    const q = await getDocs(collection(db, "of_usuarios")); const L = [];
    q.forEach(d => L.push({ id: d.id, ...d.data() }));
    L.sort((a, b) => ((b.creado && b.creado.toMillis ? b.creado.toMillis() : 0) - (a.creado && a.creado.toMillis ? a.creado.toMillis() : 0)));
    const act = L.filter(x => x.estado === "activo" && x.vence && x.vence.toDate() > new Date()).length;
    $("admN").textContent = `${L.length} clientes · ${act} con acceso`;
    $("admT").innerHTML = `<table><tr><th>Usuario</th><th>Estado</th><th>Vence</th><th></th></tr>` + L.map(x => {
      const v = x.vence && x.vence.toDate ? x.vence.toDate() : null, ok = x.estado === "activo" && v && v > new Date();
      return `<tr><td>${esc(x.nombre)}</td><td class="${ok ? "up" : "dn"}">${x.estado === "bloqueado" ? "Bloqueado" : ok ? (x.prueba ? "Prueba" : "Activo") : "Vencido"}</td>
      <td>${v ? v.toLocaleDateString("es-CO") : "—"}</td>
      <td><button class="btn sm" data-u="${x.id}" data-d="30">+30 días</button> <button class="btn sm sec2" data-u="${x.id}" data-d="365">+1 año</button> <button class="btn sm rojo" data-u="${x.id}" data-b="1">Bloquear</button></td></tr>`; }).join("") + "</table>";
    $("admT").onclick = async e => {
      const b = e.target.closest("button"); if (!b) return; const id = b.getAttribute("data-u"), x = L.find(y => y.id === id);
      try {
        if (b.getAttribute("data-b")) { await updateDoc(doc(db, "of_usuarios", id), { estado: "bloqueado" }); toast(`${x.nombre}: bloqueado`); }
        else { const dias = +b.getAttribute("data-d"), base = x.vence && x.vence.toDate && x.vence.toDate() > new Date() && !x.prueba ? x.vence.toDate() : new Date();
          await updateDoc(doc(db, "of_usuarios", id), { estado: "activo", prueba: false, vence: Timestamp.fromDate(new Date(base.getTime() + dias * 864e5)), actualizado: serverTimestamp() });
          toast(`${x.nombre}: +${dias} días`); }
        admin();
      } catch (er) { toast(msgErr(er)); }
    };
  } catch (e) { $("admT").textContent = msgErr(e); }
}
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
