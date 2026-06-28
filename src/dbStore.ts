import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  getDocs,
  getDoc,
  query,
  orderBy
} from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "./firebase";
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

const isFirebaseActive = (): boolean => {
  // Checks if the user has changed the default placeholder apiKey in the template config
  const apiKey = (window as any).__firebaseConfig?.apiKey || "";
  if (apiKey && !apiKey.includes("FakeKey")) {
    return true;
  }
  // If not explicitly disabled, we still attempt Firebase first, but we handle errors silently
  return true;
};

// Local storage names
const LS_KEYS = {
  STUDENTS: "gsgf_students",
  CLASSES: "gsgf_classes",
  ATTENDANCE: "gsgf_attendance",
  SETTINGS: "gsgf_settings",
  NOTIFICATIONS: "gsgf_notifications",
  JUSTIFICATIONS: "gsgf_justifications",
  EVENTS: "gsgf_events",
  CURRENT_USER_ROLE: "gsgf_current_user_role",
  CURRENT_USER_NAME: "gsgf_current_user_name",
  CURRENT_USER_EMAIL: "gsgf_current_user_email"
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
};

seedLocalStorageIfEmpty();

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
// REAL-TIME FIRESTORE SUBSCRIPTIONS & WRITES (WITH RE-ACTIVE SYNC TIGHT FEEDS)
// ---------------------------------------------------------------------------

let firebaseWorking = false;

// Attempt to initialize values to Firestore once if we find a live Firebase connection and its empty
export const checkAndSeedFirestore = async () => {
  if (!isFirebaseActive()) return;
  try {
    const settingsSnap = await getDoc(doc(db, "settings", "schoolwide"));
    if (!settingsSnap.exists()) {
      console.log("Seeding Firestore with initial school datasets...");
      await setDoc(doc(db, "settings", "schoolwide"), INITIAL_SETTINGS);
      
      for (const cl of INITIAL_CLASSES) {
        await setDoc(doc(db, "classes", cl.classId), cl);
      }
      for (const st of INITIAL_STUDENTS) {
        await setDoc(doc(db, "students", st.studentId), st);
      }
      
      const atts = generateSeedAttendance();
      for (const att of atts) {
        await setDoc(doc(db, "attendance", att.attendanceId), att);
      }
      for (const list of INITIAL_NOTIFICATIONS) {
        await setDoc(doc(db, "notifications", list.notificationId), list);
      }
      firebaseWorking = true;
    }
  } catch (e) {
    console.warn("Firestore seeding bypassed or rules prevent unauthenticated seed writes (expected for secure sandboxes).");
  }
};

// Class CRUD
export const dbSaveClass = async (cl: Class) => {
  // Sync Local first
  const classes = getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES);
  const exists = classes.findIndex(c => c.classId === cl.classId);
  if (exists >= 0) {
    classes[exists] = cl;
  } else {
    classes.push(cl);
  }
  setLocalData(LS_KEYS.CLASSES, classes);

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await setDoc(doc(db, "classes", cl.classId), cl);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `classes/${cl.classId}`);
    }
  }
};

export const dbDeleteClass = async (classId: string) => {
  // Sync Local
  const classes = getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES);
  setLocalData(LS_KEYS.CLASSES, classes.filter(c => c.classId !== classId));

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await deleteDoc(doc(db, "classes", classId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `classes/${classId}`);
    }
  }
};

// Students CRUD
export const dbSaveStudent = async (student: Student) => {
  // Sync Local
  const students = getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS);
  const exists = students.findIndex(s => s.studentId === student.studentId);
  if (exists >= 0) {
    students[exists] = student;
  } else {
    students.push(student);
  }
  setLocalData(LS_KEYS.STUDENTS, students);

  // Update Class studentCount count
  const classes = getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES);
  classes.forEach(cl => {
    cl.studentCount = students.filter(s => s.className === cl.className).length;
    dbSaveClass(cl);
  });

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await setDoc(doc(db, "students", student.studentId), student);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `students/${student.studentId}`);
    }
  }
};

export const dbDeleteStudent = async (studentId: string) => {
  // Sync Local
  const students = getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS);
  const matched = students.find(s => s.studentId === studentId);
  setLocalData(LS_KEYS.STUDENTS, students.filter(s => s.studentId !== studentId));

  if (matched) {
    const classes = getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES);
    classes.forEach(cl => {
      if (cl.className === matched.className) {
        cl.studentCount = Math.max(0, cl.studentCount - 1);
        dbSaveClass(cl);
      }
    });
  }

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await deleteDoc(doc(db, "students", studentId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `students/${studentId}`);
    }
  }
};

