export const translations = {
  en: {
    // Navigation
    home: 'Home',
    medications: 'Medications',
    medicalTests: 'Medical Tests',
    familyDashboard: 'Family Dashboard',
    achievements: 'Achievements',
    reportsAnalytics: 'Reports & Analytics',
    healthTracking: 'Health Tracking',
    doctorConsultations: 'Doctor Consultations',
    
    // Home Page
    mediAlert: 'MediAlert',
    smartCompanion: 'Your smart medicine companion',
    scan: 'Scan',
    addManually: 'Add Manually',
    days: 'days',
    keepGoing: 'Keep going!',
    startToday: 'Start today!',
    best: 'Best',
    total: 'Total',
    current: 'Current',
    next: 'Next',
    
    // Stats
    expired: 'Expired',
    expiring: 'Expiring',
    lowStock: 'Low Stock',
    totalMeds: 'Total',
    
    // Achievements
    recentAchievements: 'Recent Achievements',
    viewAll: 'View All',
    
    // Schedule
    todaysSchedule: "Today's Schedule",
    noMedsScheduled: 'No medicines scheduled for today',
    
    // Quick Actions
    quickActions: 'Quick Actions',
    viewMedicines: 'View Medicines',
    manageCollection: 'Manage collection',
    family: 'Family',
    manageCaregivers: 'Manage caregivers',
    tests: 'Tests',
    scheduleTrack: 'Schedule & track',
    addViaCamera: 'Add via camera',
    
    // AI Assistant
    aiHealthAssistant: 'AI Health Assistant',
    askMeAnything: 'Ask me anything...',
    hiAskMe: 'Hi! Ask me about your health, medications, or wellness goals.',
    
    // Common
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    upload: 'Upload',
  },
  hi: {
    // Navigation
    home: 'होम',
    medications: 'दवाइयाँ',
    medicalTests: 'मेडिकल टेस्ट',
    familyDashboard: 'परिवार डैशबोर्ड',
    achievements: 'उपलब्धियाँ',
    reportsAnalytics: 'रिपोर्ट और विश्लेषण',
    healthTracking: 'स्वास्थ्य ट्रैकिंग',
    doctorConsultations: 'डॉक्टर परामर्श',
    
    // Home Page
    mediAlert: 'मेडीअलर्ट',
    smartCompanion: 'आपका स्मार्ट दवा साथी',
    scan: 'स्कैन',
    addManually: 'मैन्युअली जोड़ें',
    days: 'दिन',
    keepGoing: 'जारी रखें!',
    startToday: 'आज शुरू करें!',
    best: 'सर्वश्रेष्ठ',
    total: 'कुल',
    current: 'वर्तमान',
    next: 'अगला',
    
    // Stats
    expired: 'समाप्त',
    expiring: 'समाप्त हो रहा',
    lowStock: 'कम स्टॉक',
    totalMeds: 'कुल',
    
    // Achievements
    recentAchievements: 'हालिया उपलब्धियाँ',
    viewAll: 'सभी देखें',
    
    // Schedule
    todaysSchedule: 'आज का कार्यक्रम',
    noMedsScheduled: 'आज के लिए कोई दवा निर्धारित नहीं',
    
    // Quick Actions
    quickActions: 'त्वरित कार्य',
    viewMedicines: 'दवाइयाँ देखें',
    manageCollection: 'संग्रह प्रबंधित करें',
    family: 'परिवार',
    manageCaregivers: 'देखभालकर्ता प्रबंधित करें',
    tests: 'टेस्ट',
    scheduleTrack: 'शेड्यूल और ट्रैक',
    addViaCamera: 'कैमरे से जोड़ें',
    
    // AI Assistant
    aiHealthAssistant: 'एआई स्वास्थ्य सहायक',
    askMeAnything: 'मुझसे कुछ भी पूछें...',
    hiAskMe: 'नमस्ते! मुझसे अपने स्वास्थ्य, दवाओं या कल्याण लक्ष्यों के बारे में पूछें।',
    
    // Common
    cancel: 'रद्द करें',
    save: 'सेव करें',
    delete: 'हटाएं',
    edit: 'संपादित करें',
    add: 'जोड़ें',
    upload: 'अपलोड करें',
  }
};

export const getTranslation = (key, lang = 'en') => {
  return translations[lang]?.[key] || translations.en[key] || key;
};

export const useTranslation = () => {
  const lang = localStorage.getItem('language') || 'en';
  return {
    t: (key) => getTranslation(key, lang),
    lang
  };
};