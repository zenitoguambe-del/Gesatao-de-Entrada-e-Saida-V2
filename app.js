const SCHOOL = {
  name: "Colegio Shalom",
  address: "Bairro da Polana Canico, Rua Jose Macamo n.º 175, Cidade de Maputo, Mocambique"
};

const modules = [
  ["dashboard", "Dashboard", "M3 13h8V3H3v10Zm10 8h8V3h-8v18ZM3 21h8v-6H3v6Z"],
  ["entrada", "Registo de Entrada", "M12 3v12m0 0 4-4m-4 4-4-4M4 21h16"],
  ["saida", "Registo de Saida", "M12 21V9m0 0 4 4m-4-4-4 4M4 3h16"],
  ["turmas", "Criacao de Turmas", "M4 7h16M4 12h16M4 17h10"],
  ["cadastro", "Cadastro dos Alunos", "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10 8v-6m-3 3h6"],
  ["lista", "Lista dos Alunos", "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"],
  ["diario", "Relatorio Diario", "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z"],
  ["semanal", "Relatorio Semanal", "M4 19.5V4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5ZM8 6h8M8 10h8M8 14h5"],
  ["mensal", "Relatorio Mensal", "M4 4h16v16H4zM8 2v4M16 2v4M4 10h16"]
];

const seed = {
  classes: [
    { id: uid(), classe: "8ª", nome: "A", periodo: "Manha" },
    { id: uid(), classe: "9ª", nome: "A", periodo: "Tarde" },
    { id: uid(), classe: "10ª", nome: "A1", periodo: "Manha" }
  ],
  students: [],
  records: []
};
seed.students = [
  student(1, "Amina Jose", "Feminino", seed.classes[0].id),
  student(2, "Carlos Macamo", "Masculino", seed.classes[0].id),
  student(3, "Helena Matusse", "Feminino", seed.classes[1].id),
  student(4, "Nelson Cumbe", "Masculino", seed.classes[2].id)
];
const today = isoDate(new Date());
seed.records = [
  rec(seed.students[0].id, today, "entrada", "07:04"),
  rec(seed.students[0].id, today, "saida", "12:12"),
  rec(seed.students[1].id, today, "entrada", "07:09"),
  rec(seed.students[2].id, today, "entrada", "13:03")
];

let db = loadDb();
let current = "dashboard";
let editingClass = null;

const view = document.querySelector("#view");
const nav = document.querySelector("#nav");
const pageTitle = document.querySelector("#pageTitle");

init();

function init() {
  document.querySelector("#todayPill").textContent = new Intl.DateTimeFormat("pt-MZ", { dateStyle: "full" }).format(new Date());
  nav.innerHTML = modules.map(([id, label, path]) => `<button class="nav-btn" data-view="${id}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg>${label}</button>`).join("");
  nav.addEventListener("click", e => {
    const btn = e.target.closest("[data-view]");
    if (btn) render(btn.dataset.view);
  });
  document.querySelector("#menuToggle").onclick = () => document.querySelector(".sidebar").classList.toggle("open");
  document.querySelector("#backupSqlBtn").onclick = () => downloadSql();
  document.querySelector("#backupZipBtn").onclick = () => downloadBackupZip();
  document.querySelector("#restoreFile").onchange = restoreBackup;
  document.querySelector("#globalSearch").addEventListener("input", globalSearch);
  document.querySelector("#closeDrawer").onclick = closeDrawer;
  document.querySelector("#drawerBackdrop").onclick = closeDrawer;
  render("dashboard");
}

function render(id) {
  current = id;
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === id));
  const label = modules.find(m => m[0] === id)[1];
  pageTitle.textContent = label;
  const map = { dashboard, entrada, saida, turmas, cadastro, lista, diario, semanal, mensal };
  view.innerHTML = map[id]();
  bindView(id);
  document.querySelector(".sidebar").classList.remove("open");
}

