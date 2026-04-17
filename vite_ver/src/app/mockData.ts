import { ChatSession, SavedRoadmap, ChatMessage, RoadmapData } from './types';

export const MOCK_SESSIONS: ChatSession[] = [
  {
    id: 'conv_1',
    title: 'Medicine: FMP vs FMD',
    date: new Date().toISOString()
  }
];

export const MOCK_SAVED_ROADMAPS: SavedRoadmap[] = [
  {
    id: 'est_options',
    title: 'EST Options',
    thumbnailUrl: ''
  }
];

export const MOCK_MESSAGES: ChatMessage[] = [];

export const MOCK_ROADMAP: RoadmapData = {
  id: 'est_options',
  title: 'EST Options',
  nodes: [
    {
      id: 'bac',
      label: 'Baccalauréat Scientifique',
      status: 'completed',
      x: 50,
      y: 5,
      connections: ['cpge', 'univ', 'est'],
      details: {
        diploma: 'Bac SM/PC/SVT',
        seuil: 'N/A',
        duration: '3 years',
        bacTypes: ['Sciences Mathématiques', 'Physique Chimie', 'SVT']
      }
    },
    {
      id: 'cpge',
      label: 'CPGE',
      status: 'alternative',
      x: 20,
      y: 15,
      connections: ['cnc'],
      details: {
        diploma: 'Classes Préparatoires',
        seuil: '16.00+',
        duration: '2 years',
        bacTypes: ['SM', 'PC']
      }
    },
    {
      id: 'univ',
      label: 'Université / FST',
      status: 'alternative',
      x: 80,
      y: 15,
      connections: ['licence_fond', 'licence_pro_fst'],
      details: {
        diploma: 'DEUG / DUT',
        seuil: '12.00+',
        duration: '2 years',
        bacTypes: ['SM', 'PC', 'SVT']
      }
    },
    {
      id: 'est',
      label: 'EST (École Supérieure de Technologie)',
      status: 'current',
      x: 50,
      y: 15,
      connections: ['dut_info', 'dut_tm', 'dut_ge'],
      details: {
        diploma: 'DUT',
        seuil: '14.50+',
        duration: '2 years',
        bacTypes: ['SM', 'PC', 'SVT', 'STE', 'STM']
      }
    },
    {
      id: 'cnc',
      label: 'Concours National Commun',
      status: 'future',
      x: 20,
      y: 25,
      connections: ['ecole_ing'],
      details: {
        diploma: 'Admission Grandes Écoles',
        seuil: 'Concours',
        duration: 'N/A',
        bacTypes: ['CPGE']
      }
    },
    {
      id: 'dut_info',
      label: 'DUT Informatique',
      status: 'future',
      x: 35,
      y: 28,
      connections: ['licence_pro_est', 'ecole_ing_passerelle'],
      details: {
        diploma: 'DUT Génie Informatique',
        seuil: '15.00+',
        duration: '2 years',
        bacTypes: ['SM', 'PC']
      }
    },
    {
      id: 'dut_tm',
      label: 'DUT Techniques de Management',
      status: 'future',
      x: 50,
      y: 28,
      connections: ['licence_pro_gestion', 'encg_passerelle'],
      details: {
        diploma: 'DUT TM',
        seuil: '13.50+',
        duration: '2 years',
        bacTypes: ['SGC', 'SE', 'PC']
      }
    },
    {
      id: 'dut_ge',
      label: 'DUT Génie Électrique',
      status: 'future',
      x: 65,
      y: 28,
      connections: ['licence_pro_est', 'ecole_ing_passerelle'],
      details: {
        diploma: 'DUT GE',
        seuil: '14.00+',
        duration: '2 years',
        bacTypes: ['STE', 'SM', 'PC']
      }
    },
    {
      id: 'licence_fond',
      label: 'Licence Fondamentale',
      status: 'future',
      x: 80,
      y: 25,
      connections: ['master'],
      details: {
        diploma: 'Licence',
        seuil: 'Validation DEUG',
        duration: '1 year',
        bacTypes: ['DEUG']
      }
    },
    {
      id: 'licence_pro_fst',
      label: 'Licence Pro (FST)',
      status: 'future',
      x: 95,
      y: 25,
      connections: ['master_pro'],
      details: {
        diploma: 'Licence Professionnelle',
        seuil: 'Sélection sur dossier',
        duration: '1 year',
        bacTypes: ['DEUST', 'DUT']
      }
    },
    {
      id: 'ecole_ing',
      label: 'École d\'Ingénieurs',
      status: 'future',
      x: 20,
      y: 41,
      connections: [],
      details: {
        diploma: 'Diplôme d\'Ingénieur d\'État',
        seuil: 'Admis CNC',
        duration: '3 years',
        bacTypes: ['CNC']
      }
    },
    {
      id: 'licence_pro_est',
      label: 'Licence Pro (EST)',
      status: 'future',
      x: 35,
      y: 41,
      connections: ['master_pro'],
      details: {
        diploma: 'Licence Professionnelle',
        seuil: 'Sélection sur dossier (Mention AB min)',
        duration: '1 year',
        bacTypes: ['DUT']
      }
    },
    {
      id: 'ecole_ing_passerelle',
      label: 'Passerelle École d\'Ingénieurs',
      status: 'future',
      x: 50,
      y: 41,
      connections: [],
      details: {
        diploma: 'Diplôme d\'Ingénieur d\'État',
        seuil: 'Concours spécifique (Mention B min)',
        duration: '3 years',
        bacTypes: ['DUT', 'DEUST', 'DEUG']
      }
    },
    {
      id: 'licence_pro_gestion',
      label: 'Licence Pro Gestion',
      status: 'future',
      x: 65,
      y: 41,
      connections: ['master_pro_gestion'],
      details: {
        diploma: 'Licence Professionnelle',
        seuil: 'Sélection sur dossier',
        duration: '1 year',
        bacTypes: ['DUT TM', 'BTS']
      }
    },
    {
      id: 'encg_passerelle',
      label: 'Passerelle ENCG',
      status: 'future',
      x: 80,
      y: 41,
      connections: [],
      details: {
        diploma: 'Diplôme ENCG',
        seuil: 'Concours TAFEM (Mention B min)',
        duration: '3 years',
        bacTypes: ['DUT', 'BTS', 'DEUG']
      }
    },
    {
      id: 'master',
      label: 'Master Fondamental',
      status: 'future',
      x: 95,
      y: 38,
      connections: [],
      details: {
        diploma: 'Master',
        seuil: 'Sélection sur dossier + Entretien',
        duration: '2 years',
        bacTypes: ['Licence Fondamentale']
      }
    },
    {
      id: 'master_pro',
      label: 'Master Spécialisé',
      status: 'future',
      x: 35,
      y: 54,
      connections: [],
      details: {
        diploma: 'Master Spécialisé',
        seuil: 'Sélection sur dossier + Test écrit',
        duration: '2 years',
        bacTypes: ['Licence Pro', 'Licence Fondamentale']
      }
    },
    {
      id: 'master_pro_gestion',
      label: 'Master Spécialisé Gestion',
      status: 'future',
      x: 65,
      y: 54,
      connections: [],
      details: {
        diploma: 'Master Spécialisé en Management',
        seuil: 'Sélection sur dossier + Entretien',
        duration: '2 years',
        bacTypes: ['Licence Pro Gestion']
      }
    }
  ]
};
