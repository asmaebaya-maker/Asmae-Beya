import type { Student, Class, SchoolLevel as SchoolLevelType, Attendance, AttendanceStatus as AttendanceStatusType, Setting, Notification, SchoolEvent } from "./types.ts";

const SchoolLevel = {
  PRESCOLAIRE: "Préscolaire" as unknown as SchoolLevelType,
  PRIMAIRE: "Primaire" as unknown as SchoolLevelType,
  COLLEGE: "Collège" as unknown as SchoolLevelType,
  LYCEE: "Lycée" as unknown as SchoolLevelType,
  MATERNELLE: "Préscolaire" as unknown as SchoolLevelType,
  TOUS: "Tous" as unknown as SchoolLevelType,
  ALL: "Tous" as unknown as SchoolLevelType,
};

const AttendanceStatus = {
  PRESENT: "Présent" as unknown as AttendanceStatusType,
  ABSENT: "Absent" as unknown as AttendanceStatusType,
  RETARD: "Retard" as unknown as AttendanceStatusType,
  JUSTIFIED: "Absence justifiée" as unknown as AttendanceStatusType,
  UNJUSTIFIED: "Absence non justifiée" as unknown as AttendanceStatusType,
  NOT_RECORDED: "Non saisi" as unknown as AttendanceStatusType,
};

export const INITIAL_SETTINGS: Setting = {
  schoolName: "Groupe Scolaire Générations Futures (GSGF)",
  logoUrl: "/logo.jpg",
  phone: "+212 522-456789",
  email: "contact@generationsfutures.ma",
  address: "Quartier Oasis, Casablanca, Maroc",
  academicYear: "2026 / 2027",
  darkMode: false,
  automaticAlerts: true,
  absenceAlertThreshold: 3,
};

export const INITIAL_CLASSES: Class[] = [
  { classId: "c1", className: "Grande Section A", schoolLevel: SchoolLevel.PRESCOLAIRE, studentCount: 2, createdAt: "2025-09-01T08:00:00Z" },
  { classId: "c2", className: "CP - Cactus", schoolLevel: SchoolLevel.PRIMAIRE, studentCount: 4, createdAt: "2025-09-01T08:00:00Z" },
  { classId: "c3", className: "CM2 - Étoiles", schoolLevel: SchoolLevel.PRIMAIRE, studentCount: 3, createdAt: "2025-09-01T08:00:00Z" },
  { classId: "c4", className: "6ème - Atlas", schoolLevel: SchoolLevel.COLLEGE, studentCount: 3, createdAt: "2025-09-01T08:00:00Z" },
  { classId: "c5", className: "3ème - Majorelle", schoolLevel: SchoolLevel.COLLEGE, studentCount: 2, createdAt: "2025-09-01T08:00:00Z" },
  { classId: "c6", className: "2ème Bacc Sci-Math", schoolLevel: SchoolLevel.LYCEE, studentCount: 3, createdAt: "2025-09-01T08:00:00Z" },
];

