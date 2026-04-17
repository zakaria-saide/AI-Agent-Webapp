import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Translation files
const resources = {
  en: {
    translation: {
      appName: 'Mowajih',
      emptyState: {
        title1: 'Lost? That’s normal.',
        title2: 'Let’s find your direction together.',
        placeholder: 'Need help with your orientation? Type here...',
      },
      sidebar: {
        newChat: 'New Chat',
        conversations: 'Conversations',
        roadmaps: 'Roadmaps',
        search: 'Search conversations...',
        savedCanvas: 'Saved Canvas',
        noConversations: 'No conversations',
        noCanvas: 'No canvas',
        student: 'Moroccan Student',
        today: 'Today',
        previous: 'Previous 7 Days',
      },
      chat: {
        viewCanvas: 'View Interactive Canvas',
        micNotSupported: 'Microphone not supported in this environment.',
        micDenied: 'Microphone permission denied. Please allow microphone access to use this feature.',
        micUnavailable: 'Microphone unavailable or not supported in this environment.',
      },
      roadmap: {
        backToChat: 'Back to Chat',
        sync: 'Sync',
        restoreView: 'Restore view',
        maximizeView: 'Maximize view',
        closeMap: 'Close Map',
        zoomIn: 'Zoom In',
        recenter: 'Recenter',
        zoomOut: 'Zoom Out',
        targetDiploma: 'Target Diploma',
        requiredSeuil: 'Required Seuil',
        duration: 'Duration',
        eligibleBacTypes: 'Eligible Bac Types',
        selectNode: 'Select a node to view details',
      }
    }
  },
  fr: {
    translation: {
      appName: 'Mowajih',
      emptyState: {
        title1: 'Perdu ? C’est normal.',
        title2: 'Trouvons ta direction ensemble.',
        placeholder: 'Besoin d’aide pour ton orientation ? Écris ici...',
      },
      sidebar: {
        newChat: 'Nouveau Chat',
        conversations: 'Conversations',
        roadmaps: 'Cartes',
        search: 'Rechercher des conversations...',
        savedCanvas: 'Cartes sauvegardées',
        noConversations: 'Aucune conversation',
        noCanvas: 'Aucune carte',
        student: 'Étudiant marocain',
        today: 'Aujourd\'hui',
        previous: '7 Derniers Jours',
      },
      chat: {
        viewCanvas: 'Voir le Canvas Interactif',
        micNotSupported: 'Microphone non supporté dans cet environnement.',
        micDenied: 'Permission refusée. Veuillez autoriser l\'accès au microphone.',
        micUnavailable: 'Microphone indisponible ou non supporté.',
      },
      roadmap: {
        backToChat: 'Retour au Chat',
        sync: 'Synchro',
        restoreView: 'Restaurer la vue',
        maximizeView: 'Agrandir la vue',
        closeMap: 'Fermer la Carte',
        zoomIn: 'Zoomer',
        recenter: 'Recentrer',
        zoomOut: 'Dézoomer',
        targetDiploma: 'Diplôme Cible',
        requiredSeuil: 'Seuil Requis',
        duration: 'Durée',
        eligibleBacTypes: 'Types de Bac Éligibles',
        selectNode: 'Sélectionnez un nœud pour voir les détails',
      }
    }
  },
  ar: {
    translation: {
      appName: 'Mowajih',
      emptyState: {
        title1: 'تائه؟ هذا طبيعي.',
        title2: 'لنجد اتجاهك معًا.',
        placeholder: 'تحتاج مساعدة في توجيهك؟ اكتب هنا...',
      },
      sidebar: {
        newChat: 'محادثة جديدة',
        conversations: 'المحادثات',
        roadmaps: 'الخرائط',
        search: 'البحث في المحادثات...',
        savedCanvas: 'الخرائط المحفوظة',
        noConversations: 'لا توجد محادثات',
        noCanvas: 'لا توجد خرائط',
        student: 'طالب مغربي',
        today: 'اليوم',
        previous: 'الأيام السبعة الماضية',
      },
      chat: {
        viewCanvas: 'عرض اللوحة التفاعلية',
        micNotSupported: 'الميكروفون غير مدعوم في هذه البيئة.',
        micDenied: 'تم رفض إذن الميكروفون. يرجى السماح بالوصول لاستخدام هذه الميزة.',
        micUnavailable: 'الميكروفون غير متوفر أو غير مدعوم.',
      },
      roadmap: {
        backToChat: 'العودة للمحادثة',
        sync: 'مزامنة',
        restoreView: 'استعادة العرض',
        maximizeView: 'تكبير العرض',
        closeMap: 'إغلاق الخريطة',
        zoomIn: 'تكبير',
        recenter: 'توسيط',
        zoomOut: 'تصغير',
        targetDiploma: 'الشهادة المستهدفة',
        requiredSeuil: 'الحد الأدنى المطلوب',
        duration: 'المدة',
        eligibleBacTypes: 'أنواع البكالوريا المؤهلة',
        selectNode: 'حدد عقدة لعرض التفاصيل',
      }
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'fr', 'ar'],
    interpolation: {
      escapeValue: false // React already escapes values
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    }
  });

// Update the body dir attribute whenever the language changes to support RTL
i18n.on('languageChanged', (lng) => {
  document.documentElement.dir = i18n.dir(lng);
  document.documentElement.lang = lng;
});

// Initial direction setup
document.documentElement.dir = i18n.dir(i18n.language);
document.documentElement.lang = i18n.language;

export default i18n;