/**
 * Spécification des types d'entités pour le Groupe Scolaire Générations Futures (GSGF)
 */

export enum Role {
  DIRECTEUR = "DIRECTEUR",
  RESPONSABLE = "RESPONSABLE",
  ENSEIGNANT = "ENSEIGNANT",
  SURVEILLANT = "SURVEILLANT",
  // Aliases for compatibility
  ADMINISTRATEUR = "DIRECTEUR",
}

export enum SchoolLevel {
  MATERNELLE = "Préscolaire",
  PRIMAIRE = "Primaire",
  COLLEGE = "Collège",
  LYCEE = "Lycée",
  TOUS = "Tous",
  // Aliases
  PRESCOLAIRE = "Préscolaire",
  ALL = "Tous",
}

export function normalizeRole(role?: string | null): string {
  if (!role) return "";
  const r = role.trim().toUpperCase();
  if (r === "DIRECTEUR" || r === "ADMINISTRATEUR") return "DIRECTEUR";
  if (r === "RESPONSABLE") return "RESPONSABLE";
  if (r === "ENSEIGNANT") return "ENSEIGNANT";
  if (r === "SURVEILLANT") return "SURVEILLANT";
  return r;
}

export function normalizeLevel(level?: string | null): string {
  if (!level) return "";
  const l = level.trim().toUpperCase();
  if (l === "TOUS" || l === "ALL") return "ALL";
  if (l.includes("MATERNEL") || l.includes("PRESCOL") || l.includes("PRÉSCOLAIRE")) return "MATERNELLE";
  if (l.includes("PRIMAI") || l === "PRIMARY") return "PRIMAIRE";
  if (l.includes("COLLEG") || l.includes("COLLÈGE") || l === "MIDDLE_SCHOOL") return "COLLEGE";
  if (l.includes("LYCE") || l.includes("LYCÉE") || l === "HIGH_SCHOOL") return "LYCEE";
  return l;
}

export function isLevelAllowed(userRole?: string | null, userLevel?: string | null, targetLevel?: string | null): boolean {
  const normRole = normalizeRole(userRole);
  if (normRole === "DIRECTEUR") return true;
  const uLevel = normalizeLevel(userLevel);
  if (uLevel === "ALL") return true;
  if (!targetLevel) return true;
  const tLevel = normalizeLevel(targetLevel);
  return uLevel === tLevel;
}

export function formatLevelName(level?: string | null): string {
  const norm = normalizeLevel(level);
  switch (norm) {
    case "MATERNELLE": return "Maternelle";
    case "PRIMAIRE": return "Primaire";
    case "COLLEGE": return "Collège";
    case "LYCEE": return "Lycée";
    case "ALL": return "Tous les établissements";
    default: return level || "Tous";
  }
}

export enum AttendanceStatus {
  PRESENT = "Présent",
  ABSENT = "Absent",
  RETARD = "Retard",
  JUSTIFIED = "Absence justifiée",
  UNJUSTIFIED = "Absence non justifiée",
  NOT_RECORDED = "Non saisi",
}

export const TEACHER_SUBJECTS = [
  "Français",
  "Mathématiques",
  "Arabe",
  "Informatique",
  "Anglais",
  "Arts plastiques",
  "Coran (Quran)",
  "Théâtre",
  "Musique",
  "Physique-Chimie",
  "Autre"
] as const;

export interface User {
  id?: string;
  userId: string;
  name?: string;
  fullName: string;
  email: string;
  passwordHash?: string;
  role: Role | string;
  schoolLevel: SchoolLevel | string;
  subject?: string; // Matière enseignée (ex: Français, Mathématiques, Physique-Chimie...)
  assignedClasses?: string[]; // Classes attribuées à l'enseignant
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Student {
  studentId: string;
  firstName: string;
  lastName: string;
  photo: string; // Base64 ou URL de l'image
  gender: "M" | "F";
  birthDate: string; // YYYY-MM-DD
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  address?: string;
  schoolLevel: SchoolLevel | string;
  className: string;
  createdAt: string;
}

export interface Class {
  classId: string;
  className: string;
  schoolLevel: SchoolLevel | string;
  studentCount: number;
  createdAt: string;
}

export interface Attendance {
  attendanceId: string;
  studentId: string;
  studentName: string;
  className: string;
  schoolLevel: SchoolLevel | string;
  date: string; // YYYY-MM-DD
  session?: number; // Séance de 1 à 8 (séance 1 par défaut pour l'antériorité)
  status: AttendanceStatus | string;
  justification?: string;
  isJustified?: boolean; // Indicateur d'absence justifiée
  createdBy: string; // Nom de l'utilisateur ayant fait l'appel
  createdAt: string; // Timestamp
}

export interface Report {
  reportId: string;
  reportType: "Journalier" | "Hebdomadaire" | "Mensuel" | "Annuel" | string;
  generatedDate: string;
  generatedBy: string;
  className?: string;
  schoolLevel?: string;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  justifiedCount: number;
}

export interface Setting {
  schoolName: string;
  logoUrl?: string;
  phone: string;
  email: string;
  address: string;
  academicYear: string;
  darkMode?: boolean;
  automaticAlerts?: boolean;
  absenceAlertThreshold?: number; // Seuil d'absences avant alerte (ex: 3)
}

export interface Notification {
  notificationId: string;
  title: string;
  message: string;
  date: string;
  sentToEmail?: string;
  type?: "email" | "sms" | "system";
}

export interface Justification {
  justificationId: string;
  studentId: string;
  date?: string; // Date de l'absence précise
  session?: number; // Séance précise (1 à 8)
  attendanceId?: string; // ID direct de la fiche d'absence
  fileUrl: string; // Document base64 ou URL de fichier
  fileName?: string;
  uploadDate: string;
}

export interface SchoolEvent {
  eventId: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: "holiday" | "exam" | "event" | "deadline";
  description: string;
}
