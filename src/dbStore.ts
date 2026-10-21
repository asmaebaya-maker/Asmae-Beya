import { 
  Student, 
  Class, 
  Attendance, 
  Setting, 
  Notification, 
  Justification, 
  SchoolEvent, 
  Role
} from "./types";
import { 
  INITIAL_CLASSES, 
  INITIAL_STUDENTS, 
  INITIAL_SETTINGS, 
  INITIAL_SCHOOL_EVENTS, 
  INITIAL_NOTIFICATIONS, 
  generateSeedAttendance 
} from "./initialData";

// Local storage names for fallback cache
const LS_KEYS = {
  STUDENTS: "gsgf_students",
  CLASSES: "gsgf_classes",
  ATTENDANCE: "gsgf_attendance",
  SETTINGS: "gsgf_settings",
  NOTIFICATIONS: "gsgf_notifications",
  JUSTIFICATIONS: "gsgf_justifications",
  EVENTS: "gsgf_events"
};

// Seed LocalStorage if empty
const seedLocalStorageIfEmpty = () => {
  if (!localStorage.getItem(LS_KEYS.SETTINGS)) {
    localStorage.setItem(LS_KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
  }
  if (!localStorage.getItem(LS_KEYS.CLASSES)) {
    localStorage.setItem(LS_KEYS.CLASSES, JSON.stringify(INITIAL_CLASSES));
  }
  if (!localStorage.getItem(LS_KEYS.STUDENTS)) {
    localStorage.setItem(LS_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
  }
  if (!localStorage.getItem(LS_KEYS.ATTENDANCE)) {
    localStorage.setItem(LS_KEYS.ATTENDANCE, JSON.stringify(generateSeedAttendance()));
  }
  if (!localStorage.getItem(LS_KEYS.NOTIFICATIONS)) {
    localStorage.setItem(LS_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
  }
  if (!localStorage.getItem(LS_KEYS.EVENTS)) {
    localStorage.setItem(LS_KEYS.EVENTS, JSON.stringify(INITIAL_SCHOOL_EVENTS));
  }
  if (!localStorage.getItem(LS_KEYS.JUSTIFICATIONS)) {
    localStorage.setItem(LS_KEYS.JUSTIFICATIONS, JSON.stringify([]));
  }

  // Migration for existing cached attendance records without session (default to session 1)
  try {
    const rawAtt = localStorage.getItem(LS_KEYS.ATTENDANCE);
    if (rawAtt) {
      const parsed: Attendance[] = JSON.parse(rawAtt);
      let needsMigration = false;
      const migrated = parsed.map(a => {
        if (!a.session) {
          needsMigration = true;
          return { ...a, session: 1 };
        }
        return a;
      });
      if (needsMigration) {
        localStorage.setItem(LS_KEYS.ATTENDANCE, JSON.stringify(migrated));
      }
    }
  } catch (e) {
    console.error("Migration attendance localStorage:", e);
  }
};

if (typeof window !== "undefined") {
  seedLocalStorageIfEmpty();
}

// Local store helpers
export const getLocalData = <T>(key: string, backup: T): T => {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : backup;
  } catch {
    return backup;
  }
};

export const setLocalData = <T>(key: string, data: T): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// ---------------------------------------------------------------------------
// AUTHENTICATION & SECURITY TOKEN HELPERS
// ---------------------------------------------------------------------------

export const getAuthToken = (): string => {
  return localStorage.getItem("gsgf_auth_token") || "";
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem("gsgf_auth_token", token);
};

export const clearAuthSession = (): void => {
  localStorage.removeItem("gsgf_auth_token");
  localStorage.removeItem("gsgf_user_data");
  localStorage.removeItem("gsgf_current_user_email");
  localStorage.removeItem("gsgf_current_user_name");
  localStorage.removeItem("gsgf_current_user_role");
  localStorage.removeItem("gsgf_current_user_level");
  localStorage.removeItem("gsgf_active_tab");
};

export const getAuthHeaders = (): Record<string, string> => {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

// ---------------------------------------------------------------------------
// REAL-TIME BROADCAST & WEBSOCKET SYNCING (LAN-COMPLIANT)
// ---------------------------------------------------------------------------

const listeners: { [key: string]: Set<(data: any) => void> } = {
  students: new Set(),
  classes: new Set(),
  attendance: new Set(),
  settings: new Set(),
  notifications: new Set(),
  justifications: new Set(),
  events: new Set()
};

async function fetchAndNotify(type: string) {
  let url = "";
  let backup: any = null;
  let lsKey = "";

  switch (type) {
    case "students":
      url = "/api/students";
      backup = INITIAL_STUDENTS;
      lsKey = LS_KEYS.STUDENTS;
      break;
    case "classes":
      url = "/api/classes";
      backup = INITIAL_CLASSES;
      lsKey = LS_KEYS.CLASSES;
      break;
    case "attendance":
      url = "/api/attendance";
      backup = [];
      lsKey = LS_KEYS.ATTENDANCE;
      break;
    case "settings":
      url = "/api/settings";
      backup = INITIAL_SETTINGS;
      lsKey = LS_KEYS.SETTINGS;
      break;
    case "notifications":
      url = "/api/notifications";
      backup = INITIAL_NOTIFICATIONS;
      lsKey = LS_KEYS.NOTIFICATIONS;
      break;
    case "events":
      url = "/api/events";
      backup = INITIAL_SCHOOL_EVENTS;
      lsKey = LS_KEYS.EVENTS;
      break;
    case "justifications":
      url = "/api/justifications";
      backup = [];
      lsKey = LS_KEYS.JUSTIFICATIONS;
      break;
  }

  if (!url) return;

  try {
    const res = await fetch(url, {
      headers: getAuthHeaders()
    });
    if (res.status === 401) {
      console.warn("Session expirée (401)");
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setLocalData(lsKey, data);
    listeners[type].forEach(callback => callback(data));
  } catch (err) {
    console.warn(`Erreur de chargement pour ${type}. Utilisation du cache local.`);
    const cached = getLocalData(lsKey, backup);
    listeners[type].forEach(callback => callback(cached));
  }
}

let ws: WebSocket | null = null;
let reconnectTimer: any = null;
let pollInterval: any = null;

export function connectWebSocket() {
  if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
    return;
  }

  let host = window.location.host;
  let protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

  const serverUrl = localStorage.getItem("gsgf_server_url");
  if (serverUrl) {
    try {
      const urlObj = new URL(serverUrl);
      host = urlObj.host;
      protocol = urlObj.protocol === "https:" ? "wss:" : "ws:";
    } catch (e) {
      console.error("Invalid gsgf_server_url in localStorage", e);
    }
  } else if (window.location.protocol === "file:") {
    host = "127.0.0.1:3000";
    protocol = "ws:";
  }

  const wsUrl = `${protocol}//${host}/ws`;

  console.log(`Tentative de liaison WebSocket sur ${wsUrl}`);
  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log("Liaison WebSocket active. Synchronisation LAN établie.");
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
    
    // Initial sync
    Object.keys(listeners).forEach(type => fetchAndNotify(type));
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === "update" && msg.dataType) {
        console.log(`Notification de mise à jour reçue : ${msg.dataType}`);
        fetchAndNotify(msg.dataType);
      }
    } catch (err) {
      console.error("Erreur d'analyse du message WebSocket :", err);
    }
  };

  ws.onclose = () => {
    console.warn("Liaison WebSocket fermée. Tentative de reconnexion...");
    ws = null;
    reconnectTimer = setTimeout(connectWebSocket, 4000);

    // Smart polling fallback when connection is disrupted
    if (!pollInterval) {
      pollInterval = setInterval(() => {
        console.log("Lancement du rafraîchissement intelligent de secours...");
        Object.keys(listeners).forEach(type => fetchAndNotify(type));
      }, 15000);
    }
  };

  ws.onerror = () => {
    if (ws) ws.close();
  };
}