// Attendance Logging
export const dbSaveAttendance = async (attendance: Attendance) => {
  // Sync Local
  const list = getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []);
  const exists = list.findIndex(a => a.attendanceId === attendance.attendanceId);
  if (exists >= 0) {
    list[exists] = attendance;
  } else {
    list.push(attendance);
  }
  setLocalData(LS_KEYS.ATTENDANCE, list);

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await setDoc(doc(db, "attendance", attendance.attendanceId), attendance);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `attendance/${attendance.attendanceId}`);
    }
  }
};

// Batch Attendance taking helper
export const dbSaveAttendanceBatch = async (items: Attendance[]) => {
  for (const item of items) {
    await dbSaveAttendance(item);
  }
};

// Settings CRUD
export const dbSaveSettings = async (settings: Setting) => {
  // Sync Local
  setLocalData(LS_KEYS.SETTINGS, settings);

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await setDoc(doc(db, "settings", "schoolwide"), settings);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, "settings/schoolwide");
    }
  }
};

// Notifications logging
export const dbAddNotification = async (notif: Notification) => {
  // Sync Local
  const list = getLocalData<Notification[]>(LS_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  list.unshift(notif);
  setLocalData(LS_KEYS.NOTIFICATIONS, list);

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await setDoc(doc(db, "notifications", notif.notificationId), notif);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `notifications/${notif.notificationId}`);
    }
  }
};

// Justifications CRUD
export const dbSaveJustification = async (just: Justification) => {
  // Sync Local
  const list = getLocalData<Justification[]>(LS_KEYS.JUSTIFICATIONS, []);
  list.unshift(just);
  setLocalData(LS_KEYS.JUSTIFICATIONS, list);

  // Append confirmation to affected attendance history if matches date
  const attendance = getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []);
  let updated = false;
  attendance.forEach(att => {
    // If student has an absence today or any day, let's attach justification
    if (att.studentId === just.studentId && att.status === "Absent") {
      att.status = "Absence justifiée";
      att.justification = `Justifié (Certificat reçu le ${just.uploadDate.split('T')[0]})`;
      updated = true;
    }
  });
  if (updated) {
    setLocalData(LS_KEYS.ATTENDANCE, attendance);
  }

  // Sync Firebase
  if (isFirebaseActive()) {
    try {
      await setDoc(doc(db, "justifications", just.justificationId), just);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `justifications/${just.justificationId}`);
    }
  }
};

// School calendar events CRUD
export const dbSaveCalendarEvent = async (event: SchoolEvent) => {
  const events = getLocalData<SchoolEvent[]>(LS_KEYS.EVENTS, INITIAL_SCHOOL_EVENTS);
  const exists = events.findIndex(e => e.eventId === event.eventId);
  if (exists >= 0) {
    events[exists] = event;
  } else {
    events.push(event);
  }
  setLocalData(LS_KEYS.EVENTS, events);
};

export const dbDeleteCalendarEvent = async (eventId: string) => {
  const events = getLocalData<SchoolEvent[]>(LS_KEYS.EVENTS, INITIAL_SCHOOL_EVENTS);
  setLocalData(LS_KEYS.EVENTS, events.filter(e => e.eventId !== eventId));
};

// ---------------------------------------------------------------------------
// REAL-TIME BROADCAST SUBSCRIPTION WRAPPERS (FALLS BACK TO LOCAL WITH EVENT POLLS)
// ---------------------------------------------------------------------------

export const listenToStudents = (onUpdate: (data: Student[]) => void) => {
  if (isFirebaseActive() && auth.currentUser) {
    try {
      return onSnapshot(collection(db, "students"), (snap) => {
        const list: Student[] = [];
        snap.forEach(docSnap => {
          list.push(docSnap.data() as Student);
        });
        if (list.length > 0) {
          onUpdate(list);
          setLocalData(LS_KEYS.STUDENTS, list);
        } else {
          onUpdate(getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS));
        }
      }, (err) => {
        console.warn("Firestore listening restricted by rules. Reading cached student list.");
        onUpdate(getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS));
      });
    } catch {
      // Fallback
    }
  }
  onUpdate(getLocalData<Student[]>(LS_KEYS.STUDENTS, INITIAL_STUDENTS));
  return () => {};
};

export const listenToClasses = (onUpdate: (data: Class[]) => void) => {
  if (isFirebaseActive() && auth.currentUser) {
    try {
      return onSnapshot(collection(db, "classes"), (snap) => {
        const list: Class[] = [];
        snap.forEach(docSnap => {
          list.push(docSnap.data() as Class);
        });
        if (list.length > 0) {
          onUpdate(list);
          setLocalData(LS_KEYS.CLASSES, list);
        } else {
          onUpdate(getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES));
        }
      }, (err) => {
        onUpdate(getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES));
      });
    } catch {}
  }
  onUpdate(getLocalData<Class[]>(LS_KEYS.CLASSES, INITIAL_CLASSES));
  return () => {};
};

