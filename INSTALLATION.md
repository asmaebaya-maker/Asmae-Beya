# Guide d'Installation et de Déploiement - GSGF LAN (MySQL)

Ce document fournit les instructions détaillées pour configurer le serveur local, installer MySQL, déployer l'application sur le PC serveur d'un établissement scolaire, et connecter les autres ordinateurs (PC clients) via le réseau Ethernet ou Wi-Fi (LAN).

---

## 1. Installation de MySQL Server (Sur le PC Serveur uniquement)

### Sous Windows :
1. Téléchargez le **MySQL Installer** officiel : [https://dev.mysql.com/downloads/installer/](https://dev.mysql.com/downloads/installer/).
2. Choisissez le mode d'installation **"Developer Default"** ou **"Server Only"**.
3. Lors de la configuration du serveur (Type and Networking) :
   - Laissez le port par défaut : `3306`.
   - Cochez **"Open Windows Firewall ports for network access"** (indispensable pour autoriser les autres PC du LAN à se connecter).
4. Définissez le mot de passe de l'administrateur (`root`) : par exemple `YourSecurePassword123!`.
5. Finalisez l'installation et assurez-vous que le service MySQL démarre automatiquement avec Windows.

### Sous Linux (Ubuntu/Debian) :
```bash
sudo apt update
sudo apt install mysql-server -y
sudo mysql_secure_installation
```
Pour autoriser les connexions distantes sous Linux, éditez le fichier de configuration MySQL (généralement `/etc/mysql/mysql.conf.d/mysqld.cnf`) et changez la ligne `bind-address` :
```ini
bind-address = 0.0.0.0
```
Puis redémarrez le service :
```bash
sudo systemctl restart mysql
```

---

## 2. Configuration de l'Application

Le fichier `server_config.json` situé à la racine du projet permet de configurer le serveur local et les accès à MySQL :

```json
{
  "server_ip": "192.168.1.100",
  "port": 3000,
  "mysql_host": "localhost",
  "mysql_port": 3306,
  "mysql_database": "gsgf_assiduite",
  "mysql_user": "root",
  "mysql_password": "YourSecurePassword123!"
}
```

- **server_ip** : Saisissez l'adresse IP locale du PC serveur (ex: `192.168.1.100`).
- **port** : Le port d'écoute de l'application (par défaut `3000`).
- **mysql_host** : L'adresse IP de la base de données (si MySQL est sur le même ordinateur, laissez `localhost` ou `127.0.0.1`).
- **mysql_password** : Le mot de passe configuré lors de l'installation de MySQL.

---

## 3. Déploiement de l'Application sur le PC Serveur

### Prérequis :
Installez **Node.js LTS** (version 18 ou supérieure) disponible sur : [https://nodejs.org/](https://nodejs.org/).

### Étapes de déploiement :
1. Extrayez le code du projet dans un dossier de votre choix (par exemple `C:\GSGF`).
2. Ouvrez une invite de commandes (CMD ou PowerShell) dans ce dossier et exécutez la commande d'installation :
   ```bash
   npm install
   ```
3. Compilez l'application pour la production (compile le client Vite et assemble le serveur CJS en un fichier unique performant) :
   ```bash
   npm run build
   ```
4. Lancez le serveur local :
   ```bash
   npm start
   ```

*Le serveur va démarrer, se connecter à MySQL, exécuter automatiquement le fichier `schema.sql` pour structurer et peupler les tables, puis ouvrir le port d'écoute LAN sur le port `3000`.*

---

## 4. Connexion des autres ordinateurs (PC Clients) au Serveur

Tous les ordinateurs de l'établissement doivent être connectés au même réseau (Ethernet ou Wi-Fi).

### Étape 1 : Récupérer l'adresse IP du Serveur
Sur le PC serveur :
- Ouvrez l'invite de commande et tapez : `ipconfig` (Windows) ou `ifconfig` / `ip a` (Linux).
- Repérez l'adresse IPv4 locale du réseau (ex: `192.168.1.100`).

### Étape 2 : Accéder à l'application depuis les autres PC
Sur n'importe quel ordinateur connecté au même réseau :
1. Ouvrez un navigateur web (Chrome, Edge, Firefox, etc.).
2. Saisissez l'adresse IP du serveur suivie du port `3000` dans la barre d'adresse :
   ```
   http://192.168.1.100:3000
   ```
3. L'application se charge instantanément.

### Étape 3 : Synchronisation en temps réel (WebSocket)
Grâce au mécanisme de WebSocket intégré :
- Lorsqu'une absence est enregistrée par un enseignant dans une classe, le serveur enregistre l'information dans la base MySQL et la diffuse instantanément à tous les autres PC connectés.
- Les écrans de contrôle de la Direction et de la Vie Scolaire se rafraîchissent automatiquement sans recharger la page.

---

## 5. Fonctionnalités Administrateur Avancées

### Sauvegardes et Restaurations :
- **Sauvegarde automatique** : Le serveur effectue une sauvegarde automatisée de l'ensemble de la base de données toutes les 24 heures sous forme de fichier JSON sécurisé stocké dans le dossier `./backups/`.
- **Restauration manuelle** : En cas de sinistre, vous pouvez restaurer une sauvegarde via l'API REST sécurisée de l'application ou l'interface d'administration.

---

## 6. Utilisation Mobile (Android & iPhone) et Compilation APK (Capacitor)

L'application a été entièrement adaptée pour fonctionner de manière fluide et ergonomique sur smartphone (Android et iPhone) ainsi que sur PC :
- **Optimisation Tactile** : Zones de clic de 44px minimum, saisie rapide sans zoom parasite.
- **Barres de Défilement Visibles** : Barres de défilement stylisées turquoise de haute visibilité sous Android, iOS, Windows et Mac.
- **Sécurisation Encoches / Dynamic Island** : Prise en charge native de `env(safe-area-inset-top)` et `env(safe-area-inset-bottom)`.
- **Mode Table & Fiches Mobiles** : Les listes d'élèves basculent automatiquement en fiches tactiles avec boutons de statut larges (Présent, Absent, Retard, Non saisi).

### A. Accès direct depuis un smartphone sur le réseau (Android & iPhone) :
1. Connectez le smartphone au Wi-Fi de l'établissement (même réseau que le PC serveur).
2. Ouvrez Chrome (Android) ou Safari (iPhone).
3. Saisissez l'adresse : `http://<IP_DU_SERVEUR>:3000` (ex: `http://192.168.1.100:3000`).
4. **Sur iPhone (Safari)** : Appuyez sur le bouton *Partager* puis *"Sur l'écran d'accueil"* pour obtenir une application plein écran sans barre d'adresse.
5. **Sur Android (Chrome)** : Appuyez sur les 3 points verticaux puis *"Ajouter à l'écran d'accueil"* ou *"Installer l'application"*.

### B. Compilation en APK Android natif via Capacitor :
Le fichier de configuration `capacitor.config.json` est prêt à l'emploi.

1. Installez les dépendances Capacitor dans le projet :
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   ```
2. Compilez le projet web :
   ```bash
   npm run build
   ```
3. Initialisez et synchronisez la plateforme Android :
   ```bash
   npx cap add android
   npx cap sync
   ```
4. Ouvrez le projet dans Android Studio ou compilez directement l'APK :
   ```bash
   npx cap open android
   # Ou en ligne de commande avec Gradle :
   cd android && ./gradlew assembleDebug
   ```
   L'APK installable se trouvera dans `android/app/build/outputs/apk/debug/app-debug.apk`.

---

*Groupe Scolaire Générations Futures (GSGF) — Système Numérique d'Assiduité et de Suivi local.*