// Start WebSocket dynamically on load
if (typeof window !== "undefined") {
  connectWebSocket();
}

// ---------------------------------------------------------------------------
// REAL-TIME API LISTENER WRAPPERS (SEAMLESS SWAP WITH FIRESTORE LISTENERS)
// ---------------------------------------------------------------------------

export const listenToStudents = (onUpdate: (data: Student[]) => void) => {
  listeners.students.add(onUpdate);
  fetchAndNotify("students");
  return () => {
    listeners.students.delete(onUpdate);
  };
};

export const listenToClasses = (onUpdate: (data: Class[]) => void) => {
  listeners.classes.add(onUpdate);
  fetchAndNotify("classes");
  return () => {
    listeners.classes.delete(onUpdate);
  };
};

export const listenToAttendance = (onUpdate: (data: Attendance[]) => void) => {
  listeners.attendance.add(onUpdate);
  fetchAndNotify("attendance");
  return () => {
    listeners.attendance.delete(onUpdate);
  };
};

export const listenToSettings = (onUpdate: (data: Setting) => void) => {
  listeners.settings.add(onUpdate);
  fetchAndNotify("settings");
  return () => {
    listeners.settings.delete(onUpdate);
  };
};

export const listenToNotifications = (onUpdate: (data: Notification[]) => void) => {
  listeners.notifications.add(onUpdate);
  fetchAndNotify("notifications");
  return () => {
    listeners.notifications.delete(onUpdate);
  };
};

