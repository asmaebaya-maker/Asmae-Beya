/**
 * Spécification des types d'entités pour le Groupe Scolaire Générations Futures (GSGF)
 */

export enum Role {
  DIRECTEUR = "Directeur",
  ADMINISTRATEUR = "Administrateur",
  ENSEIGNANT = "Enseignant",
  SURVEILLANT = "Surveillant",
}

export enum SchoolLevel {
  PRESCOLAIRE = "Préscolaire",
  PRIMAIRE = "Primaire",
  COLLEGE = "Collège",
  LYCEE = "Lycée",
}

export enum AttendanceStatus {
  PRESENT = "Présent",
  ABSENT = "Absent",
  RETARD = "Retard",
  JUSTIFIED = "Absence justifiée",
  UNJUSTIFIED = "Absence non justifiée",
}

export interface User {
  userId: string;
  fullName: string;
  email: string;
  role: Role | string;
  createdAt: string;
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
  status: AttendanceStatus | string;
  justification?: string;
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
