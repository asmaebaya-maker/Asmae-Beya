import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { WebSocket, WebSocketServer } from "ws";
import { createServer as createViteServer } from "vite";
import mysql from "mysql2/promise";
import { GoogleGenAI, Type } from "@google/genai";
import nodemailer from "nodemailer";
import { 
  INITIAL_CLASSES, 
  INITIAL_STUDENTS, 
  INITIAL_SETTINGS, 
  INITIAL_SCHOOL_EVENTS, 
  INITIAL_NOTIFICATIONS, 
  generateSeedAttendance 
} from "./src/initialData.ts";

// Load server configuration
const CONFIG_PATH = path.join(process.cwd(), "server_config.json");
let config = {
  server_ip: "127.0.0.1",
  port: 3000,
  mysql_host: "localhost",
  mysql_port: 3306,
  mysql_database: "gsgf_assiduite",
  mysql_user: "root",
  mysql_password: "YourSecurePassword123!"
};

if (fs.existsSync(CONFIG_PATH)) {
  try {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
  } catch (err) {
    console.error("Erreur de lecture de server_config.json, utilisation des valeurs par défaut.");
  }
}

const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const PORT = Number(process.env.PORT) || config.port || 3000;

// Environment variables & Secure Configuration
const INITIAL_DIRECTOR_PASSWORD = process.env.INITIAL_DIRECTOR_PASSWORD || process.env.DIRECTOR_PASSWORD || "Gsgf2026!";
const INITIAL_USER_PASSWORD = process.env.INITIAL_USER_PASSWORD || "Gsgf2026!";
const JWT_SECRET = process.env.JWT_SECRET || "gsgf_secret_jwt_key_2026_secured";

// Password hashing function (SHA-256)
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

const DIRECTOR_HASH = hashPassword(INITIAL_DIRECTOR_PASSWORD);
const USER_HASH = hashPassword(INITIAL_USER_PASSWORD);

// JWT Utilities (Secure Session)
function createToken(user: any): string {
  const payload = {
    userId: user.userId || user.id,
    role: normalizeRole(user.role),
    schoolLevel: normalizeLevel(user.schoolLevel || (normalizeRole(user.role) === "DIRECTEUR" ? "ALL" : "PRIMAIRE")),
    email: user.email,
    name: user.fullName || user.name,
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  };
  const header = { alg: "HS256", typ: "JWT" };
  const b64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
  const b64Payload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(`${b64Header}.${b64Payload}`).digest("base64url");
  return `${b64Header}.${b64Payload}.${signature}`;
}

function verifyToken(token: string): any | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [b64Header, b64Payload, sig] = parts;
    const expectedSig = crypto.createHmac("sha256", JWT_SECRET).update(`${b64Header}.${b64Payload}`).digest("base64url");
    if (sig !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(b64Payload, "base64url").toString("utf-8"));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// Role & Level Normalization and RBAC evaluation
function normalizeRole(role?: string | null): string {
  if (!role) return "";
  const r = role.trim().toUpperCase();
  if (r === "DIRECTEUR" || r === "ADMINISTRATEUR") return "DIRECTEUR";
  if (r === "RESPONSABLE") return "RESPONSABLE";
  if (r === "ENSEIGNANT") return "ENSEIGNANT";
  if (r === "SURVEILLANT") return "SURVEILLANT";
  return r;
}

function normalizeLevel(level?: string | null): string {
  if (!level) return "";
  const l = level.trim().toUpperCase();
  if (l === "TOUS" || l === "ALL") return "ALL";
  if (l.includes("MATERNEL") || l.includes("PRESCOL") || l.includes("PRÉSCOLAIRE")) return "MATERNELLE";
  if (l.includes("PRIMAI") || l === "PRIMARY") return "PRIMAIRE";
  if (l.includes("COLLEG") || l.includes("COLLÈGE") || l === "MIDDLE_SCHOOL") return "COLLEGE";
  if (l.includes("LYCE") || l.includes("LYCÉE") || l === "HIGH_SCHOOL") return "LYCEE";
  return l;
}

function canAccessLevel(userRole?: string | null, userLevel?: string | null, requestedLevel?: string | null): boolean {
  const normRole = normalizeRole(userRole);
  if (normRole === "DIRECTEUR") return true;
  const uLevel = normalizeLevel(userLevel);
  if (uLevel === "ALL") return true;
  if (!requestedLevel) return true;
  const reqLevel = normalizeLevel(requestedLevel);
  return uLevel === reqLevel;
}

// Simulated / Fallback Database File Path
const FALLBACK_DB_PATH = path.join(process.cwd(), "local_db.json");

// Define seed users conforming to RBAC and Level requirements
const SEED_USERS = [
  {
    id: "user-dir",
    userId: "user-dir",
    name: "Mohammed EL KHOUAJA",
    fullName: "Mohammed EL KHOUAJA",
    email: "mohammed.elkhouaja@gmail.com",
    passwordHash: DIRECTOR_HASH,
    role: "DIRECTEUR",
    schoolLevel: "ALL",
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  },
  {
    id: "user-dir-asmae",
    userId: "user-dir-asmae",
    name: "Asmae Baya",
    fullName: "Asmae Baya",
    email: "asmae.baya@gmail.com",
    passwordHash: DIRECTOR_HASH,
    role: "DIRECTEUR",
    schoolLevel: "ALL",
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  },
  {
    id: "user-asmae",
    userId: "user-asmae",
    name: "Asmae Baya",
    fullName: "Asmae Baya",
    email: "asmae@gsgf.ma",
    passwordHash: USER_HASH,
    role: "ENSEIGNANT",
    schoolLevel: "PRIMAIRE",
    subject: "Français",
    assignedClasses: ["CP - Cactus", "CM2 - Étoiles"],
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  },
  {
    id: "user-admin",
    userId: "user-admin",
    name: "Sami Bennis",
    fullName: "Sami Bennis",
    email: "sami.bennis@gmail.com",
    passwordHash: USER_HASH,
    role: "RESPONSABLE",
    schoolLevel: "PRIMAIRE",
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  },
  {
    id: "user-prof-college",
    userId: "user-prof-college",
    name: "Prof. Karim Tazi",
    fullName: "Prof. Karim Tazi",
    email: "prof.college@gsgf.ma",
    passwordHash: USER_HASH,
    role: "ENSEIGNANT",
    schoolLevel: "COLLEGE",
    subject: "Physique-Chimie",
    assignedClasses: ["6ème - Atlas", "3ème - Majorelle"],
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  },
  {
    id: "user-prof-lycee",
    userId: "user-prof-lycee",
    name: "Prof. Leila Mansouri",
    fullName: "Prof. Leila Mansouri",
    email: "prof.lycee@gsgf.ma",
    passwordHash: USER_HASH,
    role: "ENSEIGNANT",
    schoolLevel: "LYCEE",
    subject: "Mathématiques",
    assignedClasses: ["2ème Bacc Sci-Math"],
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  },
  {
    id: "user-surv",
    userId: "user-surv",
    name: "Amina Naciri",
    fullName: "Amina Naciri",
    email: "amina.naciri@gmail.com",
    passwordHash: USER_HASH,
    role: "SURVEILLANT",
    schoolLevel: "PRIMAIRE",
    isActive: true,
    createdAt: "2026-09-01T08:00:00.000Z",
    updatedAt: "2026-09-01T08:00:00.000Z"
  }
];

// Memory/File-based DB Cache for Fallback Mode
let localDb: {
  classes: any[];
  students: any[];
  users: any[];
  attendance: any[];
  justifications: any[];
  settings: any;
  notifications: any[];
  events: any[];
  reports: any[];
} = {
  classes: [],
  students: [],
  users: [],
  attendance: [],
  justifications: [],
  settings: {},
  notifications: [],
  events: [],
  reports: []
};