export const listenToJustifications = (onUpdate: (data: Justification[]) => void) => {
  listeners.justifications.add(onUpdate);
  fetchAndNotify("justifications");
  return () => {
    listeners.justifications.delete(onUpdate);
  };
};

export const listenToEvents = (onUpdate: (data: SchoolEvent[]) => void) => {
  listeners.events.add(onUpdate);
  fetchAndNotify("events");
  return () => {
    listeners.events.delete(onUpdate);
  };
};

// ---------------------------------------------------------------------------
// REST API DATA MUTATIONS (REPLACES SECURE WRITES)
// ---------------------------------------------------------------------------

export const dbSaveClass = async (cl: Class) => {
  try {
    const res = await fetch("/api/classes", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(cl)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec de la sauvegarde distante de la classe. Rétrogradation locale.", err);
    const classes = getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES);
    const exists = classes.findIndex(c => c.classId === cl.classId);
    if (exists >= 0) classes[exists] = cl;
    else classes.push(cl);
    setLocalData(LS_KEYS.CLASSES, classes);
    listeners.classes.forEach(cb => cb(classes));
  }
};

export const dbDeleteClass = async (classId: string) => {
  try {
    const res = await fetch(`/api/classes/${classId}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec de la suppression de la classe.", err);
    const classes = getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES);
    const updated = classes.filter(c => c.classId !== classId);
    setLocalData(LS_KEYS.CLASSES, updated);
    listeners.classes.forEach(cb => cb(updated));
  }
};

export const dbSaveStudent = async (student: Student) => {
  try {
    const res = await fetch("/api/students", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(student)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec du dépôt d'élève sur l'API.", err);
    const students = getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS);
    const exists = students.findIndex(s => s.studentId === student.studentId);
    if (exists >= 0) students[exists] = student;
    else students.push(student);
    setLocalData(LS_KEYS.STUDENTS, students);
    listeners.students.forEach(cb => cb(students));
  }
};

export const dbDeleteStudent = async (studentId: string) => {
  try {
    const res = await fetch(`/api/students/${studentId}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec de la suppression d'élève.", err);
    const students = getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS);
    const updated = students.filter(s => s.studentId !== studentId);
    setLocalData(LS_KEYS.STUDENTS, updated);
    listeners.students.forEach(cb => cb(updated));
  }
};

export const dbSaveAttendance = async (attendance: Attendance) => {
  const sessionNum = attendance.session ? Number(attendance.session) : 1;
  const record: Attendance = { ...attendance, session: sessionNum };

  try {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(record)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec du logging d'assiduité sur le réseau.", err);
  }

  // Update local cache ensuring no duplicate for (studentId + date + session)
  const list = getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []);
  const exists = list.findIndex(a => 
    a.attendanceId === record.attendanceId || 
    (a.studentId === record.studentId && a.date === record.date && (a.session || 1) === sessionNum)
  );
  if (exists >= 0) {
    list[exists] = { ...list[exists], ...record };
  } else {
    list.push(record);
  }
  setLocalData(LS_KEYS.ATTENDANCE, list);
  listeners.attendance.forEach(cb => cb(list));
};

export const dbSaveAttendanceBatch = async (items: Attendance[]) => {
  const normalizedItems = items.map(att => ({
    ...att,
    session: att.session ? Number(att.session) : 1
  }));

  try {
    // Send in a single batch POST request to avoid network congestion and optimize queries!
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(normalizedItems)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec du logging de la prise d'assiduité par lot.", err);
  }

  // Update local cache ensuring no duplicates for (studentId + date + session)
  const list = getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []);
  normalizedItems.forEach(att => {
    const sessionNum = att.session || 1;
    const exists = list.findIndex(a => 
      a.attendanceId === att.attendanceId || 
      (a.studentId === att.studentId && a.date === att.date && (a.session || 1) === sessionNum)
    );
    if (exists >= 0) {
      list[exists] = { ...list[exists], ...att };
    } else {
      list.push(att);
    }
  });
  setLocalData(LS_KEYS.ATTENDANCE, list);
  listeners.attendance.forEach(cb => cb(list));
};