export const INITIAL_STUDENTS: Student[] = [
  {
    studentId: "s1",
    firstName: "Yassine",
    lastName: "El Mansouri",
    photo: "",
    gender: "M",
    birthDate: "2018-04-12",
    parentName: "Kamil El Mansouri",
    parentPhone: "+212 661-123456",
    parentEmail: "kamil.mansouri@gmail.com",
    address: "Bd Ghandi, Rés. Al Yasmin, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CP - Cactus",
    createdAt: "2025-09-05T09:12:00Z",
  },
  {
    studentId: "s2",
    firstName: "Amina",
    lastName: "Bennani",
    photo: "",
    gender: "F",
    birthDate: "2018-08-25",
    parentName: "Siham Bennani",
    parentPhone: "+212 662-987654",
    parentEmail: "siham.bennani@yahoo.fr",
    address: "Anfa Supérieur, Villa 14, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CP - Cactus",
    createdAt: "2025-09-05T09:15:00Z",
  },
  {
    studentId: "s3",
    firstName: "Sami",
    lastName: "Alami",
    photo: "",
    gender: "M",
    birthDate: "2018-01-30",
    parentName: "Amine Alami",
    parentPhone: "+212 663-456123",
    parentEmail: "alami.amine@outlook.com",
    address: "Maârif, Rue Jura, Appt 5, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CP - Cactus",
    createdAt: "2025-09-06T10:00:00Z",
  },
  {
    studentId: "s4",
    firstName: "Sofia",
    lastName: "Chraibi",
    photo: "",
    gender: "F",
    birthDate: "2018-11-05",
    parentName: "Hicham Chraibi",
    parentPhone: "+212 664-789012",
    parentEmail: "h.chraibi@cih.ma",
    address: "Bourgogne, Résidence des Fleurs, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CP - Cactus",
    createdAt: "2025-09-06T10:05:00Z",
  },
  {
    studentId: "s5",
    firstName: "Omar",
    lastName: "Filali",
    photo: "",
    gender: "M",
    birthDate: "2013-05-18",
    parentName: "Driss Filali",
    parentPhone: "+212 665-246810",
    parentEmail: "driss.filali@gmail.com",
    address: "Oulfa, Cité El Azhar, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CM2 - Étoiles",
    createdAt: "2025-09-05T10:11:00Z",
  },
  {
    studentId: "s6",
    firstName: "Kenza",
    lastName: "Tazi",
    photo: "",
    gender: "F",
    birthDate: "2013-09-22",
    parentName: "Mariam Tazi",
    parentPhone: "+212 666-135791",
    parentEmail: "m.tazi@one.org.ma",
    address: "CIL, Rue des Papillons, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CM2 - Étoiles",
    createdAt: "2025-09-05T10:14:00Z",
  },
  {
    studentId: "s7",
    firstName: "Mehdi",
    lastName: "Sadiki",
    photo: "",
    gender: "M",
    birthDate: "2013-02-14",
    parentName: "Nadia Sadiki",
    parentPhone: "+212 667-990011",
    parentEmail: "nadia.sadiki@gmail.com",
    address: "Hay Moulay Abdellah, Casablanca",
    schoolLevel: SchoolLevel.PRIMAIRE,
    className: "CM2 - Étoiles",
    createdAt: "2025-09-05T10:18:00Z",
  },
  {
    studentId: "s8",
    firstName: "Layla",
    lastName: "Jouahri",
    photo: "",
    gender: "F",
    birthDate: "2012-07-08",
    parentName: "Abdelilah Jouahri",
    parentPhone: "+212 668-334455",
    parentEmail: "ajouahri@finance.gov.ma",
    address: "Polo, Rue des Violettes, Casablanca",
    schoolLevel: SchoolLevel.COLLEGE,
    className: "6ème - Atlas",
    createdAt: "2025-09-02T11:00:00Z",
  },
  {
    studentId: "s9",
    firstName: "Saad",
    lastName: "Bennis",
    photo: "",
    gender: "M",
    birthDate: "2012-10-31",
    parentName: "Youssef Bennis",
    parentPhone: "+212 669-778899",
    parentEmail: "youssef.bennis@gmail.com",
    address: "Longchamps, Résidence El Khalil, Casablanca",
    schoolLevel: SchoolLevel.COLLEGE,
    className: "6ème - Atlas",
    createdAt: "2025-09-02T11:05:00Z",
  },
  {
    studentId: "s10",
    firstName: "Houda",
    lastName: "Kabbaj",
    photo: "",
    gender: "F",
    birthDate: "2012-03-15",
    parentName: "Zineb Kabbaj",
    parentPhone: "+212 670-112233",
    parentEmail: "z.kabbaj@masen.ma",
    address: "Hermitage, Imm 3, Appt 12, Casablanca",
    schoolLevel: SchoolLevel.COLLEGE,
    className: "6ème - Atlas",
    createdAt: "2025-09-02T11:10:00Z",
  },
  {
    studentId: "s11",
    firstName: "Rayan",
    lastName: "Merini",
    photo: "",
    gender: "M",
    birthDate: "2009-06-20",
    parentName: "Tariq Merini",
    parentPhone: "+212 671-556677",
    parentEmail: "t.merini@gmail.com",
    address: "L'Oasis, Allée des Palmiers, Casablanca",
    schoolLevel: SchoolLevel.COLLEGE,
    className: "3ème - Majorelle",
    createdAt: "2025-09-01T09:00:00Z",
  },
  {
    studentId: "s12",
    firstName: "Rita",
    lastName: "Slaoui",
    photo: "",
    gender: "F",
    birthDate: "2009-12-01",
    parentName: "Khalid Slaoui",
    parentPhone: "+212 672-889900",
    parentEmail: "khalid.slaoui@gmail.com",
    address: "California, Villa Les Pins, Casablanca",
    schoolLevel: SchoolLevel.COLLEGE,
    className: "3ème - Majorelle",
    createdAt: "2025-09-01T09:05:00Z",
  },
  {
    studentId: "s13",
    firstName: "Anas",
    lastName: "Bouazza",
    photo: "",
    gender: "M",
    birthDate: "2008-11-14",
    parentName: "Fatima Bouazza",
    parentPhone: "+212 673-445566",
    parentEmail: "fatibou@telecom.ma",
    address: "Belvédère, Bd Émile Zola, Casablanca",
    schoolLevel: SchoolLevel.LYCEE,
    className: "2ème Bacc Sci-Math",
    createdAt: "2025-09-01T09:10:00Z",
  },
  {
    studentId: "s14",
    firstName: "Salma",
    lastName: "Amrani",
    photo: "",
    gender: "F",
    birthDate: "2008-04-05",
    parentName: "Karim Amrani",
    parentPhone: "+212 674-113355",
    parentEmail: "kamrani@gmail.com",
    address: "Ain Diab, Résidence de la Plage, Casablanca",
    schoolLevel: SchoolLevel.LYCEE,
    className: "2ème Bacc Sci-Math",
    createdAt: "2025-09-01T09:15:00Z",
  },
  {
    studentId: "s15",
    firstName: "Farah",
    lastName: "Zahir",
    photo: "",
    gender: "F",
    birthDate: "2008-07-28",
    parentName: "Rachid Zahir",
    parentPhone: "+212 675-224466",
    parentEmail: "r.zahir@gmail.com",
    address: "2 Mars, Rue de Nice, Casablanca",
    schoolLevel: SchoolLevel.LYCEE,
    className: "2ème Bacc Sci-Math",
    createdAt: "2025-09-01T09:18:00Z",
  },
  {
    studentId: "s16",
    firstName: "Fatima Zohra",
    lastName: "El Oufir",
    photo: "",
    gender: "F",
    birthDate: "2021-02-14",
    parentName: "Jaouad El Oufir",
    parentPhone: "+212 676-778811",
    parentEmail: "jaouad.oufir@gmail.com",
    address: "Sidi Maarouf, Rés. Al Mostaqbal, Casablanca",
    schoolLevel: SchoolLevel.PRESCOLAIRE,
    className: "Grande Section A",
    createdAt: "2025-09-07T09:20:00Z",
  },
  {
    studentId: "s17",
    firstName: "Nail",
    lastName: "Berdouzi",
    photo: "",
    gender: "M",
    birthDate: "2021-05-19",
    parentName: "Ghita Berdouzi",
    parentPhone: "+212 677-229988",
    parentEmail: "ghita.berd@hotmail.com",
    address: "Val Fleuri, Rue des Ormes, Casablanca",
    schoolLevel: SchoolLevel.PRESCOLAIRE,
    className: "Grande Section A",
    createdAt: "2025-09-07T09:25:00Z",
  }
];