function dashboard() {
  const s = stats();
  const classRates = db.classes.map(c => {
    const students = db.students.filter(a => a.classId === c.id);
    const present = students.filter(a => hasRecord(a.id, today, "entrada")).length;
    return { name: className(c), rate: students.length ? Math.round(present / students.length * 100) : 0 };
  });
  const ranked = db.students.map(a => ({ ...a, count: db.records.filter(r => r.studentId === a.id && r.type === "entrada").length }))
    .sort((a,b) => b.count - a.count);
  return `
    <div class="grid stats">
      ${statCard("Alunos", s.students, "Total de alunos cadastrados")}
      ${statCard("Turmas", s.classes, "Total de turmas")}
      ${statCard("Entradas", s.entriesToday, "Registadas hoje")}
      ${statCard("Saidas", s.exitsToday, "Registadas hoje")}
      ${statCard("Presentes", s.present, "Com entrada hoje")}
      ${statCard("Sem registo", s.noRecord, "Sem entrada hoje")}
    </div>
    <div class="grid two" style="margin-top:16px">
      <div class="card">
        <h2>Assiduidade por turma</h2>
        <div class="chart-row">
          ${classRates.map(c => `<div><strong>${c.name}</strong><div class="bar"><span style="width:${c.rate}%"></span></div><span class="muted">${c.rate}% presente hoje</span></div>`).join("") || empty("Sem turmas cadastradas")}
        </div>
      </div>
      <div class="card">
        <h2>Informacoes da escola</h2>
        <p><strong>${SCHOOL.name}</strong></p>
        <p class="muted">${SCHOOL.address}</p>
        <div class="grid three">
          ${statCard("Manha", periodCount("Manha", "entrada"), "Entradas")}
          ${statCard("Tarde", periodCount("Tarde", "entrada"), "Entradas")}
          ${statCard("Saidas", db.records.filter(r => r.date === today && r.type === "saida").length, "Hoje")}
        </div>
      </div>
    </div>
    <div class="grid two" style="margin-top:16px">
      <div class="card"><h2>Alunos mais assiduos</h2>${simpleList(ranked.slice(0,5), "count", "entradas")}</div>
      <div class="card"><h2>Alunos com mais faltas hoje</h2>${simpleList(db.students.filter(a => !hasRecord(a.id, today, "entrada")).slice(0,5), null, "SR")}</div>
    </div>`;
}

function entrada() { return registerScreen("entrada", "Registar entrada", "Codigo ou nome do aluno"); }
function saida() { return registerScreen("saida", "Registar saida", "Codigo ou nome do aluno"); }

function registerScreen(type, title, placeholder) {
  return `<div class="card">
    <h2>${title}</h2>
    <div class="form-row">
      <div class="field"><label>Aluno</label><input id="studentLookup" list="studentList" placeholder="${placeholder}"></div>
      <div class="field"><label>Data</label><input id="recordDate" type="date" value="${today}"></div>
      <div class="field"><label>Hora</label><input id="recordTime" type="time" value="${new Date().toTimeString().slice(0,5)}"></div>
      <button class="btn" id="saveRecord">${title}</button>
    </div>
    <datalist id="studentList">${db.students.map(a => `<option value="${a.code} - ${a.name}"></option>`).join("")}</datalist>
  </div>
  <div class="card" style="margin-top:16px"><h2>Registos de hoje</h2>${recordsTable(db.records.filter(r => r.date === today && r.type === type))}</div>`;
}

function turmas() {
  return `<div class="card">
    <h2>${editingClass ? "Editar turma" : "Criar turma"}</h2>
    <form id="classForm" class="form-row">
      <div class="field"><label>Classe</label><input id="classe" required placeholder="Ex: 8ª" value="${editingClass?.classe || ""}"></div>
      <div class="field"><label>Nome da turma</label><input id="nomeTurma" required placeholder="Ex: A1" value="${editingClass?.nome || ""}"></div>
      <div class="field"><label>Periodo</label><select id="periodo"><option ${editingClass?.periodo === "Manha" ? "selected" : ""}>Manha</option><option ${editingClass?.periodo === "Tarde" ? "selected" : ""}>Tarde</option></select></div>
      <button class="btn">${editingClass ? "Guardar" : "Criar turma"}</button>
      ${editingClass ? `<button class="btn ghost" type="button" id="cancelEdit">Cancelar</button>` : ""}
    </form>
  </div>
  <div class="card" style="margin-top:16px"><h2>Turmas cadastradas</h2>${classesTable()}</div>`;
}