// Initialize fallback local database if it doesn't exist
function initLocalFallbackDb() {
  if (fs.existsSync(FALLBACK_DB_PATH)) {
    try {
      localDb = JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, "utf-8"));
      // Ensure all fields exist
      localDb.classes = localDb.classes || [];
      localDb.students = localDb.students || [];
      localDb.users = localDb.users || [];
      localDb.attendance = localDb.attendance || [];
      localDb.justifications = localDb.justifications || [];
      localDb.settings = localDb.settings || {};
      localDb.notifications = localDb.notifications || [];
      localDb.events = localDb.events || [];
      localDb.reports = localDb.reports || [];

      // Ensure all seed users exist with complete schema
      let usersUpdated = false;
      for (const su of SEED_USERS) {
        const existing = localDb.users.find(u => u.email.toLowerCase() === su.email.toLowerCase());
        if (!existing) {
          localDb.users.push(su);
          usersUpdated = true;
        } else {
          // Normalize existing user fields
          if (!existing.id) existing.id = existing.userId;
          if (!existing.name) existing.name = existing.fullName;
          if (!existing.schoolLevel) existing.schoolLevel = su.schoolLevel;
          if (existing.isActive === undefined) existing.isActive = true;
          if (!existing.createdAt) existing.createdAt = su.createdAt;
          if (!existing.updatedAt) existing.updatedAt = su.updatedAt;
          if (existing.subject === undefined && su.subject) existing.subject = su.subject;
          if (existing.assignedClasses === undefined && su.assignedClasses) existing.assignedClasses = su.assignedClasses;
          existing.role = normalizeRole(existing.role);
          usersUpdated = true;
        }
      }

      // Migration for session: consider missing session as session 1 for backward compatibility
      let attendanceMigrated = false;
      localDb.attendance.forEach((a: any) => {
        if (!a.session) {
          a.session = 1;
          attendanceMigrated = true;
        }
      });

      if (usersUpdated || attendanceMigrated) {
        saveFallbackDb();
      }
    } catch (err) {
      console.error("Échec du décodage du fichier local_db.json. Réinitialisation.");
      seedFallbackDb();
    }
  } else {
    seedFallbackDb();
  }
}

function seedFallbackDb() {
  localDb = {
    classes: INITIAL_CLASSES,
    students: INITIAL_STUDENTS,
    users: SEED_USERS,
    attendance: generateSeedAttendance(),
    justifications: [],
    settings: INITIAL_SETTINGS,
    notifications: INITIAL_NOTIFICATIONS,
    events: INITIAL_SCHOOL_EVENTS,
    reports: []
  };
  saveFallbackDb();
}

function saveFallbackDb() {
  try {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(localDb, null, 2), "utf-8");
  } catch (err) {
    console.error("Échec de l'écriture sur local_db.json :", err);
  }
}

initLocalFallbackDb();

// MySQL connection pool
let pool: mysql.Pool | null = null;
let isUsingMySQL = false;

async function initMySQL() {
  try {
    console.log(`Tentative de connexion à MySQL sur ${config.mysql_host}:${config.mysql_port}...`);
    
    // First connect without specifying database to ensure database can be created
    const initialConnection = await mysql.createConnection({
      host: config.mysql_host,
      port: config.mysql_port,
      user: config.mysql_user,
      password: config.mysql_password
    });
    
    await initialConnection.query(`CREATE DATABASE IF NOT EXISTS \`${config.mysql_database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await initialConnection.end();
    
    pool = mysql.createPool({
      host: config.mysql_host,
      port: config.mysql_port,
      user: config.mysql_user,
      password: config.mysql_password,
      database: config.mysql_database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    
    // Test connection
    const testConn = await pool.getConnection();
    console.log("Connecté à la base de données MySQL avec succès.");
    testConn.release();
    isUsingMySQL = true;
    
    // Automatically construct SQL tables if they don't exist
    await createTablesIfNotExist();
    
  } catch (err: any) {
    console.warn("\n====================================================================");
    console.warn("ATTENTION : Connexion MySQL impossible (normal dans le bac à sable).");
    console.warn(`Détails de l'erreur : ${err.message}`);
    console.warn("RÉSOLUTION : Bascule automatique en mode base de données locale (JSON).");
    console.warn("L'application reste à 100% opérationnelle en mode autonome.");
    console.warn("====================================================================\n");
    isUsingMySQL = false;
    pool = null;
  }
}

async function createTablesIfNotExist() {
  if (!pool) return;
  try {
    // Read schema.sql
    const schemaSqlPath = path.join(process.cwd(), "schema.sql");
    if (fs.existsSync(schemaSqlPath)) {
      console.log("Création et mise à jour de la structure des tables SQL...");
      const schemaSql = fs.readFileSync(schemaSqlPath, "utf-8");
      
      // Split by semicolon, filter out empty statements
      const queries = schemaSql
        .split(";")
        .map(q => q.trim())
        .filter(q => q.length > 0 && !q.startsWith("--"));
        
      for (let q of queries) {
        // Skip USE and CREATE DATABASE statements to avoid connection permission warnings
        if (q.toUpperCase().startsWith("USE ") || q.toUpperCase().startsWith("CREATE DATABASE ")) {
          continue;
        }
        await pool.query(q);
      }
      
      // Verify if seed users or tables are empty. Seed if empty.
      const [userRows]: any = await pool.query("SELECT COUNT(*) as count FROM users");
      if (userRows[0].count === 0) {
        console.log("Seeding des utilisateurs par défaut...");
        for (const user of SEED_USERS) {
          await pool.query(
            "INSERT INTO users (userId, fullName, email, passwordHash, role) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE fullName=VALUES(fullName)",
            [user.userId, user.fullName, user.email, user.passwordHash, user.role]
          );
        }
      }
      
      // Seed classes if empty
      const [classRows]: any = await pool.query("SELECT COUNT(*) as count FROM classes");
      if (classRows[0].count === 0) {
        console.log("Seeding des classes initiales...");
        for (const cl of INITIAL_CLASSES) {
          await pool.query(
            "INSERT INTO classes (classId, className, schoolLevel, studentCount, createdAt) VALUES (?, ?, ?, ?, ?)",
            [cl.classId, cl.className, cl.schoolLevel, cl.studentCount, cl.createdAt || new Date().toISOString()]
          );
        }
      }

      // Seed students if empty
      const [studentRows]: any = await pool.query("SELECT COUNT(*) as count FROM students");
      if (studentRows[0].count === 0) {
        console.log("Seeding des élèves initiaux...");
        for (const st of INITIAL_STUDENTS) {
          await pool.query(
            "INSERT INTO students (studentId, firstName, lastName, photo, gender, birthDate, parentName, parentPhone, parentEmail, address, schoolLevel, className, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [st.studentId, st.firstName, st.lastName, st.photo || "", st.gender, st.birthDate, st.parentName, st.parentPhone, st.parentEmail || "", st.address || "", st.schoolLevel, st.className, st.createdAt || new Date().toISOString()]
          );
        }
      }

      // Seed settings if empty
      const [settingsRows]: any = await pool.query("SELECT COUNT(*) as count FROM settings");
      if (settingsRows[0].count === 0) {
        console.log("Seeding de la configuration par défaut...");
        await pool.query(
          "INSERT INTO settings (id, schoolName, logo, phone, email, address, academicYear) VALUES ('schoolwide', ?, ?, ?, ?, ?, ?)",
          [INITIAL_SETTINGS.schoolName, INITIAL_SETTINGS.logoUrl || "", INITIAL_SETTINGS.phone, INITIAL_SETTINGS.email, INITIAL_SETTINGS.address, INITIAL_SETTINGS.academicYear]
        );
      }

      // Seed events if empty
      const [eventRows]: any = await pool.query("SELECT COUNT(*) as count FROM events");
      if (eventRows[0].count === 0) {
        console.log("Seeding du calendrier initial...");
        for (const ev of INITIAL_SCHOOL_EVENTS) {
          await pool.query(
            "INSERT INTO events (eventId, title, date, type, description) VALUES (?, ?, ?, ?, ?)",
            [ev.eventId, ev.title, ev.date, ev.type, ev.description || ""]
          );
        }
      }

      // Seed notifications if empty
      const [notifRows]: any = await pool.query("SELECT COUNT(*) as count FROM notifications");
      if (notifRows[0].count === 0) {
        console.log("Seeding des notifications de départ...");
        for (const nt of INITIAL_NOTIFICATIONS) {
          await pool.query(
            "INSERT INTO notifications (notificationId, title, message, date) VALUES (?, ?, ?, ?)",
            [nt.notificationId, nt.title, nt.message, nt.date || new Date().toISOString()]
          );
        }
      }

      // Seed attendance if empty
      const [attRows]: any = await pool.query("SELECT COUNT(*) as count FROM attendance");
      if (attRows[0].count === 0) {
        console.log("Seeding du registre de présence...");
        const attSeeds = generateSeedAttendance();
        for (const att of attSeeds) {
          await pool.query(
            "INSERT INTO attendance (attendanceId, studentId, studentName, className, schoolLevel, date, status, justification, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [att.attendanceId, att.studentId, att.studentName, att.className, att.schoolLevel, att.date, att.status, att.justification || "", att.createdBy || "Système", att.createdAt || new Date().toISOString()]
          );
        }
      }
      
      console.log("Base de données MySQL initialisée et synchronisée avec brio !");
    }
  } catch (err) {
    console.error("Erreur lors de la création ou de l'initialisation des tables MySQL :", err);
  }
}

// Global active WebSocket client sockets list
const activeClients = new Set<WebSocket>();

function broadcastUpdate(dataType: string) {
  const message = JSON.stringify({ type: "update", dataType });
  for (const client of activeClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

// -----------------------------------------------------------------------------
// REST API ENDPOINTS
// -----------------------------------------------------------------------------

// Logger function
function logOperation(user: string, action: string, details: string) {
  const logMsg = `[LOG] [${new Date().toLocaleString("fr-FR")}] [Par: ${user}] Action: ${action} - Infos: ${details}\n`;
  console.log(logMsg);
  try {
    fs.appendFileSync(path.join(process.cwd(), "activity_logs.txt"), logMsg, "utf-8");
  } catch (err) {
    console.error("Erreur lors de l'écriture du journal d'activité :", err);
  }
}

// -----------------------------------------------------------------------------
// AUTHENTICATION & ACCESS CONTROL MIDDLEWARES (SERVER-SIDE RBAC)
// -----------------------------------------------------------------------------

async function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.startsWith("Bearer ") 
    ? authHeader.substring(7) 
    : (req.headers["x-auth-token"] as string);

  if (!token) {
    return res.status(401).json({ error: "Session non authentifiée. Veuillez vous connecter." });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Session expirée ou invalide. Veuillez vous reconnecter." });
  }

  // Check user active status in database
  let dbUser: any = null;
  if (isUsingMySQL && pool) {
    try {
      const [rows]: any = await pool.query("SELECT * FROM users WHERE userId = ?", [payload.userId]);
      if (rows.length > 0) dbUser = rows[0];
    } catch (e) {
      console.error("Erreur vérification utilisateur MySQL:", e);
    }
  } else {
    dbUser = localDb.users.find((u: any) => (u.userId === payload.userId || u.id === payload.userId));
  }

  if (dbUser && dbUser.isActive === false) {
    return res.status(403).json({ error: "Ce compte a été désactivé par la direction." });
  }

  req.user = {
    userId: payload.userId,
    id: payload.userId,
    name: dbUser ? (dbUser.fullName || dbUser.name) : payload.name,
    fullName: dbUser ? (dbUser.fullName || dbUser.name) : payload.name,
    email: dbUser ? dbUser.email : payload.email,
    role: normalizeRole(dbUser ? dbUser.role : payload.role),
    schoolLevel: normalizeLevel(dbUser ? dbUser.schoolLevel : payload.schoolLevel),
    subject: dbUser ? dbUser.subject : payload.subject,
    assignedClasses: dbUser ? dbUser.assignedClasses : payload.assignedClasses,
  };

  next();
}

function requireDirector(req: any, res: any, next: any) {
  if (!req.user || normalizeRole(req.user.role) !== "DIRECTEUR") {
    return res.status(403).json({ error: "Accès réservé exclusivement au Directeur de l'établissement." });
  }
  next();
}

// -----------------------------------------------------------------------------
// 1. AUTHENTICATION ENDPOINTS (NO GUEST MODE, SECURE PASSWORDS)
// -----------------------------------------------------------------------------

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email ou mot de passe incorrect." });
  }

  const cleanEmail = email.trim().toLowerCase();
  const hashed = hashPassword(password);

  try {
    let user: any = null;
    if (isUsingMySQL && pool) {
      const [rows]: any = await pool.query("SELECT * FROM users WHERE LOWER(email) = ?", [cleanEmail]);
      if (rows.length > 0) user = rows[0];
    } else {
      user = localDb.users.find(u => u.email.toLowerCase() === cleanEmail);
    }

    // Never reveal whether email exists or not
    if (!user || user.passwordHash !== hashed) {
      logOperation("Anonyme", "Connexion Échouée", `Tentative de connexion échouée pour : ${cleanEmail}`);
      return res.status(401).json({ error: "Email ou mot de passe incorrect." });
    }

    if (user.isActive === false) {
      logOperation(user.fullName || user.name, "Connexion Rejetée", "Tentative de connexion sur un compte désactivé.");
      return res.status(403).json({ error: "Ce compte a été désactivé. Veuillez contacter la direction." });
    }

    const normRole = normalizeRole(user.role);
    const normLevel = normalizeLevel(user.schoolLevel || (normRole === "DIRECTEUR" ? "ALL" : "PRIMAIRE"));
    const token = createToken({
      userId: user.userId || user.id,
      role: normRole,
      schoolLevel: normLevel,
      subject: user.subject,
      assignedClasses: user.assignedClasses,
      email: user.email,
      name: user.fullName || user.name
    });

    logOperation(user.fullName || user.name, "Connexion", `Connexion réussie (${normRole} - ${normLevel}${user.subject ? ` - ${user.subject}` : ""}).`);

    return res.json({
      token,
      user: {
        id: user.userId || user.id,
        userId: user.userId || user.id,
        name: user.fullName || user.name,
        fullName: user.fullName || user.name,
        email: user.email,
        role: normRole,
        schoolLevel: normLevel,
        subject: user.subject,
        assignedClasses: user.assignedClasses || [],
        isActive: user.isActive !== false
      }
    });
  } catch (err: any) {
    console.error("Erreur login:", err);
    res.status(500).json({ error: "Erreur interne du serveur lors de la connexion." });
  }
});

