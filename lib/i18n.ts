"use client";

import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      appName: "Mowajih",
      emptyState: {
        title1: "Lost? That's normal.",
        title2: "Let's find your direction together.",
        placeholder: "Need help with your orientation? Type here...",
      },
      sidebar: {
        newChat: "New Chat",
        conversations: "Conversations",
        roadmaps: "Roadmaps",
        search: "Search conversations...",
        savedCanvas: "Saved Canvas",
        noConversations: "No conversations",
        noCanvas: "No canvas",
        student: "Moroccan Student",
      },
      chat: {
        viewCanvas: "View Interactive Canvas",
        micNotSupported: "Microphone not supported in this environment.",
        micDenied: "Microphone permission denied. Please allow microphone access to use this feature.",
        micUnavailable: "Microphone unavailable or not supported in this environment.",
      },
      roadmap: {
        backToChat: "Back to Chat",
        sync: "Sync",
        restoreView: "Restore view",
        maximizeView: "Maximize view",
        closeMap: "Close Map",
        zoomIn: "Zoom In",
        recenter: "Recenter",
        zoomOut: "Zoom Out",
        targetDiploma: "Target Diploma",
        requiredSeuil: "Required Seuil",
        duration: "Duration",
        eligibleBacTypes: "Eligible Bac Types",
        selectNode: "Select a node to view details",
      },
    },
  },
  fr: {
    translation: {
      appName: "Mowajih",
      emptyState: {
        title1: "Perdu ? C'est normal.",
        title2: "Trouvons ta direction ensemble.",
        placeholder: "Besoin d'aide pour ton orientation ? Ecris ici...",
      },
      sidebar: {
        newChat: "Nouvelle discussion",
        conversations: "Discussions",
        roadmaps: "Parcours",
        search: "Rechercher des discussions...",
        savedCanvas: "Parcours sauvegardés",
        noConversations: "Aucune discussion",
        noCanvas: "Aucun parcours",
        student: "Étudiant Marocain",
      },
    },
  },
  ar: {
    translation: {
      appName: "Mowajih",
      emptyState: {
        title1: "تائه؟ هذا طبيعي.",
        title2: "لنجد اتجاهك معًا.",
        placeholder: "تحتاج مساعدة في توجيهك؟ اكتب هنا...",
      },
      sidebar: {
        newChat: "محادثة جديدة",
        conversations: "المحادثات",
        roadmaps: "المسارات",
        search: "البحث في المحادثات...",
        savedCanvas: "المسارات المحفوظة",
        noConversations: "لا توجد محادثات",
        noCanvas: "لا توجد مسارات",
        student: "طالب مغربي",
      },
    },
  },
};

if (!i18n.isInitialized) {
  if (typeof window !== "undefined") {
    i18n.use(LanguageDetector);
  }

  i18n.use(initReactI18next).init({
      resources,
      fallbackLng: "en",
      supportedLngs: ["en", "fr", "ar"],
      interpolation: { escapeValue: false },
      detection: { order: ["localStorage", "navigator"], caches: ["localStorage"] },
    });

  if (typeof document !== "undefined") {
    i18n.on("languageChanged", (lng) => {
      document.documentElement.dir = i18n.dir(lng);
      document.documentElement.lang = lng;
    });

    document.documentElement.dir = i18n.dir(i18n.language);
    document.documentElement.lang = i18n.language;
  }
}

export default i18n;