function cadastro() {
  return `<div class="card">
    <h2>Cadastro dos alunos</h2>
    <div class="toolbar">
      <button class="btn" id="templateBtn">Baixar formulario</button>
      <label class="btn file-btn">Importar formulario<input id="importStudents" type="file" accept=".csv,.txt"></label>
      <button class="btn ghost" id="exportClassPdf">Exportar PDF</button>
      <button class="btn ghost" id="exportClassExcel">Exportar Excel</button>
      <button class="btn ghost" id="printClass">Imprimir lista</button>
    </div>
    <div class="form-row">
      <div class="field"><label>Turma</label>${classSelect("cadClass")}</div>
      <div class="field"><label>Numero</label><input id="studentNo" type="number" min="1"></div>
      <div class="field"><label>Nome completo</label><input id="studentName"></div>
      <div class="field"><label>Genero</label><select id="studentGender"><option>Feminino</option><option>Masculino</option></select></div>
      <button class="btn" id="addStudent">Adicionar aluno</button>
    </div>
  </div>
  <div class="card" style="margin-top:16px"><h2>Alunos da turma</h2><div id="cadTable">${studentsTable(selectedClassId("cadClass"))}</div></div>`;
}

function lista() {
  return `<div class="card">
    <h2>Lista dos alunos</h2>
    <div class="toolbar">
      <div class="field">${classSelect("listClass")}</div>
      <button class="btn ghost" data-export="pdf">Baixar PDF</button>
      <button class="btn ghost" data-export="excel">Baixar Excel</button>
      <button class="btn ghost" data-export="word">Baixar Word</button>
      <button class="btn" id="printList">Imprimir lista</button>
    </div>
    <div id="listTable">${studentsTable(selectedClassId("listClass"))}</div>
  </div>`;
}

function diario() {
  return reportShell("daily", `<div class="field"><label>Data</label><input id="dailyDate" type="date" value="${today}"></div><div class="field"><label>Turma</label>${classSelect("dailyClass", true)}</div><div class="field"><label>Periodo</label><select id="dailyPeriod"><option>Todos</option><option>Manha</option><option>Tarde</option></select></div>`, dailyTable());
}

function semanal() {
  return reportShell("weekly", `<div class="field"><label>Semana</label><input id="weekDate" type="date" value="${today}"></div><div class="field"><label>Turma</label>${classSelect("weekClass", true)}</div>`, weeklyTable());
}

function mensal() {
  const ym = today.slice(0,7);
  return reportShell("monthly", `<div class="field"><label>Mes</label><input id="monthDate" type="month" value="${ym}"></div><div class="field"><label>Turma</label>${classSelect("monthClass", true)}</div>`, monthlyTable());
}

function reportShell(kind, filters, table) {
  return `<div class="card">
    <div class="toolbar">${filters}
      <button class="btn ghost" data-report="${kind}" data-format="pdf">Exportar PDF</button>
      <button class="btn ghost" data-report="${kind}" data-format="excel">Exportar Excel</button>
      <button class="btn ghost" data-report="${kind}" data-format="word">Exportar Word</button>
    </div>
    <div id="${kind}Table">${table}</div>
  </div>`;
}

function bindView(id) {
  if (id === "entrada" || id === "saida") document.querySelector("#saveRecord").onclick = () => saveRecord(id);
  if (id === "turmas") bindClasses();
  if (id === "cadastro") bindCadastro();
  if (id === "lista") bindLista();
  if (id === "diario") bindReport("daily");
  if (id === "semanal") bindReport("weekly");
  if (id === "mensal") bindReport("monthly");
}

function bindClasses() {
  document.querySelector("#classForm").onsubmit = e => {
    e.preventDefault();
    const data = { classe: val("classe"), nome: val("nomeTurma"), periodo: val("periodo") };
    if (editingClass) Object.assign(db.classes.find(c => c.id === editingClass.id), data);
    else db.classes.push({ id: uid(), ...data });
    editingClass = null; save(); render("turmas");
  };
  document.querySelector("#cancelEdit")?.addEventListener("click", () => { editingClass = null; render("turmas"); });
  view.querySelectorAll("[data-edit-class]").forEach(b => b.onclick = () => { editingClass = db.classes.find(c => c.id === b.dataset.editClass); render("turmas"); });
  view.querySelectorAll("[data-delete-class]").forEach(b => b.onclick = () => {
    if (confirm("Eliminar esta turma? Os alunos associados ficam sem turma.")) {
      db.students.filter(s => s.classId === b.dataset.deleteClass).forEach(s => s.classId = "");
      db.classes = db.classes.filter(c => c.id !== b.dataset.deleteClass); save(); render("turmas");
    }
  });
}