app.get("/api/me", authenticateToken, (req: any, res) => {
  res.json({ user: req.user });
});

app.post("/api/logout", authenticateToken, (req: any, res) => {
  logOperation(req.user?.name || "Utilisateur", "Déconnexion", "Session terminée.");
  res.json({ success: true });
});

// -----------------------------------------------------------------------------
// GESTION DES UTILISATEURS (DIRECTEUR EXCLUSIF)
// -----------------------------------------------------------------------------

app.get("/api/users", authenticateToken, requireDirector, async (req, res) => {
  try {
    let usersList: any[] = [];
    if (isUsingMySQL && pool) {
      const [rows] = await pool.query("SELECT userId, fullName, email, role, schoolLevel, subject, assignedClasses, isActive, createdAt, updatedAt FROM users ORDER BY createdAt DESC");
      usersList = (rows as any[]).map(u => ({
        ...u,
        id: u.userId,
        name: u.fullName,
        subject: u.subject || "",
        assignedClasses: typeof u.assignedClasses === "string" ? JSON.parse(u.assignedClasses || "[]") : (u.assignedClasses || []),
        isActive: Boolean(u.isActive)
      }));
    } else {
      usersList = (localDb.users || []).map(u => {
        const { passwordHash, ...safeUser } = u;
        return {
          ...safeUser,
          id: safeUser.userId || safeUser.id,
          name: safeUser.fullName || safeUser.name,
          subject: safeUser.subject || "",
          assignedClasses: safeUser.assignedClasses || [],
          isActive: safeUser.isActive !== false
        };
      });
    }
    return res.json(usersList);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/users", authenticateToken, requireDirector, async (req: any, res) => {
  const { name, firstName, lastName, email, password, role, schoolLevel, subject, assignedClasses, isActive } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "L'adresse email et le mot de passe sont obligatoires." });
  }

  const cleanEmail = email.trim().toLowerCase();
  const displayName = (name && name.trim()) || `${(firstName || "").trim()} ${(lastName || "").trim()}`.trim() || cleanEmail;
  const assignedRole = normalizeRole(role || "ENSEIGNANT");
  const assignedLevel = assignedRole === "DIRECTEUR" ? "ALL" : normalizeLevel(schoolLevel || "PRIMAIRE");
  const userStatus = isActive !== false;
  const teacherSubject = subject ? String(subject).trim() : "";
  const teacherClasses = Array.isArray(assignedClasses) ? assignedClasses : [];

  // Check email uniqueness
  if (isUsingMySQL && pool) {
    const [existing]: any = await pool.query("SELECT * FROM users WHERE LOWER(email) = ?", [cleanEmail]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "Un utilisateur existe déjà avec cette adresse email." });
    }
  } else {
    const existing = localDb.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(400).json({ error: "Un utilisateur existe déjà avec cette adresse email." });
    }
  }

  const newUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const hashedPassword = hashPassword(password);
  const now = new Date().toISOString();

  const newUser = {
    id: newUserId,
    userId: newUserId,
    name: displayName,
    fullName: displayName,
    email: cleanEmail,
    passwordHash: hashedPassword,
    role: assignedRole,
    schoolLevel: assignedLevel,
    subject: teacherSubject,
    assignedClasses: teacherClasses,
    isActive: userStatus,
    createdAt: now,
    updatedAt: now
  };

  try {
    if (isUsingMySQL && pool) {
      await pool.query(
        "INSERT INTO users (userId, fullName, email, passwordHash, role, schoolLevel, subject, assignedClasses, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [newUserId, displayName, cleanEmail, hashedPassword, assignedRole, assignedLevel, teacherSubject, JSON.stringify(teacherClasses), userStatus ? 1 : 0, now, now]
      );
    } else {
      localDb.users.push(newUser);
      saveFallbackDb();
    }

    logOperation(req.user.name, "Création Utilisateur", `Compte créé pour ${displayName} (${assignedRole} - ${assignedLevel}${teacherSubject ? ` - Matière: ${teacherSubject}` : ""})`);
    
    const { passwordHash, ...safe } = newUser;
    return res.json({ success: true, user: safe });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/users/:id", authenticateToken, requireDirector, async (req: any, res) => {
  const targetId = req.params.id;
  const { name, fullName, role, schoolLevel, subject, assignedClasses, isActive, password } = req.body;

  try {
    let existingUser: any = null;
    if (isUsingMySQL && pool) {
      const [rows]: any = await pool.query("SELECT * FROM users WHERE userId = ?", [targetId]);
      if (rows.length > 0) existingUser = rows[0];
    } else {
      existingUser = localDb.users.find(u => u.userId === targetId || u.id === targetId);
    }

    if (!existingUser) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    // Protection of the primary director
    const isPrimaryDirector = existingUser.email === "mohammed.elkhouaja@gmail.com" || existingUser.userId === "user-dir";
    if (isPrimaryDirector && (role && normalizeRole(role) !== "DIRECTEUR")) {
      return res.status(403).json({ error: "Impossible de modifier le rôle du compte directeur principal." });
    }
    if (isPrimaryDirector && isActive === false) {
      return res.status(403).json({ error: "Impossible de désactiver le compte directeur principal." });
    }

    const updatedName = (name || fullName || existingUser.fullName || existingUser.name).trim();
    const updatedRole = role ? normalizeRole(role) : existingUser.role;
    const updatedLevel = updatedRole === "DIRECTEUR" ? "ALL" : (schoolLevel ? normalizeLevel(schoolLevel) : existingUser.schoolLevel);
    const updatedStatus = isActive !== undefined ? Boolean(isActive) : existingUser.isActive;
    const updatedSubject = subject !== undefined ? String(subject).trim() : (existingUser.subject || "");
    const updatedAssignedClasses = Array.isArray(assignedClasses) ? assignedClasses : (existingUser.assignedClasses || []);
    const now = new Date().toISOString();

    let newPasswordHash = existingUser.passwordHash;
    if (password && typeof password === "string" && password.trim()) {
      newPasswordHash = hashPassword(password.trim());
    }

    if (isUsingMySQL && pool) {
      await pool.query(
        "UPDATE users SET fullName = ?, role = ?, schoolLevel = ?, subject = ?, assignedClasses = ?, isActive = ?, passwordHash = ?, updatedAt = ? WHERE userId = ?",
        [updatedName, updatedRole, updatedLevel, updatedSubject, JSON.stringify(updatedAssignedClasses), updatedStatus ? 1 : 0, newPasswordHash, now, targetId]
      );
    } else {
      existingUser.fullName = updatedName;
      existingUser.name = updatedName;
      existingUser.role = updatedRole;
      existingUser.schoolLevel = updatedLevel;
      existingUser.subject = updatedSubject;
      existingUser.assignedClasses = updatedAssignedClasses;
      existingUser.isActive = updatedStatus;
      existingUser.passwordHash = newPasswordHash;
      existingUser.updatedAt = now;
      saveFallbackDb();
    }

    logOperation(req.user.name, "Modification Utilisateur", `Compte ${existingUser.email} mis à jour.`);
    return res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/users/:id", authenticateToken, requireDirector, async (req: any, res) => {
  const targetId = req.params.id;

  try {
    let existingUser: any = null;
    if (isUsingMySQL && pool) {
      const [rows]: any = await pool.query("SELECT * FROM users WHERE userId = ?", [targetId]);
      if (rows.length > 0) existingUser = rows[0];
    } else {
      existingUser = localDb.users.find(u => u.userId === targetId || u.id === targetId);
    }

    if (!existingUser) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    // Protection of the director: cannot delete primary director or own self
    if (existingUser.email === "mohammed.elkhouaja@gmail.com" || existingUser.userId === "user-dir" || existingUser.userId === req.user.userId) {
      return res.status(403).json({ error: "Impossible de supprimer ce compte directeur." });
    }

    if (isUsingMySQL && pool) {
      await pool.query("DELETE FROM users WHERE userId = ?", [targetId]);
    } else {
      localDb.users = localDb.users.filter(u => u.userId !== targetId && u.id !== targetId);
      saveFallbackDb();
    }

    logOperation(req.user.name, "Suppression Utilisateur", `Utilisateur ${existingUser.email} supprimé.`);
    return res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 2. Classes CRUD (Protected & Level Restricted)
// -----------------------------------------------------------------------------
app.get("/api/classes", authenticateToken, async (req: any, res) => {
  const requestedLevel = req.query.schoolLevel as string | undefined;
  const user = req.user;

  if (requestedLevel) {
    if (!canAccessLevel(user.role, user.schoolLevel, requestedLevel)) {
      return res.status(403).json({ 
        error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." 
      });
    }
  }

  try {
    let rows: any[] = [];
    if (isUsingMySQL && pool) {
      const [dbRows] = await pool.query("SELECT * FROM classes ORDER BY schoolLevel, className");
      rows = dbRows as any[];
    } else {
      rows = localDb.classes || [];
    }

    const filtered = rows.filter(cl => {
      if (requestedLevel && normalizeLevel(cl.schoolLevel) !== normalizeLevel(requestedLevel)) {
        return false;
      }
      return canAccessLevel(user.role, user.schoolLevel, cl.schoolLevel);
    });

    return res.json(filtered);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/classes", authenticateToken, async (req: any, res) => {
  const cl = req.body;
  if (!cl.classId || !cl.className || !cl.schoolLevel) {
    return res.status(400).json({ error: "Informations de classe manquantes." });
  }

  if (!canAccessLevel(req.user.role, req.user.schoolLevel, cl.schoolLevel)) {
    return res.status(403).json({ error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." });
  }

  try {
    if (isUsingMySQL && pool) {
      await pool.query(
        "INSERT INTO classes (classId, className, schoolLevel, studentCount, createdAt) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE className=VALUES(className), schoolLevel=VALUES(schoolLevel), studentCount=VALUES(studentCount)",
        [cl.classId, cl.className, cl.schoolLevel, cl.studentCount || 0, cl.createdAt || new Date().toISOString()]
      );
    } else {
      const idx = localDb.classes.findIndex(c => c.classId === cl.classId);
      if (idx >= 0) localDb.classes[idx] = cl;
      else localDb.classes.push(cl);
      saveFallbackDb();
    }
    logOperation(req.user.name, "Sauvegarde Classe", `Classe ${cl.className} (ID: ${cl.classId}) enregistrée.`);
    broadcastUpdate("classes");
    res.json({ success: true, class: cl });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/classes/:id", authenticateToken, async (req: any, res) => {
  const classId = req.params.id;
  try {
    let targetClass: any = null;
    if (isUsingMySQL && pool) {
      const [rows]: any = await pool.query("SELECT * FROM classes WHERE classId = ?", [classId]);
      if (rows.length > 0) targetClass = rows[0];
    } else {
      targetClass = localDb.classes.find(c => c.classId === classId);
    }

    if (targetClass && !canAccessLevel(req.user.role, req.user.schoolLevel, targetClass.schoolLevel)) {
      return res.status(403).json({ error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." });
    }

    if (isUsingMySQL && pool) {
      await pool.query("DELETE FROM classes WHERE classId = ?", [classId]);
    } else {
      localDb.classes = localDb.classes.filter(c => c.classId !== classId);
      saveFallbackDb();
    }
    logOperation(req.user.name, "Suppression Classe", `Classe ID: ${classId} supprimée.`);
    broadcastUpdate("classes");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// 3. Students CRUD (Protected & Level Restricted)
// -----------------------------------------------------------------------------
app.get("/api/students", authenticateToken, async (req: any, res) => {
  const requestedLevel = req.query.schoolLevel as string | undefined;
  const user = req.user;

  // Requirement 5: Check requested level
  if (requestedLevel) {
    if (!canAccessLevel(user.role, user.schoolLevel, requestedLevel)) {
      return res.status(403).json({ 
        error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." 
      });
    }
  }

  try {
    let rows: any[] = [];
    if (isUsingMySQL && pool) {
      const [dbRows] = await pool.query("SELECT * FROM students ORDER BY lastName, firstName");
      rows = dbRows as any[];
    } else {
      rows = localDb.students || [];
    }

    // Server-side filtering before sending to browser
    const filtered = rows.filter(st => {
      if (requestedLevel && normalizeLevel(st.schoolLevel) !== normalizeLevel(requestedLevel)) {
        return false;
      }
      return canAccessLevel(user.role, user.schoolLevel, st.schoolLevel);
    });

    return res.json(filtered);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================================================
// AI-Powered Student Importer Endpoints (Gemini)
// =============================================================================
let aiClient: any = null;
function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("La clé API de Gemini n'est pas configurée dans l'environnement (GEMINI_API_KEY).");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

const studentExtractionSchema = {
  type: Type.ARRAY,
  description: "Liste des élèves extraite du document.",
  items: {
    type: Type.OBJECT,
    properties: {
      firstName: {
        type: Type.STRING,
        description: "Prénom de l'élève. Exemple: 'Yassine', 'Malak'."
      },
      lastName: {
        type: Type.STRING,
        description: "Nom de famille de l'élève (en MAJUSCULES). Exemple: 'EL MANSOURI', 'BARRADA'."
      },
      gender: {
        type: Type.STRING,
        description: "Genre de l'élève. Doit être 'M' ou 'F' uniquement."
      },
      birthDate: {
        type: Type.STRING,
        description: "Date de naissance sous format YYYY-MM-DD. Si absente, deviner une date plausible en fonction du niveau scolaire (ex: 2018 pour CP, 2014 pour CM2)."
      },
      parentName: {
        type: Type.STRING,
        description: "Nom et prénom du parent ou tuteur légal. Si absent, inventer un nom marocain plausible."
      },
      parentPhone: {
        type: Type.STRING,
        description: "Numéro de téléphone du parent. Exemple: '+212 661-123456'. Si absent, utiliser '+212 600-000000'."
      },
      parentEmail: {
        type: Type.STRING,
        description: "Email du parent. Optionnel. Exemple: 'parent@gmail.com'."
      },
      address: {
        type: Type.STRING,
        description: "Adresse de résidence. Si absente, utiliser 'Sala Jadida, Maroc'."
      },
      schoolLevel: {
        type: Type.STRING,
        description: "Niveau scolaire. Doit correspondre exactement à l'une de ces valeurs: 'Préscolaire', 'Primaire', 'Collège', 'Lycée'."
      },
      className: {
        type: Type.STRING,
        description: "Le nom de la classe estimé ou extrait du document (ex: 'CP - Cactus', 'CM2 - Étoiles', etc.). Fais correspondre au mieux avec les classes existantes dans l'école."
      }
    },
    required: ["firstName", "lastName", "gender", "birthDate", "parentName", "parentPhone", "schoolLevel", "className"]
  }
};

app.post("/api/import/text", authenticateToken, async (req: any, res) => {
  const { text, existingClasses } = req.body;
  if (!text || text.trim() === "") {
    return res.status(400).json({ error: "Le texte à analyser est vide." });
  }

  try {
    const ai = getGeminiClient();
    const systemInstruction = `Tu es un assistant administratif scolaire de haut niveau pour le Groupe Scolaire Générations Futures (GSGF) à Sala Jadida, Maroc. 
Ton rôle est d'extraire la liste des élèves à partir d'un texte brute collé (qui peut provenir d'un copier-coller de Word, Excel, PDF, etc.).
Tu dois identifier tous les élèves mentionnés et les structurer sous forme de tableau JSON conforme au schéma demandé.

Voici la liste des classes existantes dans l'école pour t'aider à faire correspondre ou à classer les élèves:
${JSON.stringify(existingClasses || [])}

Règles importantes:
- schoolLevel: Doit correspondre exactement à l'une de ces valeurs: "Préscolaire", "Primaire", "Collège", "Lycée".
- className: Fais correspondre au mieux avec l'un des noms de classe existants (ex: "CP - Cactus", "CM2 - Étoiles", "6ème - Atlas", "3ème - Majorelle", "2ème Bacc Sci-Math", "Grande Section A"). Si la classe n'est pas mentionnée mais que tu peux la deviner d'après le niveau, choisis une classe appropriée de ce niveau.
- gender: "M" ou "F" uniquement. Si inconnu d'après le prénom, estime-le.
- birthDate: Format YYYY-MM-DD. Si absente, estime une année de naissance cohérente avec le niveau et mets le 1er janvier comme date par défaut.
- parentName: Nom du tuteur. Si absent, devine un nom marocain plausible cohérent avec le nom de famille.
- parentPhone: Numéro de téléphone. Si absent, utilise "+212 600-000000".
- address: Si absente, utilise "Sala Jadida, Maroc".`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Analyse le texte brut suivant et extrais les informations des élèves:\n\n${text}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: studentExtractionSchema,
      },
    });

    const parsedResponse = JSON.parse(response.text || "[]");
    res.json({ success: true, students: parsedResponse });
  } catch (err: any) {
    console.error("Erreur de traitement Gemini:", err);
    res.status(500).json({ error: "L'analyse par l'IA a échoué: " + err.message });
  }
});

app.post("/api/import/pdf", authenticateToken, async (req: any, res) => {
  const { fileBase64, existingClasses } = req.body;
  if (!fileBase64) {
    return res.status(400).json({ error: "Le contenu du fichier PDF (base64) est requis." });
  }

  try {
    const ai = getGeminiClient();
    const systemInstruction = `Tu es un assistant d'administration scolaire professionnel pour le Groupe Scolaire Générations Futures (GSGF) à Sala Jadida, Maroc. 
Ton rôle est d'analyser le document PDF fourni en pièce jointe (qui contient une liste ou des fiches d'élèves).
Tu dois lire attentivement le document et en extraire tous les élèves qu'il contient sous forme de tableau JSON structuré.

Voici la liste des classes existantes dans l'école pour t'aider à faire correspondre ou à classer les élèves:
${JSON.stringify(existingClasses || [])}

Règles importantes:
- schoolLevel: Doit correspondre exactement à l'une de ces valeurs: "Préscolaire", "Primaire", "Collège", "Lycée".
- className: Fais correspondre au mieux avec l'un des noms de classe existants (ex: "CP - Cactus", "CM2 - Étoiles", "6ème - Atlas", "3ème - Majorelle", "2ème Bacc Sci-Math", "Grande Section A"). Si la classe n'est pas mentionnée mais que tu peux la deviner d'après le niveau, choisis une classe appropriée de ce niveau.
- gender: "M" ou "F" uniquement. Si inconnu, fais une supposition intelligente.
- birthDate: Format YYYY-MM-DD. Si absente, estime une année cohérente avec la classe et utilise le 1er janvier par défaut.
- parentName: Si absent, utilise un nom de famille marocain cohérent.
- parentPhone: Si absent, utilise "+212 600-000000".
- address: Si absente, utilise "Sala Jadida, Maroc".`;

    const pdfPart = {
      inlineData: {
        mimeType: "application/pdf",
        data: fileBase64,
      },
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        pdfPart,
        { text: "Analyse ce document PDF et extrais-en la liste de tous les élèves trouvés avec leurs détails de scolarité, genre, date de naissance, tuteurs, et numéros de téléphone." }
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: studentExtractionSchema,
      },
    });

    const parsedResponse = JSON.parse(response.text || "[]");
    res.json({ success: true, students: parsedResponse });
  } catch (err: any) {
    console.error("Erreur de traitement PDF Gemini:", err);
    res.status(500).json({ error: "L'analyse du PDF par l'IA a échoué: " + err.message });
  }
});

app.post("/api/students", authenticateToken, async (req: any, res) => {
  const st = req.body;
  if (!st.studentId || !st.firstName || !st.lastName || !st.className) {
    return res.status(400).json({ error: "Informations d'élève manquantes." });
  }

  if (!canAccessLevel(req.user.role, req.user.schoolLevel, st.schoolLevel)) {
    return res.status(403).json({ error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." });
  }

  try {
    if (isUsingMySQL && pool) {
      await pool.query(
        `INSERT INTO students (studentId, firstName, lastName, photo, gender, birthDate, parentName, parentPhone, parentEmail, address, schoolLevel, className, createdAt) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) 
         ON DUPLICATE KEY UPDATE firstName=VALUES(firstName), lastName=VALUES(lastName), photo=VALUES(photo), gender=VALUES(gender), birthDate=VALUES(birthDate), parentName=VALUES(parentName), parentPhone=VALUES(parentPhone), parentEmail=VALUES(parentEmail), address=VALUES(address), schoolLevel=VALUES(schoolLevel), className=VALUES(className)`,
        [st.studentId, st.firstName, st.lastName, st.photo || "", st.gender, st.birthDate, st.parentName, st.parentPhone, st.parentEmail || "", st.address || "", st.schoolLevel, st.className, st.createdAt || new Date().toISOString()]
      );

      // Recalculate class counts
      await pool.query(`
        UPDATE classes c 
        SET studentCount = (SELECT COUNT(*) FROM students s WHERE s.className = c.className)
      `);
    } else {
      const idx = localDb.students.findIndex(s => s.studentId === st.studentId);
      if (idx >= 0) localDb.students[idx] = st;
      else localDb.students.push(st);

      // Recalculate class counts in fallback local JSON database
      localDb.classes.forEach(cl => {
        cl.studentCount = localDb.students.filter(s => s.className === cl.className).length;
      });
      
      saveFallbackDb();
    }
    logOperation(req.user.name, "Sauvegarde Élève", `Élève ${st.firstName} ${st.lastName} (Classe: ${st.className}) enregistré.`);
    broadcastUpdate("students");
    broadcastUpdate("classes");
    res.json({ success: true, student: st });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/students/:id", authenticateToken, async (req: any, res) => {
  const studentId = req.params.id;
  try {
    let targetStudent: any = null;
    if (isUsingMySQL && pool) {
      const [rows]: any = await pool.query("SELECT * FROM students WHERE studentId = ?", [studentId]);
      if (rows.length > 0) targetStudent = rows[0];
    } else {
      targetStudent = localDb.students.find(s => s.studentId === studentId);
    }

    if (targetStudent && !canAccessLevel(req.user.role, req.user.schoolLevel, targetStudent.schoolLevel)) {
      return res.status(403).json({ error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." });
    }

    if (isUsingMySQL && pool) {
      await pool.query("DELETE FROM students WHERE studentId = ?", [studentId]);
      // Recalculate class counts
      await pool.query(`
        UPDATE classes c 
        SET studentCount = (SELECT COUNT(*) FROM students s WHERE s.className = c.className)
      `);
    } else {
      localDb.students = localDb.students.filter(s => s.studentId !== studentId);
      localDb.classes.forEach(cl => {
        cl.studentCount = localDb.students.filter(s => s.className === cl.className).length;
      });
      saveFallbackDb();
    }
    logOperation(req.user.name, "Suppression Élève", `Élève ID: ${studentId} supprimé.`);
    broadcastUpdate("students");
    broadcastUpdate("classes");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Attendance Logger (Protected & Level Restricted)
app.get("/api/attendance", authenticateToken, async (req: any, res) => {
  const requestedLevel = req.query.schoolLevel as string | undefined;
  const user = req.user;

  if (requestedLevel) {
    if (!canAccessLevel(user.role, user.schoolLevel, requestedLevel)) {
      return res.status(403).json({ 
        error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." 
      });
    }
  }

  try {
    let rows: any[] = [];
    if (isUsingMySQL && pool) {
      const [dbRows] = await pool.query("SELECT * FROM attendance ORDER BY createdAt DESC, date DESC");
      rows = dbRows as any[];
    } else {
      rows = localDb.attendance || [];
    }

    const filtered = rows.filter(att => {
      if (requestedLevel && normalizeLevel(att.schoolLevel) !== normalizeLevel(requestedLevel)) {
        return false;
      }
      return canAccessLevel(user.role, user.schoolLevel, att.schoolLevel);
    });

    return res.json(filtered);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/attendance", authenticateToken, async (req: any, res) => {
  const data = req.body;
  const items = Array.isArray(data) ? data : [data];

  if (items.length === 0) {
    return res.status(400).json({ error: "Aucune fiche d'assiduité reçue." });
  }

  // Validate that user is authorized for the levels of all records in this batch
  for (const att of items) {
    if (att.schoolLevel && !canAccessLevel(req.user.role, req.user.schoolLevel, att.schoolLevel)) {
      return res.status(403).json({ error: "Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau." });
    }
  }

  try {
    for (const att of items) {
      const sessionNum = att.session ? Number(att.session) : 1;
      const record = { ...att, session: sessionNum };

      if (isUsingMySQL && pool) {
        await pool.query(
          `INSERT INTO attendance (attendanceId, studentId, studentName, className, schoolLevel, date, session, status, justification, createdBy, createdAt) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE status=VALUES(status), justification=VALUES(justification), createdBy=VALUES(createdBy), date=VALUES(date), session=VALUES(session)`,
          [record.attendanceId, record.studentId, record.studentName, record.className, record.schoolLevel, record.date, sessionNum, record.status, record.justification || "", record.createdBy || req.user.name, record.createdAt || new Date().toISOString()]
        );
      } else {
        // Prevent duplicate for student + date + session: update existing if present
        const idx = localDb.attendance.findIndex(a => 
          a.attendanceId === record.attendanceId || 
          (a.studentId === record.studentId && a.date === record.date && (a.session || 1) === sessionNum)
        );
        if (idx >= 0) {
          localDb.attendance[idx] = { ...localDb.attendance[idx], ...record };
        } else {
          localDb.attendance.push(record);
        }
      }
    }

    if (!isUsingMySQL || !pool) {
      saveFallbackDb();
    }
    logOperation(req.user.name, "Prise d'Assiduité", `Enregistrement de ${items.length} statuts pour la classe ${items[0]?.className}.`);
    broadcastUpdate("attendance");
    res.json({ success: true, count: items.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Settings Configuration
app.get("/api/settings", authenticateToken, async (req, res) => {
  try {
    if (isUsingMySQL && pool) {
      const [rows]: any = await pool.query("SELECT * FROM settings WHERE id = 'schoolwide'");
      if (rows.length > 0) {
        return res.json(rows[0]);
      }
    }
    res.json(localDb.settings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/settings", authenticateToken, async (req: any, res) => {
  const setts = req.body;
  try {
    if (isUsingMySQL && pool) {
      await pool.query(
        `INSERT INTO settings (id, schoolName, logo, phone, email, address, academicYear) 
         VALUES ('schoolwide', ?, ?, ?, ?, ?, ?) 
         ON DUPLICATE KEY UPDATE schoolName=VALUES(schoolName), logo=VALUES(logo), phone=VALUES(phone), email=VALUES(email), address=VALUES(address), academicYear=VALUES(academicYear)`,
        [setts.schoolName, setts.logoUrl || "", setts.phone, setts.email, setts.address, setts.academicYear]
      );
    } else {
      localDb.settings = setts;
      saveFallbackDb();
    }
    logOperation(req.user.name, "Mise à Jour Paramètres", "Modification des coordonnées d'établissement.");
    broadcastUpdate("settings");
    res.json({ success: true, settings: setts });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Notifications CRUD
app.get("/api/notifications", authenticateToken, async (req, res) => {
  try {
    if (isUsingMySQL && pool) {
      const [rows] = await pool.query("SELECT * FROM notifications ORDER BY date DESC");
      return res.json(rows);
    }
    res.json(localDb.notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/notifications", authenticateToken, async (req: any, res) => {
  const notif = req.body;
  if (!notif.notificationId || !notif.title || !notif.message) {
    return res.status(400).json({ error: "Notification incomplète." });
  }
  try {
    if (isUsingMySQL && pool) {
      await pool.query(
        "INSERT INTO notifications (notificationId, title, message, date) VALUES (?, ?, ?, ?)",
        [notif.notificationId, notif.title, notif.message, notif.date || new Date().toISOString()]
      );
    } else {
      localDb.notifications.unshift(notif);
      saveFallbackDb();
    }
    logOperation(req.user.name, "Ajout Alerte", `Notification : "${notif.title}"`);
    broadcastUpdate("notifications");
    res.json({ success: true, notification: notif });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Justifications upload / records CRUD
app.get("/api/justifications", authenticateToken, async (req: any, res) => {
  try {
    let rows: any[] = [];
    if (isUsingMySQL && pool) {
      const [dbRows] = await pool.query("SELECT * FROM justifications ORDER BY uploadDate DESC");
      rows = dbRows as any[];
    } else {
      rows = localDb.justifications || [];
    }
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/justifications", authenticateToken, async (req: any, res) => {
  const just = req.body;
  if (!just.justificationId || !just.studentId || !just.fileUrl) {
    return res.status(400).json({ error: "Justificatif incomplet." });
  }
  try {
    const formattedDate = just.uploadDate ? just.uploadDate.split("T")[0] : new Date().toISOString().split("T")[0];
    const justLabel = `Justifié (Certificat reçu le ${formattedDate})`;
    const sessionNum = just.session ? Number(just.session) : undefined;

    if (isUsingMySQL && pool) {
      await pool.query(
        "INSERT INTO justifications (justificationId, studentId, date, session, attendanceId, fileUrl, uploadDate) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [just.justificationId, just.studentId, just.date || null, sessionNum || null, just.attendanceId || null, just.fileUrl, just.uploadDate || new Date().toISOString()]
      );
      // Associate ONLY with the precise targeted absence record (do NOT touch other absences of this student!)
      if (just.attendanceId) {
        await pool.query(
          "UPDATE attendance SET status = 'Absence justifiée', justification = ? WHERE attendanceId = ?",
          [justLabel, just.attendanceId]
        );
      } else if (just.date && sessionNum) {
        await pool.query(
          "UPDATE attendance SET status = 'Absence justifiée', justification = ? WHERE studentId = ? AND date = ? AND session = ?",
          [justLabel, just.studentId, just.date, sessionNum]
        );
      } else if (just.date) {
        await pool.query(
          "UPDATE attendance SET status = 'Absence justifiée', justification = ? WHERE studentId = ? AND date = ? AND (status = 'Absent' OR status = 'Absence non justifiée') LIMIT 1",
          [justLabel, just.studentId, just.date]
        );
      }
    } else {
      localDb.justifications.unshift(just);
      
      // Associate ONLY with the precise absence in fallback DB
      let updatedCount = 0;
      localDb.attendance.forEach(att => {
        const matchesExact = (just.attendanceId && att.attendanceId === just.attendanceId) ||
          (just.date && sessionNum && att.studentId === just.studentId && att.date === just.date && (att.session || 1) === sessionNum) ||
          (just.date && !sessionNum && att.studentId === just.studentId && att.date === just.date && updatedCount === 0);
          
        if (matchesExact && (att.status === "Absent" || att.status === "Absence non justifiée")) {
          att.status = "Absence justifiée";
          att.justification = justLabel;
          att.isJustified = true;
          updatedCount++;
        }
      });
      saveFallbackDb();
    }
    logOperation("Vie Scolaire/Direction", "Dépôt Justificatif", `Absence justifiée pour élève ID: ${just.studentId}`);
    broadcastUpdate("justifications");
    broadcastUpdate("attendance");
    res.json({ success: true, justification: just });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Events Calendar CRUD
app.get("/api/events", authenticateToken, async (req, res) => {
  try {
    if (isUsingMySQL && pool) {
      const [rows] = await pool.query("SELECT * FROM events ORDER BY date ASC");
      return res.json(rows);
    }
    res.json(localDb.events);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/events", authenticateToken, async (req: any, res) => {
  const ev = req.body;
  if (!ev.eventId || !ev.title || !ev.date || !ev.type) {
    return res.status(400).json({ error: "Événement incomplet." });
  }
  try {
    if (isUsingMySQL && pool) {
      await pool.query(
        "INSERT INTO events (eventId, title, date, type, description) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE title=VALUES(title), date=VALUES(date), type=VALUES(type), description=VALUES(description)",
        [ev.eventId, ev.title, ev.date, ev.type, ev.description || ""]
      );
    } else {
      const idx = localDb.events.findIndex(e => e.eventId === ev.eventId);
      if (idx >= 0) localDb.events[idx] = ev;
      else localDb.events.push(ev);
      saveFallbackDb();
    }
    logOperation(req.user.name, "Enregistrement Événement", `Événement : "${ev.title}" le ${ev.date}`);
    broadcastUpdate("events");
    res.json({ success: true, event: ev });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/events/:id", authenticateToken, async (req: any, res) => {
  const eventId = req.params.id;
  try {
    if (isUsingMySQL && pool) {
      await pool.query("DELETE FROM events WHERE eventId = ?", [eventId]);
    } else {
      localDb.events = localDb.events.filter(e => e.eventId !== eventId);
      saveFallbackDb();
    }
    logOperation(req.user.name, "Suppression Événement", `ID Événement supprimé : ${eventId}`);
    broadcastUpdate("events");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Real-time Email and SMS Communications Integration
app.post("/api/send-email", authenticateToken, async (req: any, res) => {
  const { to, subject, body } = req.body;
  if (!to || !subject || !body) {
    return res.status(400).json({ error: "Champs requis : to, subject, body." });
  }

  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `Groupe Scolaire Générations Futures <${user}>`;

  if (!user || !pass) {
    return res.json({
      success: false,
      configNeeded: true,
      message: "Pour envoyer un e-mail réel au parent, veuillez configurer les informations SMTP dans les variables d'environnement (SMTP_USER et SMTP_PASS)."
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // true for port 465, false for others
      auth: {
        user,
        pass,
      },
    });

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text: body,
      html: body.replace(/\n/g, "<br>"),
    });

    logOperation(req.user.name, "Envoi E-mail Réel", `E-mail envoyé avec succès à ${to}. Message ID : ${info.messageId}`);
    return res.json({ success: true, messageId: info.messageId });
  } catch (err: any) {
    console.error("Erreur SMTP :", err);
    return res.json({
      success: false,
      error: err.message,
      message: `Erreur lors de l'envoi de l'e-mail réel : ${err.message}. Veuillez vérifier l'exactitude de vos paramètres SMTP.`
    });
  }
});

app.post("/api/send-sms", authenticateToken, async (req: any, res) => {
  const { to, body } = req.body;
  if (!to || !body) {
    return res.status(400).json({ error: "Champs requis : to, body." });
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;

  if (!accountSid || !authToken || !from) {
    return res.json({
      success: false,
      configNeeded: true,
      message: "Pour envoyer un SMS réel au parent, veuillez configurer les informations Twilio dans les variables d'environnement (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, et TWILIO_FROM)."
    });
  }

  // Format recipient's phone number to international E.164 if needed (e.g. 06... to +2126...)
  let formattedTo = to.trim().replace(/\s+/g, "");
  if (formattedTo.startsWith("0") && !formattedTo.startsWith("00")) {
    formattedTo = "+212" + formattedTo.substring(1);
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const params = new URLSearchParams();
    params.append("To", formattedTo);
    params.append("From", from);
    params.append("Body", body);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur de l'API Twilio");
    }

    logOperation(req.user.name, "Envoi SMS Réel", `SMS envoyé avec succès à ${formattedTo}. Twilio SID : ${data.sid}`);
    return res.json({ success: true, sid: data.sid });
  } catch (err: any) {
    console.error("Erreur Twilio SMS :", err);
    return res.json({
      success: false,
      error: err.message,
      message: `Erreur lors de l'envoi du SMS réel : ${err.message}. Veuillez vérifier l'exactitude de vos paramètres Twilio.`
    });
  }
});

// 9. Backups and Restore (Directeur Exclusif)
app.post("/api/backup", authenticateToken, requireDirector, async (req: any, res) => {
  try {
    let backupData: any = {};
    if (isUsingMySQL && pool) {
      const [classes] = await pool.query("SELECT * FROM classes");
      const [students] = await pool.query("SELECT * FROM students");
      const [users] = await pool.query("SELECT * FROM users");
      const [attendance] = await pool.query("SELECT * FROM attendance");
      const [justifications] = await pool.query("SELECT * FROM justifications");
      const [settings] = await pool.query("SELECT * FROM settings");
      const [notifications] = await pool.query("SELECT * FROM notifications");
      const [events] = await pool.query("SELECT * FROM events");
      const [reports] = await pool.query("SELECT * FROM reports");
      
      backupData = {
        classes,
        students,
        users,
        attendance,
        justifications,
        settings: settings[0] || INITIAL_SETTINGS,
        notifications,
        events,
        reports
      };
    } else {
      backupData = localDb;
    }

    // Save automated backup file to backups directory
    const backupDir = path.join(process.cwd(), "backups");
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFileName = `gsgf_backup_${timestamp}.json`;
    fs.writeFileSync(path.join(backupDir, backupFileName), JSON.stringify(backupData, null, 2), "utf-8");

    logOperation(req.user.name, "Sauvegarde Base", `Sauvegarde créée avec succès : ${backupFileName}`);
    res.json({ success: true, backup: backupData, fileName: backupFileName });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/restore", authenticateToken, requireDirector, async (req: any, res) => {
  const backupData = req.body;
  if (!backupData || !backupData.classes || !backupData.students) {
    return res.status(400).json({ error: "Fichier de sauvegarde invalide ou incomplet." });
  }

  try {
    if (isUsingMySQL && pool) {
      // Clear current database contents with safety order
      await pool.query("SET FOREIGN_KEY_CHECKS = 0");
      await pool.query("TRUNCATE TABLE justifications");
      await pool.query("TRUNCATE TABLE attendance");
      await pool.query("TRUNCATE TABLE students");
      await pool.query("TRUNCATE TABLE classes");
      await pool.query("TRUNCATE TABLE users");
      await pool.query("TRUNCATE TABLE settings");
      await pool.query("TRUNCATE TABLE notifications");
      await pool.query("TRUNCATE TABLE events");
      await pool.query("TRUNCATE TABLE reports");
      await pool.query("SET FOREIGN_KEY_CHECKS = 1");

      // Insert restore rows one by one
      for (const cl of backupData.classes) {
        await pool.query("INSERT INTO classes (classId, className, schoolLevel, studentCount, createdAt) VALUES (?, ?, ?, ?, ?)", [cl.classId, cl.className, cl.schoolLevel, cl.studentCount, cl.createdAt]);
      }
      for (const st of backupData.students) {
        await pool.query("INSERT INTO students (studentId, firstName, lastName, photo, gender, birthDate, parentName, parentPhone, parentEmail, address, schoolLevel, className, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [st.studentId, st.firstName, st.lastName, st.photo || "", st.gender, st.birthDate, st.parentName, st.parentPhone, st.parentEmail || "", st.address || "", st.schoolLevel, st.className, st.createdAt]);
      }
      for (const u of backupData.users) {
        await pool.query("INSERT INTO users (userId, fullName, email, passwordHash, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)", [u.userId, u.fullName, u.email, u.passwordHash, u.role, u.createdAt]);
      }
      for (const att of backupData.attendance) {
        await pool.query("INSERT INTO attendance (attendanceId, studentId, studentName, className, schoolLevel, date, status, justification, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [att.attendanceId, att.studentId, att.studentName, att.className, att.schoolLevel, att.date, att.status, att.justification || "", att.createdBy, att.createdAt]);
      }
      for (const j of backupData.justifications || []) {
        await pool.query("INSERT INTO justifications (justificationId, studentId, fileUrl, uploadDate) VALUES (?, ?, ?, ?)", [j.justificationId, j.studentId, j.fileUrl, j.uploadDate]);
      }
      if (backupData.settings) {
        const setts = backupData.settings;
        await pool.query("INSERT INTO settings (id, schoolName, logo, phone, email, address, academicYear) VALUES ('schoolwide', ?, ?, ?, ?, ?, ?)", [setts.schoolName, setts.logo || setts.logoUrl || "", setts.phone, setts.email, setts.address, setts.academicYear]);
      }
      for (const n of backupData.notifications || []) {
        await pool.query("INSERT INTO notifications (notificationId, title, message, date) VALUES (?, ?, ?, ?)", [n.notificationId, n.title, n.message, n.date]);
      }
      for (const e of backupData.events || []) {
        await pool.query("INSERT INTO events (eventId, title, date, type, description) VALUES (?, ?, ?, ?, ?)", [e.eventId, e.title, e.date, e.type, e.description]);
      }
    } else {
      localDb = {
        classes: backupData.classes,
        students: backupData.students,
        users: backupData.users || SEED_USERS,
        attendance: backupData.attendance || [],
        justifications: backupData.justifications || [],
        settings: backupData.settings || INITIAL_SETTINGS,
        notifications: backupData.notifications || [],
        events: backupData.events || [],
        reports: backupData.reports || []
      };
      saveFallbackDb();
    }

    logOperation("Direction/Admin", "Restauration Base", "Restauration complète de la base de données effectuée.");
    
    // Broadcast all updates to clients
    broadcastUpdate("classes");
    broadcastUpdate("students");
    broadcastUpdate("attendance");
    broadcastUpdate("settings");
    broadcastUpdate("notifications");
    broadcastUpdate("events");
    broadcastUpdate("justifications");

    res.json({ success: true, message: "Restauration de la base effectuée avec succès !" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Setup automated daily backup schedule (24 hours)
setInterval(async () => {
  try {
    console.log("[SCHEDULER] Lancement de la sauvegarde automatique quotidienne...");
    let backupData: any = {};
    if (isUsingMySQL && pool) {
      const [classes] = await pool.query("SELECT * FROM classes");
      const [students] = await pool.query("SELECT * FROM students");
      const [users] = await pool.query("SELECT * FROM users");
      const [attendance] = await pool.query("SELECT * FROM attendance");
      const [justifications] = await pool.query("SELECT * FROM justifications");
      const [settings] = await pool.query("SELECT * FROM settings");
      const [notifications] = await pool.query("SELECT * FROM notifications");
      const [events] = await pool.query("SELECT * FROM events");
      
      backupData = { classes, students, users, attendance, justifications, settings: settings[0] || INITIAL_SETTINGS, notifications, events };
    } else {
      backupData = localDb;
    }
    const backupDir = path.join(process.cwd(), "backups");
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    fs.writeFileSync(path.join(backupDir, "gsgf_auto_backup_daily.json"), JSON.stringify(backupData, null, 2), "utf-8");
    console.log("[SCHEDULER] Sauvegarde automatique quotidienne terminée avec succès.");
  } catch (err) {
    console.error("[SCHEDULER] Échec de la sauvegarde automatique quotidienne :", err);
  }
}, 24 * 60 * 60 * 1000); // Once every 24 hours

// -----------------------------------------------------------------------------
// VITE OR STATIC FILE HANDLER ROUTING
// -----------------------------------------------------------------------------

async function startServer() {
  await initMySQL();

  const distPath = path.join(process.cwd(), "dist");
  const hasDist = fs.existsSync(path.join(distPath, "index.html"));
  const isProduction = process.env.NODE_ENV === "production" || (hasDist && process.env.NODE_ENV !== "development");

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const expressServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Serveur local d'assiduité démarré sur http://0.0.0.0:${PORT}`);
    console.log(`Accessible sur votre réseau local (LAN) via l'IP : http://${config.server_ip}:${PORT}`);
  });

  // Setup WebSocket Server bound to the same port
  const wss = new WebSocketServer({ noServer: true });

  expressServer.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
    if (pathname === "/ws") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on("connection", (ws: WebSocket) => {
    activeClients.add(ws);
    console.log(`Nouveau client connecté par WebSocket (Total: ${activeClients.size})`);
    
    ws.on("close", () => {
      activeClients.delete(ws);
      console.log(`Client déconnecté (Total: ${activeClients.size})`);
    });
  });
}

startServer();
