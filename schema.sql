-- =============================================================================
-- BASE DE DONNÉES GSGF - GROUPE SCOLAIRE GÉNÉRATIONS FUTURES
-- SCRIPT DE CRÉATION ET D'INITIALISATION DU SYSTÈME D'ASSIDUITÉ (MYSQL LAN)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `gsgf_assiduite` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `gsgf_assiduite`;

-- -----------------------------------------------------------------------------
-- 1. TABLE : classes
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `classes` (
  `classId` VARCHAR(50) NOT NULL,
  `className` VARCHAR(100) NOT NULL UNIQUE,
  `schoolLevel` VARCHAR(50) NOT NULL,
  `studentCount` INT DEFAULT 0,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`classId`),
  INDEX `idx_class_name` (`className`),
  INDEX `idx_class_level` (`schoolLevel`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 2. TABLE : students
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `students` (
  `studentId` VARCHAR(50) NOT NULL,
  `firstName` VARCHAR(100) NOT NULL,
  `lastName` VARCHAR(100) NOT NULL,
  `photo` LONGTEXT NULL,
  `gender` VARCHAR(10) NOT NULL,
  `birthDate` VARCHAR(50) NOT NULL,
  `parentName` VARCHAR(150) NOT NULL,
  `parentPhone` VARCHAR(50) NOT NULL,
  `parentEmail` VARCHAR(100) NULL,
  `address` VARCHAR(255) NULL,
  `schoolLevel` VARCHAR(50) NOT NULL,
  `className` VARCHAR(100) NOT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`studentId`),
  INDEX `idx_student_class` (`className`),
  CONSTRAINT `fk_student_class` FOREIGN KEY (`className`) REFERENCES `classes` (`className`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 3. TABLE : users (Authentification et rôles)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `userId` VARCHAR(50) NOT NULL,
  `fullName` VARCHAR(150) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `passwordHash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NOT NULL,
  `schoolLevel` VARCHAR(50) NOT NULL DEFAULT 'ALL',
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`userId`),
  INDEX `idx_user_email` (`email`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 4. TABLE : attendance (Fiches de présence)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `attendance` (
  `attendanceId` VARCHAR(50) NOT NULL,
  `studentId` VARCHAR(50) NOT NULL,
  `studentName` VARCHAR(200) NOT NULL,
  `className` VARCHAR(100) NOT NULL,
  `schoolLevel` VARCHAR(50) NOT NULL,
  `date` VARCHAR(50) NOT NULL,
  `session` INT DEFAULT 1,
  `status` VARCHAR(50) NOT NULL,
  `justification` VARCHAR(255) NULL,
  `createdBy` VARCHAR(150) NOT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`attendanceId`),
  INDEX `idx_attendance_date` (`date`),
  INDEX `idx_attendance_student` (`studentId`),
  INDEX `idx_attendance_session` (`session`),
  INDEX `idx_attendance_class` (`className`),
  UNIQUE KEY `uniq_student_date_session` (`studentId`, `date`, `session`),
  CONSTRAINT `fk_attendance_student` FOREIGN KEY (`studentId`) REFERENCES `students` (`studentId`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 5. TABLE : justifications (Certificats ou motifs médicaux)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `justifications` (
  `justificationId` VARCHAR(50) NOT NULL,
  `studentId` VARCHAR(50) NOT NULL,
  `date` VARCHAR(50) NULL,
  `session` INT DEFAULT 1,
  `attendanceId` VARCHAR(50) NULL,
  `fileUrl` LONGTEXT NOT NULL,
  `uploadDate` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`justificationId`),
  INDEX `idx_justification_student` (`studentId`),
  CONSTRAINT `fk_justification_student` FOREIGN KEY (`studentId`) REFERENCES `students` (`studentId`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 6. TABLE : settings (Configuration globale de l'école)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `settings` (
  `id` VARCHAR(50) NOT NULL DEFAULT 'schoolwide',
  `schoolName` VARCHAR(150) NOT NULL,
  `logo` LONGTEXT NULL,
  `phone` VARCHAR(50) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `address` VARCHAR(255) NOT NULL,
  `academicYear` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 7. TABLE : notifications (Alertes et messages SMS/Email simulés)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
  `notificationId` VARCHAR(50) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notificationId`),
  INDEX `idx_notification_date` (`date`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 8. TABLE : events (Événements de l'emploi du temps ou du calendrier scolaire)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `events` (
  `eventId` VARCHAR(50) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `date` VARCHAR(50) NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `description` TEXT NULL,
  PRIMARY KEY (`eventId`)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 9. TABLE : reports (Rapports exportés ou imprimés pour archivage)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reports` (
  `reportId` VARCHAR(50) NOT NULL,
  `reportType` VARCHAR(50) NOT NULL,
  `generatedDate` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `generatedBy` VARCHAR(150) NOT NULL,
  PRIMARY KEY (`reportId`)
) ENGINE=InnoDB;

-- =============================================================================
-- INSTRUCTIONS DE SEEDING DES UTILISATEURS INITIALES (GÉNÉRÉ PAR LE SERVEUR)
-- Mots de passe hashés : Gsgf2026! -> SHA256 '81ba863e414c5b3bb9024f94bf76e19195d24ff96f8c7b6ff0c201734dfd2360'
-- =============================================================================
INSERT INTO `users` (`userId`, `fullName`, `email`, `passwordHash`, `role`) VALUES
('user-dir', 'Mohammed EL KHOUAJA', 'mohammed.elkhouaja@gmail.com', '81ba863e414c5b3bb9024f94bf76e19195d24ff96f8c7b6ff0c201734dfd2360', 'Directeur'),
('user-admin', 'Sami BENNIS', 'sami.bennis@gmail.com', '81ba863e414c5b3bb9024f94bf76e19195d24ff96f8c7b6ff0c201734dfd2360', 'Administrateur'),
('user-prof', 'Prof. Youssef ALAOUI', 'youssef.alaoui@gmail.com', '81ba863e414c5b3bb9024f94bf76e19195d24ff96f8c7b6ff0c201734dfd2360', 'Enseignant'),
('user-surv', 'Amina NACIRI', 'amina.naciri@gmail.com', '81ba863e414c5b3bb9024f94bf76e19195d24ff96f8c7b6ff0c201734dfd2360', 'Surveillant')
ON DUPLICATE KEY UPDATE `fullName`=VALUES(`fullName`), `role`=VALUES(`role`);