function bindCadastro() {
  const refresh = () => document.querySelector("#cadTable").innerHTML = studentsTable(val("cadClass"));
  document.querySelector("#cadClass").onchange = refresh;
  document.querySelector("#templateBtn").onclick = () => download("formulario_alunos.csv", "Numero,Nome Completo,Genero\n1,Nome do Aluno,Feminino", "text/csv");
  document.querySelector("#importStudents").onchange = importStudents;
  document.querySelector("#addStudent").onclick = () => {
    const classId = val("cadClass");
    const no = val("studentNo"), name = val("studentName"), gender = val("studentGender");
    if (!classId || !no || !name) return alert("Preencha turma, numero e nome.");
    db.students.push(student(no, name, gender, classId));
    save(); refresh();
  };
  document.querySelector("#exportClassPdf").onclick = () => exportStudents(val("cadClass"), "pdf");
  document.querySelector("#exportClassExcel").onclick = () => exportStudents(val("cadClass"), "excel");
  document.querySelector("#printClass").onclick = () => printStudents(val("cadClass"));
  wireStudentRows();
}

function bindLista() {
  const refresh = () => { document.querySelector("#listTable").innerHTML = studentsTable(val("listClass")); wireStudentRows(); };
  document.querySelector("#listClass").onchange = refresh;
  view.querySelectorAll("[data-export]").forEach(b => b.onclick = () => exportStudents(val("listClass"), b.dataset.export));
  document.querySelector("#printList").onclick = () => printStudents(val("listClass"));
  wireStudentRows();
}

function bindReport(kind) {
  const refresh = () => {
    if (kind === "daily") document.querySelector("#dailyTable").innerHTML = dailyTable();
    if (kind === "weekly") document.querySelector("#weeklyTable").innerHTML = weeklyTable();
    if (kind === "monthly") document.querySelector("#monthlyTable").innerHTML = monthlyTable();
    wireStudentRows();
  };
  view.querySelectorAll("input,select").forEach(el => el.addEventListener("change", refresh));
  view.querySelectorAll("[data-report]").forEach(b => b.onclick = () => exportReport(kind, b.dataset.format));
  wireStudentRows();
}

function saveRecord(type) {
  const raw = val("studentLookup");
  const studentObj = db.students.find(s => raw.includes(s.code) || raw.toLowerCase().includes(s.name.toLowerCase()));
  if (!studentObj) return alert("Aluno nao encontrado.");
  const date = val("recordDate"), time = val("recordTime");
  const existing = db.records.find(r => r.studentId === studentObj.id && r.date === date && r.type === type);
  if (existing) existing.time = time; else db.records.push(rec(studentObj.id, date, type, time));
  save(); render(type);
}

function importStudents(e) {
  const classId = val("cadClass");
  if (!classId) return alert("Selecione uma turma.");
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const rows = String(reader.result).split(/\r?\n/).slice(1).filter(Boolean);
    rows.forEach(line => {
      const parts = line.includes(";") ? line.split(";") : line.split(",");
      const [no, name, gender] = parts.map(p => p.trim());
      if (no && name) db.students.push(student(no, name, gender || "Nao informado", classId));
    });
    save(); render("cadastro");
  };
  reader.readAsText(file);
}

function dailyRows() {
  const date = document.querySelector("#dailyDate")?.value || today;
  const classId = document.querySelector("#dailyClass")?.value || "all";
  const period = document.querySelector("#dailyPeriod")?.value || "Todos";
  return filteredStudents(classId, period).map(s => {
    const entry = findRec(s.id, date, "entrada");
    const exit = findRec(s.id, date, "saida");
    const situation = entry && exit ? "Presente" : entry ? "Entrada Registada" : exit ? "Saida Registada" : "Sem Registo";
    return [s.number, s.name, s.code, entry?.time || "SR", exit?.time || "SR", situation, s.id];
  });
}
function dailyTable() {
  return table(["Nº", "Nome do Aluno", "Codigo", "Entrada", "Saida", "Situacao"], dailyRows(), true);
}