export const dbSaveSettings = async (settings: Setting) => {
  try {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(settings)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec d'enregistrement des réglages.", err);
    setLocalData(LS_KEYS.SETTINGS, settings);
    listeners.settings.forEach(cb => cb(settings));
  }
};

export const dbAddNotification = async (notif: Notification) => {
  try {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(notif)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec de transmission de la notification d'alerte.", err);
    const list = getLocalData<Notification[]>(LS_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    list.unshift(notif);
    setLocalData(LS_KEYS.NOTIFICATIONS, list);
    listeners.notifications.forEach(cb => cb(list));
  }
};

export const dbSaveJustification = async (just: Justification) => {
  try {
    const res = await fetch("/api/justifications", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(just)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec d'enregistrement du justificatif.", err);
  }

  const list = getLocalData<Justification[]>(LS_KEYS.JUSTIFICATIONS, []);
  list.unshift(just);
  setLocalData(LS_KEYS.JUSTIFICATIONS, list);
  listeners.justifications.forEach(cb => cb(list));
  
  // Justifier UNIQUEMENT l'absence précise localement
  const attendance = getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []);
  let updated = false;
  const targetSession = just.session ? Number(just.session) : undefined;
  const justDateStr = just.uploadDate ? just.uploadDate.split('T')[0] : new Date().toISOString().split('T')[0];

  attendance.forEach(att => {
    const matchesExact = (just.attendanceId && att.attendanceId === just.attendanceId) ||
      (just.date && targetSession && att.studentId === just.studentId && att.date === just.date && (att.session || 1) === targetSession) ||
      (just.date && !targetSession && att.studentId === just.studentId && att.date === just.date && !updated);

    if (matchesExact && (att.status === "Absent" || att.status === "Absence non justifiée")) {
      att.status = "Absence justifiée";
      att.justification = `Justifié (Certificat reçu le ${justDateStr})`;
      att.isJustified = true;
      updated = true;
    }
  });

  if (updated) {
    setLocalData(LS_KEYS.ATTENDANCE, attendance);
    listeners.attendance.forEach(cb => cb(attendance));
  }
};

export const dbSaveCalendarEvent = async (event: SchoolEvent) => {
  try {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event)
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec de sauvegarde d'événement agenda.", err);
    const events = getLocalData<SchoolEvent[]>(LS_KEYS.EVENTS, INITIAL_SCHOOL_EVENTS);
    const exists = events.findIndex(e => e.eventId === event.eventId);
    if (exists >= 0) events[exists] = event;
    else events.push(event);
    setLocalData(LS_KEYS.EVENTS, events);
    listeners.events.forEach(cb => cb(events));
  }
};