export const listenToAttendance = (onUpdate: (data: Attendance[]) => void) => {
  if (isFirebaseActive() && auth.currentUser) {
    try {
      return onSnapshot(collection(db, "attendance"), (snap) => {
        const list: Attendance[] = [];
        snap.forEach(docSnap => {
          list.push(docSnap.data() as Attendance);
        });
        if (list.length > 0) {
          // Sort by creation date descending
          list.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
          onUpdate(list);
          setLocalData(LS_KEYS.ATTENDANCE, list);
        } else {
          onUpdate(getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []));
        }
      }, (err) => {
        onUpdate(getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []));
      });
    } catch {}
  }
  onUpdate(getLocalData<Attendance[]>(LS_KEYS.ATTENDANCE, []));
  return () => {};
};

export const listenToSettings = (onUpdate: (data: Setting) => void) => {
  if (isFirebaseActive() && auth.currentUser) {
    try {
      return onSnapshot(doc(db, "settings", "schoolwide"), (docSnap) => {
        if (docSnap.exists()) {
          const s = docSnap.data() as Setting;
          onUpdate(s);
          setLocalData(LS_KEYS.SETTINGS, s);
        } else {
          onUpdate(getLocalData<Setting>(LS_KEYS.SETTINGS, INITIAL_SETTINGS));
        }
      }, (err) => {
        onUpdate(getLocalData<Setting>(LS_KEYS.SETTINGS, INITIAL_SETTINGS));
      });
    } catch {}
  }
  onUpdate(getLocalData<Setting>(LS_KEYS.SETTINGS, INITIAL_SETTINGS));
  return () => {};
};

export const listenToNotifications = (onUpdate: (data: Notification[]) => void) => {
  if (isFirebaseActive() && auth.currentUser) {
    try {
      return onSnapshot(collection(db, "notifications"), (snap) => {
        const list: Notification[] = [];
        snap.forEach(docSnap => {
          list.push(docSnap.data() as Notification);
        });
        if (list.length > 0) {
          list.sort((a,b) => b.date.localeCompare(a.date));
          onUpdate(list);
          setLocalData(LS_KEYS.NOTIFICATIONS, list);
        } else {
          onUpdate(getLocalData<Notification[]>(LS_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS));
        }
      }, (err) => {
        onUpdate(getLocalData<Notification[]>(LS_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS));
      });
    } catch {}
  }
  onUpdate(getLocalData<Notification[]>(LS_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS));
  return () => {};
};

// ---------------------------------------------------------------------------
// SIMULATED EXPORTS FOR EXCEL & PDF WITH FRENCH HEADER LABELS
// ---------------------------------------------------------------------------

export const exportToCSV = (filename: string, headers: string[], rows: any[][]) => {
  const content = [
    headers.join(","),
    ...rows.map(r => r.map(val => {
      let cell = val === undefined || val === null ? "" : String(val);
      // Escape commas & quotes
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
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Veuillez autoriser les fenêtres contextuelles pour imprimer les rapports.");
    return;
  }
  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
        <style>
          body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; }
          .school-header { border-bottom: 2px solid #0f766e; padding-bottom: 15px; margin-bottom: 30px; }
          .school-title { color: #0f766e; font-weight: bold; }
          .report-meta { font-size: 13px; color: #64748b; margin-bottom: 20px; }
          table { margin-top: 20px; font-size: 14px; }
          th { background-color: #f1f5f9 !important; color: #0f766e !important; }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="d-flex justify-content-between align-items-center school-header">
          <div>
            <h3 class="school-title">Groupe Scolaire Générations Futures (GSGF)</h3>
            <p class="m-0 text-muted">Système Numérique d'Assiduité et de Suivi</p>
          </div>
          <div class="text-end">
            <p class="m-0">Casablanca, Maroc</p>
            <p class="m-0 font-monospace" style="font-size: 11px;">Année Scolaire 2025-2026</p>
          </div>
        </div>
        <div class="d-flex justify-content-between">
          <h4 class="fw-bold mb-4">${title}</h4>
          <button class="btn btn-outline-secondary btn-sm no-print" onclick="window.print()">Imprimer / Enregistrer PDF</button>
        </div>
        <div class="report-meta d-flex justify-content-between">
          <span>Date du tirage: ${new Date().toLocaleString("fr-FR")}</span>
          <span>Contact: contact@generationsfutures.ma</span>
        </div>
        <div>
          ${htmlContent}
        </div>
        <div class="mt-5 pt-4 text-center border-top text-muted" style="font-size: 11px;">
          Document officiel généré numériquement par la direction GSGF. Tous droits réservés.
        </div>
      </body>
    </html>
  `);
  printWindow.document.close();
};