function weeklyTable() {
  const start = monday(new Date(document.querySelector("#weekDate")?.value || today));
  const dates = [0,1,2,3,4].map(i => addDays(start, i));
  const rows = filteredStudents(document.querySelector("#weekClass")?.value || "all").map(s => [s.number, s.name, ...dates.map(d => dayMark(s.id, isoDate(d))), s.id]);
  return table(["Nº", "Nome", "Segunda", "Terca", "Quarta", "Quinta", "Sexta"], rows, true);
}

function monthlyTable() {
  const ym = document.querySelector("#monthDate")?.value || today.slice(0,7);
  const days = businessDays(ym);
  const rows = filteredStudents(document.querySelector("#monthClass")?.value || "all").map(s => [s.number, s.name, ...days.map(d => dayMark(s.id, d)), s.id]);
  return table(["Nº", "Nome", ...days.map(d => d.slice(8))], rows, true);
}

function dayMark(studentId, date) {
  const e = findRec(studentId, date, "entrada");
  const s = findRec(studentId, date, "saida");
  if (e && s) return `${e.time} / ${s.time}`;
  if (e) return `Entrada ${e.time}`;
  if (s) return `Saida ${s.time}`;
  return "SR";
}

function table(headers, rows, clickableNames = false) {
  if (!rows.length) return empty("Sem dados para apresentar.");
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => {
    const sid = r[r.length - 1];
    const cells = clickableNames ? r.slice(0, -1) : r;
    return `<tr>${cells.map((c, i) => `<td>${i === 1 && clickableNames ? `<button class="linkish" data-student="${sid}">${c}</button>` : badge(c)}</td>`).join("")}</tr>`;
  }).join("")}</tbody></table></div>`;
}

function classesTable() {
  const rows = db.classes.map(c => [className(c), c.classe, c.nome, c.periodo, `<button class="btn small" data-edit-class="${c.id}">Editar</button> <button class="btn small danger" data-delete-class="${c.id}">Eliminar</button>`]);
  if (!rows.length) return empty("Crie a primeira turma para comecar.");
  return `<div class="table-wrap"><table><thead><tr><th>Turma</th><th>Classe</th><th>Nome</th><th>Periodo</th><th>Acoes</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function studentsTable(classId) {
  const rows = db.students.filter(s => !classId || s.classId === classId).sort((a,b) => Number(a.number) - Number(b.number)).map(s => [s.number, s.name, s.gender, s.code, s.id]);
  return table(["Nº", "Nome Completo", "Genero", "Codigo"], rows, true);
}

function recordsTable(records) {
  const rows = records.map(r => {
    const s = db.students.find(a => a.id === r.studentId);
    return [s?.number || "-", s?.name || "Aluno removido", s?.code || "-", r.type === "entrada" ? "Entrada" : "Saida", r.date, r.time];
  });
  return table(["Nº", "Nome", "Codigo", "Tipo", "Data", "Hora"], rows, false);
}

function exportStudents(classId, format) {
  const cls = db.classes.find(c => c.id === classId);
  const rows = db.students.filter(s => s.classId === classId).map(s => [s.number, s.name, s.gender, s.code]);
  const title = `Lista da turma ${cls ? className(cls) : ""}`;
  exportRows(format, title, ["Nº", "Nome Completo", "Genero", "Codigo"], rows, className(cls));
}
function exportReport(kind, format) {
  const title = kind === "daily" ? "Relatorio Diario" : kind === "weekly" ? "Relatorio Semanal" : "Relatorio Mensal";
  let headers, rows, classId;
  if (kind === "daily") { headers = ["Nº","Nome","Codigo","Entrada","Saida","Situacao"]; rows = dailyRows().map(r => r.slice(0,-1)); classId = val("dailyClass"); }
  if (kind === "weekly") { headers = ["Nº","Nome","Segunda","Terca","Quarta","Quinta","Sexta"]; rows = rowsFromTable("#weeklyTable"); classId = val("weekClass"); }
  if (kind === "monthly") { const days = businessDays(val("monthDate") || today.slice(0,7)); headers = ["Nº","Nome",...days.map(d => d.slice(8))]; rows = rowsFromTable("#monthlyTable"); classId = val("monthClass"); }
  exportRows(format, title, headers, rows, classId === "all" ? "Todas" : className(db.classes.find(c => c.id === classId)));
}