export const dbDeleteCalendarEvent = async (eventId: string) => {
  try {
    const res = await fetch(`/api/events/${eventId}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (err) {
    console.error("Échec de suppression d'événement de l'agenda.", err);
    const events = getLocalData<SchoolEvent[]>(LS_KEYS.EVENTS, INITIAL_SCHOOL_EVENTS);
    const updated = events.filter(e => e.eventId !== eventId);
    setLocalData(LS_KEYS.EVENTS, updated);
    listeners.events.forEach(cb => cb(updated));
  }
};

// ---------------------------------------------------------------------------
// SIMULATED EXPORTS FOR EXCEL & PDF WITH FRENCH HEADER LABELS
// ---------------------------------------------------------------------------

export const exportToCSV = (filename: string, headers: string[], rows: any[][]) => {
  const content = [
    headers.join(","),
    ...rows.map(r => r.map(val => {
      let cell = val === undefined || val === null ? "" : String(val);
      if (cell.includes(",") || cell.includes('"') || cell.includes("\n")) {
        cell = `"${cell.replace(/"/g, '""')}"`;
      }
      return cell;
    }).join(","))
  ].join("\n");

  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const printDocument = (title: string, htmlContent: string) => {
  const fullHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <title>${title}</title>
    <base href="${window.location.origin}/">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
      body { 
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; 
        padding: 30px; 
        color: #1e293b; 
        background-color: #ffffff;
      }
      .school-header { 
        border-bottom: 3px double #0f766e; 
        padding-bottom: 16px; 
        margin-bottom: 25px; 
      }
      .school-title { 
        color: #0f766e; 
        font-weight: 800; 
        font-size: 20px;
        letter-spacing: -0.5px;
      }
      .report-meta { 
        font-size: 12px; 
        color: #475569; 
        background: #f8fafc;
        padding: 10px 15px;
        border-radius: 8px;
        border: 1px solid #e2e8f0;
        margin-bottom: 25px; 
      }
      table { 
        width: 100%;
        margin-top: 20px; 
        font-size: 13px; 
        border-collapse: collapse;
      }
      th { 
        background-color: #f1f5f9 !important; 
        color: #0f766e !important; 
        font-weight: 700;
        border-bottom: 2px solid #cbd5e1 !important;
        padding: 10px !important;
      }
      td {
        padding: 9px !important;
        border-bottom: 1px solid #e2e8f0 !important;
      }
      @media print {
        body { 
          padding: 0; 
          margin: 10mm;
          background-color: #ffffff;
        }
        .no-print { 
          display: none !important; 
        }
        tr { 
          page-break-inside: avoid; 
        }
        thead { 
          display: table-header-group; 
        }
        .school-header {
          border-bottom: 3px double #0f766e !important;
        }
      }
    </style>
  </head>
  <body>
    <div class="d-flex align-items-center gap-3 school-header">
      <img 
        src="/logo.jpg" 
        alt="Logo Gestion d'absence" 
        style="width: 72px; height: 72px; object-fit: contain; border-radius: 12px; border: 1px solid #cbd5e1; padding: 2px; background: white;"
      />
      <div class="flex-grow-1">
        <h3 class="school-title m-0">Groupe Scolaire Générations Futures (GSGF)</h3>
        <p class="m-0 text-muted fw-semibold" style="font-size: 12px;">Établissement Privé d'Enseignement Maternelle, Primaire, Collégial et Lycée Qualifiant</p>
        <p class="m-0 text-secondary" style="font-size: 11px; font-weight: 500;">Système d'Assiduité et de Gestion d'absence</p>
      </div>
      <div class="text-end" style="min-width: 175px;">
        <p class="m-0 fw-bold text-dark" style="font-size: 12px;">Direction Pédagogique</p>
        <p class="m-0 font-monospace fw-bold" style="font-size: 12px; color: #0f766e;">2026/2027</p>
      </div>
    </div>
    
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h4 class="fw-extrabold m-0 text-dark" style="letter-spacing: -0.3px; font-weight: 700;">${title}</h4>
      <button class="btn btn-teal btn-sm no-print px-3 fw-bold" style="background-color: #0f766e; color: white;" onclick="window.print()">Imprimer / Enregistrer en PDF</button>
    </div>

    <div class="report-meta d-flex justify-content-between">
      <span><strong>Date d'édition:</strong> ${new Date().toLocaleString("fr-FR")}</span>
      <span><strong>Émetteur:</strong> Secrétariat Général & Direction GSGF</span>
      <span><strong>Contact:</strong> contact@generationsfutures.ma</span>
    </div>

    <div>
      ${htmlContent}
    </div>

    <div class="mt-5 pt-4 text-center border-top text-muted" style="font-size: 10px;">
      Document d'assiduité officiel certifié et généré par le Groupe Scolaire Générations Futures (GSGF) — Année Scolaire 2026 / 2027.
    </div>
  </body>
</html>`;

  try {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(fullHtml);
      printWindow.document.close();
      return;
    }
  } catch (err) {
    console.warn("window.open blocked, using iframe fallback", err);
  }

  // Fallback to hidden iframe print if popups are blocked by sandbox
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(fullHtml);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 2000);
    }, 500);
  }
};

// ---------------------------------------------------------------------------
// GESTION DES UTILISATEURS (DIRECTEUR SEULEMENT)
// ---------------------------------------------------------------------------

export const dbFetchUsers = async (): Promise<any[]> => {
  const res = await fetch("/api/users", {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return await res.json();
};

export const dbCreateUser = async (userData: any): Promise<any> => {
  const res = await fetch("/api/users", {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(userData)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return await res.json();
};

export const dbUpdateUser = async (userId: string, userData: any): Promise<any> => {
  const res = await fetch(`/api/users/${userId}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(userData)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return await res.json();
};

export const dbDeleteUser = async (userId: string): Promise<any> => {
  const res = await fetch(`/api/users/${userId}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return await res.json();
};