export const INITIAL_SCHOOL_EVENTS: SchoolEvent[] = [
  { eventId: "e1", title: "Rentrée Scolaire Académique", date: "2026-09-02", type: "event", description: "Rentrée officielle de tous les élèves du Groupe Scolaire Générations Futures." },
  { eventId: "e2", title: "Fête de la Science", date: "2026-10-24", type: "event", description: "Exposition scientifique de fin de premier trimestre élaborée par les élèves du collège et lycée." },
  { eventId: "e3", title: "Examens du Premier Semestre (Bacc)", date: "2026-01-15", type: "exam", description: "Examens blancs du premier semestre pour les classes du lycée." },
  { eventId: "e4", title: "Vacances de Fin d'Année", date: "2026-12-24", type: "holiday", description: "Fermeture pour congés scolaires." },
  { eventId: "e5", title: "Conseil de Classe", date: "2026-02-05", type: "deadline", description: "Saisie des rapports d'absences trimestriels pour le conseil de surveillance." },
  { eventId: "e6", title: "Aïd Al Fitr (Vacances Estimées)", date: "2026-03-20", type: "holiday", description: "Congé religieux de deux jours." },
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    notificationId: "n1",
    title: "Alerte d'absence envoyé au tuteur de Yassine El Mansouri",
    message: "Le tuteur Kamil El Mansouri a été notifié par Email de l'absence non justifiée constatée ce matin au CP.",
    date: "2026-06-15T09:30:00Z",
    sentToEmail: "kamil.mansouri@gmail.com",
    type: "email",
  },
  {
    notificationId: "n2",
    title: "Alerte Retard de Sami Alami",
    message: "Le parent Amine Alami a reçu une alerte SMS pour l'arrivée tardive à la première heure de classe.",
    date: "2026-06-15T08:15:00Z",
    sentToEmail: "alami.amine@outlook.com",
    type: "sms",
  },
  {
    notificationId: "n3",
    title: "Envoi Bulletin Mensuel Généré",
    message: "Le Directeur a validé la transmission des rapports statistiques d'assiduité du mois écoulé aux tuteurs administratifs.",
    date: "2026-06-12T17:00:00Z",
    type: "system",
  }
];