function exportRows(format, title, headers, rows, turma = "") {
  const report = reportHtml(title, headers, rows, turma);
  const slug = title.toLowerCase().replace(/\s+/g, "_");
  if (format === "pdf") return printHtml(report);
  if (format === "excel") return download(`${slug}.xlsx`, excelHtml(title, headers, rows), "application/vnd.ms-excel");
  if (format === "word") return download(`${slug}.docx`, report, "application/msword");
}

function reportHtml(title, headers, rows, turma) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>
    body{font-family:Arial,sans-serif;color:#111;margin:28px} header{border-bottom:3px solid #2D2D2D;margin-bottom:18px;padding-bottom:12px}
    h1{margin:0;color:#2D2D2D} .meta{color:#555;font-size:13px;line-height:1.5} table{width:100%;border-collapse:collapse;font-size:12px}
    th{background:#2D2D2D;color:white} th,td{border:1px solid #999;padding:8px;text-align:left} footer{margin-top:18px;text-align:center;color:#555;font-size:12px}
  </style></head><body><header><h1>${SCHOOL.name}</h1><div class="meta">${SCHOOL.address}<br>${title}<br>Turma: ${turma || "Nao selecionada"}<br>Data de emissao: ${new Date().toLocaleString("pt-MZ")}</div></header>
  <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table><footer>Pagina 1 de 1</footer></body></html>`;
}
function excelHtml(title, headers, rows) { return reportHtml(title, headers, rows, ""); }
function printHtml(html) {
  const w = window.open("", "_blank");
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
}
function printStudents(classId) { exportStudents(classId, "pdf"); }

function downloadSql() {
  const sql = `-- Backup Colegio Shalom\n-- ${new Date().toISOString()}\nCREATE TABLE backup (data TEXT);\nINSERT INTO backup VALUES ('${JSON.stringify(db).replaceAll("'", "''")}');`;
  download("backup_colegio_shalom.sql", sql, "application/sql");
}
function downloadBackupZip() {
  download("backup_colegio_shalom.zip", JSON.stringify(db, null, 2), "application/zip");
}
function restoreBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const txt = String(reader.result);
      const match = txt.match(/INSERT INTO backup VALUES \('([\s\S]*)'\);?/);
      const json = match ? match[1].replaceAll("''", "'") : txt;
      db = JSON.parse(json);
      save(); alert("Backup restaurado com sucesso."); render("dashboard");
    } catch {
      alert("Nao foi possivel restaurar o ficheiro.");
    }
  };
  reader.readAsText(file);
}

function globalSearch(e) {
  const q = e.target.value.trim().toLowerCase();
  const box = document.querySelector("#searchResults");
  if (!q) { box.style.display = "none"; return; }
  const results = db.students.filter(s => {
    const cls = className(db.classes.find(c => c.id === s.classId)).toLowerCase();
    return [s.name, s.code, String(s.number), cls].some(x => x.toLowerCase().includes(q));
  }).slice(0, 8);
  box.innerHTML = results.map(s => `<button data-student="${s.id}"><strong>${s.name}</strong><br><span>${s.code} · ${className(db.classes.find(c => c.id === s.classId))}</span></button>`).join("") || `<button>Nenhum resultado</button>`;
  box.style.display = "block";
  box.querySelectorAll("[data-student]").forEach(b => b.onclick = () => openStudent(b.dataset.student));
}

