# 📅 Gestion des Congés - Application Équipe

Application web complète pour gérer les congés de toute votre équipe, fonctionnant directement dans le navigateur.

## ✨ Fonctionnalités

### 🎯 Gestion complète des congés
- ✅ Ajout, modification et suppression des congés
- ✅ Filtres avancés (statut, service, recherche)
- ✅ Calendrier visuel des congés
- ✅ Graphiques statistiques
- ✅ Export/Import des données (CSV, JSON)
- ✅ Synchronisation GitHub optionnelle

### 🔒 Sécurité & Confidentialité
- **Aucun serveur requis** - Tout fonctionne localement
- **Aucune donnée externe** - Tout reste dans votre navigateur
- **Sauvegarde locale automatique**
- **Export manuel** pour backup

### 👥 Collaboration
- **Accessible à toute l'équipe** (hébergement web)
- **Interface intuitive** - Pas de formation nécessaire
- **Données partageables** via export/import

## 🚀 Déploiement Rapide

### Option 1 : GitHub Pages (Recommandé)
1. **Forkez ce dépôt** sur votre compte GitHub
2. **Activez GitHub Pages** dans les paramètres
3. **Accédez à** `https://votre-username.github.io/conges-github/`

### Option 2 : Serveur interne
1. **Téléchargez les 3 fichiers** (index.html, style.css, script.js)
2. **Placez-les** sur votre serveur web/intranet
3. **Partagez le lien** avec votre équipe

### Option 3 : Directement depuis le fichier
1. **Double-cliquez** sur `index.html`
2. **Utilisez Chrome/Firefox** (nécessite des autorisations)

## 📖 Guide d'utilisation

### 1. Ajouter un congé
- Cliquez sur **"Nouveau congé"**
- Remplissez le formulaire
- Cliquez sur **"Enregistrer"**

### 2. Modifier/Supprimer
- Dans le tableau, cliquez sur les boutons d'action
- **✏️** pour modifier
- **🗑️** pour supprimer (avec confirmation)

### 3. Filtrer les données
- Utilisez les menus déroulants en haut
- **Statut** : En attente/Validé/Refusé
- **Service** : Filtre par département
- **Recherche** : Recherche texte

### 4. Sauvegarde des données
- **Automatique** : Les données sont sauvegardées localement
- **Manuelle** : Cliquez sur **"Sauvegarder"**
- **Export** : Formats CSV et JSON disponibles
- **GitHub** : Optionnel pour backup cloud

## 🔧 Configuration avancée

### Services personnalisés
Modifiez `script.js` ligne ~50 :
```javascript
const SERVICES = ['Marketing', 'IT', 'Finance', 'RH', 'Commercial', 'Production', 'Autre'];

## 🔄 Synchronisation GitHub

### Pour créer une base de données partagée :

1. **Créez un fichier `conges.json`** dans le dossier `data/` de votre repo GitHub
2. **Structure du fichier** :
```json
[
  {
    "id": 1,
    "employe": "Jean Dupont",
    "service": "IT",
    "type": "Congés payés",
    "dateDebut": "2024-01-15",
    "dateFin": "2024-01-19",
    "status": "approved",
    "manager": "Marie Martin",
    "commentaire": "Congés approuvés",
    "created_at": "2024-01-01T10:00:00.000Z",
    "updated_at": "2024-01-01T10:00:00.000Z"
  }
]