// Helper to generate typical daily attendance history for past week to build awesome stats instantly
export function generateSeedAttendance(): Attendance[] {
  const list: Attendance[] = [];
  const statuses = [
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.PRESENT,
    AttendanceStatus.ABSENT,
    AttendanceStatus.RETARD,
    AttendanceStatus.JUSTIFIED
  ];

  const currentDateStr = new Date().toISOString().split('T')[0]; // Current local day
  
  // Let's seed for 5 days of school
  for (let i = 0; i < 5; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    // Ignore Sunday & Saturday
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    
    const dayStr = d.toISOString().split('T')[0];
    
    INITIAL_STUDENTS.forEach((student, idx) => {
      // Deterministic pseudo-random status
      const statusIdx = (idx + i * 3) % statuses.length;
      let status = statuses[statusIdx];
      let justification = "";
      
      // Let's enforce that if we are looking at the current day, we make a realistic distribution
      if (i === 0) {
        if (idx === 1 || idx === 3) status = AttendanceStatus.PRESENT;
        else if (idx === 2) {
          status = AttendanceStatus.RETARD;
          justification = "En retard de 10 min - Panne de réveil";
        }
        else if (idx === 5) {
          status = AttendanceStatus.JUSTIFIED;
          justification = "Certificat médical grippe déposé";
        }
        else if (idx === 7) {
          status = AttendanceStatus.ABSENT;
        }
      }

      const attendanceId = `att_seed_${dayStr}_s1_${student.studentId}`;
      list.push({
        attendanceId,
        studentId: student.studentId,
        studentName: `${student.firstName} ${student.lastName}`,
        className: student.className,
        schoolLevel: student.schoolLevel,
        date: dayStr,
        session: 1,
        status,
        justification,
        isJustified: status === AttendanceStatus.JUSTIFIED,
        createdBy: "M. El Alami (Enseignant)",
        createdAt: `${dayStr}T08:15:00Z`,
      });
    });
  }

  return list;
}