function openStudent(id) {
  const s = db.students.find(a => a.id === id);
  if (!s) return;
  const records = db.records.filter(r => r.studentId === id).sort((a,b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  const entries = records.filter(r => r.type === "entrada").length;
  const exits = records.filter(r => r.type === "saida").length;
  document.querySelector("#drawerContent").innerHTML = `<h2>${s.name}</h2><p class="muted">${s.code} · Nº ${s.number} · ${className(db.classes.find(c => c.id === s.classId))}</p>
    <div class="grid three">${statCard("Entradas", entries, "Historico")}${statCard("Saidas", exits, "Historico")}${statCard("Hoje", hasRecord(id, today, "entrada") ? "Presente" : "SR", "Frequencia diaria")}</div>
    <h3 style="margin-top:18px">Historico completo</h3>${recordsTable(records)}`;
  document.querySelector("#studentDrawer").classList.add("open");
  document.querySelector("#drawerBackdrop").classList.add("open");
  document.querySelector("#searchResults").style.display = "none";
}
function closeDrawer() {
  document.querySelector("#studentDrawer").classList.remove("open");
  document.querySelector("#drawerBackdrop").classList.remove("open");
}
function wireStudentRows() { view.querySelectorAll("[data-student]").forEach(b => b.onclick = () => openStudent(b.dataset.student)); }

function loadDb() {
  const saved = localStorage.getItem("shalom-db");
  if (saved) return JSON.parse(saved);
  localStorage.setItem("shalom-db", JSON.stringify(seed));
  return structuredClone(seed);
}
function save() { localStorage.setItem("shalom-db", JSON.stringify(db)); }
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function student(number, name, gender, classId) { return { id: uid(), number: String(number), name, gender, classId, code: makeCode(number, name) }; }
function rec(studentId, date, type, time) { return { id: uid(), studentId, date, type, time }; }
function makeCode(no, name) { return `SH-${String(no).padStart(3,"0")}-${name.replace(/[^a-z]/gi,"").slice(0,3).toUpperCase()}${Math.floor(100 + Math.random()*900)}`; }
function val(id) { return document.querySelector(`#${id}`)?.value.trim(); }
function isoDate(d) { return d.toISOString().slice(0,10); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function monday(d) { const x = new Date(d); const day = x.getDay() || 7; x.setDate(x.getDate() - day + 1); return x; }
function businessDays(ym) { const [y,m] = ym.split("-").map(Number); const out = []; for (let d = new Date(y, m-1, 1); d.getMonth() === m-1; d.setDate(d.getDate()+1)) if (![0,6].includes(d.getDay())) out.push(isoDate(d)); return out; }
function className(c) { return c ? `${c.classe} ${c.nome}` : "Sem turma"; }
function classSelect(id, all = false) { return `<select id="${id}">${all ? `<option value="all">Todas as turmas</option>` : ""}${db.classes.map(c => `<option value="${c.id}">${className(c)} · ${c.periodo}</option>`).join("")}</select>`; }
function selectedClassId(id) { return db.classes[0]?.id || ""; }
function filteredStudents(classId, period = "Todos") {
  return db.students.filter(s => {
    const c = db.classes.find(x => x.id === s.classId);
    return (classId === "all" || !classId || s.classId === classId) && (period === "Todos" || c?.periodo === period);
  }).sort((a,b) => Number(a.number) - Number(b.number));
}
function findRec(studentId, date, type) { return db.records.find(r => r.studentId === studentId && r.date === date && r.type === type); }
function hasRecord(studentId, date, type) { return Boolean(findRec(studentId, date, type)); }
function stats() {
  const entriesToday = db.records.filter(r => r.date === today && r.type === "entrada").length;
  const exitsToday = db.records.filter(r => r.date === today && r.type === "saida").length;
  const present = db.students.filter(s => hasRecord(s.id, today, "entrada")).length;
  return { students: db.students.length, classes: db.classes.length, entriesToday, exitsToday, present, noRecord: Math.max(db.students.length - present, 0) };
}
function periodCount(period, type) {
  return db.records.filter(r => r.date === today && r.type === type).filter(r => {
    const s = db.students.find(a => a.id === r.studentId);
    const c = db.classes.find(x => x.id === s?.classId);
    return c?.periodo === period;
  }).length;
}
function statCard(value, num, label) { return `<div class="card stat"><div class="label">${value}</div><div class="value">${num}</div><div class="label">${label}</div></div>`; }
function empty(msg) { return `<div class="empty">${msg}</div>`; }
function simpleList(items, key, suffix) { return items.length ? `<div class="chart-row">${items.map(i => `<div><strong>${i.name}</strong><br><span class="muted">${key ? i[key] : suffix} ${key ? suffix : ""}</span></div>`).join("")}</div>` : empty("Sem dados."); }
function badge(v) {
  if (v === "Presente") return `<span class="tag ok">${v}</span>`;
  if (v === "Sem Registo" || v === "SR") return `<span class="tag bad">${v}</span>`;
  if (String(v).includes("Registada")) return `<span class="tag warn">${v}</span>`;
  return v;
}
function rowsFromTable(selector) {
  return [...document.querySelectorAll(`${selector} tbody tr`)].map(tr => [...tr.children].map(td => td.innerText.trim()));
}
function download(filename, content, mime) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
