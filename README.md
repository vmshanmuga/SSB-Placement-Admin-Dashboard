# SSB Admin Placement Dashboard - Clean Start

This folder contains only the essential files from the original project:

## 📁 Backend
- `backend/Code.js` - Complete Google Apps Script backend with real API endpoints

## 🔐 Authentication & Firebase
- `src/lib/firebase.ts` - Firebase configuration and initialization
- `src/lib/auth.ts` - Authentication logic with @scaler.com domain restriction

## 🖥️ Frontend
- `src/components/Login.tsx` - Complete login page component

## 🎯 What's Configured

### Backend Features:
- ✅ Google Sheets integration (3 subsheets: Companies, Student View, Access)
- ✅ Real-time data processing
- ✅ 8 API endpoints: test, snapshot, students, companies, studentDetail, companyDetail, getAccessInfo, sync
- ✅ Firebase sync capabilities

### Authentication:
- ✅ Firebase Auth with Google provider
- ✅ Domain restriction to @scaler.com
- ✅ Access sheet validation (Email, Name, Role columns)
- ✅ Dark theme login page with glassmorphism design

### Backend URL:
```
https://script.google.com/macros/s/AKfycbwo2kTMrKS0zJuLsyAoe6Hs-rfpgJXV0U34mGq-U5LwMXS2J44lbYD-umA_yk7iUkx2/exec
```

### Google Spreadsheet ID:
```
12WJj4BprOfOIcky966OB07fQ0cOGfHyPfql8JoopORA
```

## 🚀 Ready to Build
You can now create a fresh React project and use these files as your foundation!