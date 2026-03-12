/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Bell, 
  Calendar, 
  ChevronRight, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Baby, 
  Dna, 
  LayoutDashboard, 
  Settings,
  Menu,
  X,
  AlertTriangle,
  Info,
  Download,
  FileText,
  ShieldCheck,
  PieChart,
  Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, addDays, differenceInDays, isAfter, isBefore, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle } from "docx";
import { saveAs } from "file-saver";
import { Animal, Insemination, Pregnancy, Notification, Vaccination, HealthExam, IATFProtocol } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const GESTATION_PERIOD_DAYS = 283;

export default function App() {
  // State
  const [animals, setAnimals] = useState<Animal[]>(() => {
    const saved = localStorage.getItem('bovinoai_animals');
    return saved ? JSON.parse(saved) : [];
  });
  const [inseminations, setInseminations] = useState<Insemination[]>(() => {
    const saved = localStorage.getItem('bovinoai_inseminations');
    return saved ? JSON.parse(saved) : [];
  });
  const [pregnancies, setPregnancies] = useState<Pregnancy[]>(() => {
    const saved = localStorage.getItem('bovinoai_pregnancies');
    return saved ? JSON.parse(saved) : [];
  });
  const [vaccinations, setVaccinations] = useState<Vaccination[]>(() => {
    const saved = localStorage.getItem('bovinoai_vaccinations');
    return saved ? JSON.parse(saved) : [];
  });
  const [healthExams, setHealthExams] = useState<HealthExam[]>(() => {
    const saved = localStorage.getItem('bovinoai_health_exams');
    return saved ? JSON.parse(saved) : [];
  });
  const [iatfProtocols, setIatfProtocols] = useState<IATFProtocol[]>(() => {
    const saved = localStorage.getItem('bovinoai_iatf_protocols');
    return saved ? JSON.parse(saved) : [];
  });
  const [notifications, setNotifications] = useState<Notification[]>(() => {
    const saved = localStorage.getItem('bovinoai_notifications');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'animals' | 'inseminations' | 'sanitary' | 'iatf' | 'notifications' | 'reports'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddingAnimal, setIsAddingAnimal] = useState(false);
  const [isAddingInsemination, setIsAddingInsemination] = useState(false);
  const [isAddingVaccination, setIsAddingVaccination] = useState(false);
  const [isAddingHealthExam, setIsAddingHealthExam] = useState(false);
  const [isAddingIATF, setIsAddingIATF] = useState(false);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('bovinoai_animals', JSON.stringify(animals));
  }, [animals]);
  useEffect(() => {
    localStorage.setItem('bovinoai_inseminations', JSON.stringify(inseminations));
  }, [inseminations]);
  useEffect(() => {
    localStorage.setItem('bovinoai_pregnancies', JSON.stringify(pregnancies));
  }, [pregnancies]);
  useEffect(() => {
    localStorage.setItem('bovinoai_vaccinations', JSON.stringify(vaccinations));
  }, [vaccinations]);
  useEffect(() => {
    localStorage.setItem('bovinoai_health_exams', JSON.stringify(healthExams));
  }, [healthExams]);
  useEffect(() => {
    localStorage.setItem('bovinoai_iatf_protocols', JSON.stringify(iatfProtocols));
  }, [iatfProtocols]);
  useEffect(() => {
    localStorage.setItem('bovinoai_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Notification Logic
  useEffect(() => {
    const checkUpcomingCalvings = () => {
      const today = new Date();
      const newNotifications: Notification[] = [];

      pregnancies.forEach(pregnancy => {
        if (pregnancy.status !== 'active') return;

        const calvingDate = parseISO(pregnancy.expectedCalvingDate);
        const daysUntil = differenceInDays(calvingDate, today);

        if (daysUntil <= 7 && daysUntil >= 0) {
          const animal = animals.find(a => a.id === pregnancy.animalId);
          const notificationId = `calving-${pregnancy.id}-${daysUntil}`;
          
          if (!notifications.some(n => n.id === notificationId)) {
            newNotifications.push({
              id: notificationId,
              title: 'Parto Próximo!',
              message: `A vaca ${animal?.name || 'desconhecida'} está prevista para parir em ${daysUntil} dias (${format(calvingDate, 'dd/MM/yyyy')}).`,
              date: new Date().toISOString(),
              type: daysUntil <= 2 ? 'warning' : 'info',
              read: false
            });
          }
        }
      });

      if (newNotifications.length > 0) {
        setNotifications(prev => [...newNotifications, ...prev]);
      }
    };

    checkUpcomingCalvings();
    const interval = setInterval(checkUpcomingCalvings, 1000 * 60 * 60); // Check every hour
    return () => clearInterval(interval);
  }, [pregnancies, animals, notifications]);

  // Handlers
  const addAnimal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newAnimal: Animal = {
      id: crypto.randomUUID(),
      identificationNumber: formData.get('identificationNumber') as string,
      name: formData.get('name') as string,
      species: formData.get('species') as string,
      breed: formData.get('breed') as string,
      birthDate: formData.get('birthDate') as string,
    };
    setAnimals(prev => [...prev, newAnimal]);
    setIsAddingAnimal(false);
  };

  const addInsemination = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const date = formData.get('date') as string;
    const animalId = formData.get('animalId') as string;
    
    const newInsemination: Insemination = {
      id: crypto.randomUUID(),
      animalId,
      date,
      inseminator: formData.get('inseminator') as string,
      semenUsed: formData.get('semenUsed') as string,
      batch: formData.get('batch') as string,
      status: 'pending',
    };
    setInseminations(prev => [...prev, newInsemination]);
    setIsAddingInsemination(false);
  };

  const confirmPregnancy = (inseminationId: string) => {
    const insemination = inseminations.find(i => i.id === inseminationId);
    if (!insemination) return;

    setInseminations(prev => prev.map(i => i.id === inseminationId ? { ...i, status: 'confirmed' } : i));

    const expectedCalvingDate = addDays(parseISO(insemination.date), GESTATION_PERIOD_DAYS).toISOString();
    const newPregnancy: Pregnancy = {
      id: crypto.randomUUID(),
      animalId: insemination.animalId,
      inseminationId: insemination.id,
      expectedCalvingDate,
      status: 'active',
    };
    setPregnancies(prev => [...prev, newPregnancy]);
  };

  const markInseminationFailed = (inseminationId: string) => {
    setInseminations(prev => prev.map(i => i.id === inseminationId ? { ...i, status: 'failed' } : i));
  };

  const deleteAnimal = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este animal?')) {
      setAnimals(prev => prev.filter(a => a.id !== id));
      setInseminations(prev => prev.filter(i => i.animalId !== id));
      setPregnancies(prev => prev.filter(p => p.animalId !== id));
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const addVaccination = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newVaccination: Vaccination = {
      id: crypto.randomUUID(),
      animalId: formData.get('animalId') as string,
      vaccineName: formData.get('vaccineName') as string,
      date: formData.get('date') as string,
      batch: formData.get('batch') as string,
      nextDoseDate: formData.get('nextDoseDate') as string || undefined,
    };
    setVaccinations(prev => [...prev, newVaccination]);
    setIsAddingVaccination(false);
  };

  const addHealthExam = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newExam: HealthExam = {
      id: crypto.randomUUID(),
      animalId: formData.get('animalId') as string,
      examName: formData.get('examName') as string,
      date: formData.get('date') as string,
      result: formData.get('result') as string,
      veterinarian: formData.get('veterinarian') as string,
    };
    setHealthExams(prev => [...prev, newExam]);
    setIsAddingHealthExam(false);
  };

  const addIATF = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newProtocol: IATFProtocol = {
      id: crypto.randomUUID(),
      animalId: formData.get('animalId') as string,
      name: formData.get('name') as string,
      startDate: formData.get('startDate') as string,
      steps: [
        { day: 0, description: 'Inserção de dispositivo de progesterona + Benzoato de Estradiol', completed: false },
        { day: 7, description: 'Retirada do dispositivo + PGF2α + eCG + Cipionato de Estradiol', completed: false },
        { day: 9, description: 'Inseminação Artificial (IA)', completed: false },
      ],
      status: 'active',
    };
    setIatfProtocols(prev => [...prev, newProtocol]);
    setIsAddingIATF(false);
  };

  const exportPSDA = () => {
    const data = {
      producer: "Adilio Ambrosio",
      date: new Date().toISOString(),
      animals: animals,
      vaccinations: vaccinations,
      inseminations: inseminations
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `export_psda_${format(new Date(), 'yyyyMMdd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const calculatePregnancyRate = () => {
    if (inseminations.length === 0) return 0;
    const confirmed = inseminations.filter(i => i.status === 'confirmed').length;
    return ((confirmed / inseminations.length) * 100).toFixed(1);
  };

  const exportToWord = async () => {
    if (!selectedReport) return;

    let title = "";
    let content: any[] = [];

    if (selectedReport === 'insemination_cert') {
      title = "Certificados de Inseminação - BovinoAI";
      content.push(new Paragraph({ text: "Relatório de Certificados de Inseminação", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }));
      content.push(new Paragraph({ text: `Emitido em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, alignment: AlignmentType.CENTER }));
      content.push(new Paragraph({ text: "" }));

      inseminations.forEach(ins => {
        const animal = animals.find(a => a.id === ins.animalId);
        content.push(new Paragraph({ text: `Certificado #${ins.id.slice(0, 8).toUpperCase()}`, heading: HeadingLevel.HEADING_2 }));
        content.push(new Paragraph({ children: [new TextRun({ text: "Animal: ", bold: true }), new TextRun(`${animal?.name} (${animal?.identificationNumber})`)] }));
        content.push(new Paragraph({ children: [new TextRun({ text: "Data IA: ", bold: true }), new TextRun(format(parseISO(ins.date), 'dd/MM/yyyy'))] }));
        content.push(new Paragraph({ children: [new TextRun({ text: "Sêmen: ", bold: true }), new TextRun(ins.semenUsed)] }));
        content.push(new Paragraph({ children: [new TextRun({ text: "Inseminador: ", bold: true }), new TextRun(ins.inseminator)] }));
        content.push(new Paragraph({ text: "--------------------------------------------------", alignment: AlignmentType.CENTER }));
      });
    } else if (selectedReport === 'sanitary_report') {
      title = "Relatório Sanitário - BovinoAI";
      content.push(new Paragraph({ text: "Relatório Sanitário Consolidado", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }));
      content.push(new Paragraph({ text: `Produtor: Adilio Ambrosio | Data: ${format(new Date(), 'dd/MM/yyyy')}`, alignment: AlignmentType.CENTER }));
      content.push(new Paragraph({ text: "" }));

      content.push(new Paragraph({ text: "Vacinações Realizadas", heading: HeadingLevel.HEADING_2 }));
      const vaccRows = [
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Animal", bold: true })] })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Vacina", bold: true })] })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Data", bold: true })] })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Lote", bold: true })] })] }),
          ],
        }),
      ];

      vaccinations.forEach(v => {
        const animal = animals.find(a => a.id === v.animalId);
        vaccRows.push(new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(animal?.name || "N/A")] }),
            new TableCell({ children: [new Paragraph(v.vaccineName)] }),
            new TableCell({ children: [new Paragraph(format(parseISO(v.date), 'dd/MM/yyyy'))] }),
            new TableCell({ children: [new Paragraph(v.batchNumber || "-")] }),
          ],
        }));
      });
      content.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: vaccRows }));

      content.push(new Paragraph({ text: "" }));
      content.push(new Paragraph({ text: "Exames de Saúde", heading: HeadingLevel.HEADING_2 }));
      const examRows = [
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Animal", bold: true })] })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Exame", bold: true })] })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Resultado", bold: true })] })] }),
            new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Veterinário", bold: true })] })] }),
          ],
        }),
      ];

      healthExams.forEach(e => {
        const animal = animals.find(a => a.id === e.animalId);
        examRows.push(new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(animal?.name || "N/A")] }),
            new TableCell({ children: [new Paragraph(e.examName)] }),
            new TableCell({ children: [new Paragraph(e.result)] }),
            new TableCell({ children: [new Paragraph(e.veterinarian)] }),
          ],
        }));
      });
      content.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: examRows }));
    } else if (selectedReport === 'pregnancy_rate') {
      title = "Taxa de Prenhez - BovinoAI";
      content.push(new Paragraph({ text: "Análise de Taxa de Prenhez", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }));
      content.push(new Paragraph({ text: "" }));
      content.push(new Paragraph({ 
        children: [
          new TextRun({ text: "Taxa de Sucesso: ", bold: true }), 
          new TextRun({ text: `${calculatePregnancyRate()}%`, bold: true, color: "059669", size: 32 })
        ],
        alignment: AlignmentType.CENTER
      }));
      content.push(new Paragraph({ text: "" }));
      content.push(new Paragraph({ text: `Total de Inseminações: ${inseminations.length}` }));
      content.push(new Paragraph({ text: `Prenhezes Confirmadas: ${inseminations.filter(i => i.status === 'confirmed').length}` }));
      content.push(new Paragraph({ text: `Diagnósticos Pendentes: ${inseminations.filter(i => i.status === 'pending').length}` }));
    }

    const doc = new Document({
      sections: [{
        properties: {},
        children: content,
      }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `${selectedReport}_${format(new Date(), 'yyyyMMdd')}.docx`);
  };

  // Filtered Data
  const filteredAnimals = animals.filter(a => 
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.breed.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activePregnancies = useMemo(() => 
    pregnancies.filter(p => p.status === 'active')
      .sort((a, b) => a.expectedCalvingDate.localeCompare(b.expectedCalvingDate)),
    [pregnancies]
  );

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-64 bg-white border-r border-stone-200 z-50 transition-transform duration-300 lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
              <Baby size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">BovinoAI</h1>
          </div>

          <nav className="flex-1 space-y-1">
            <NavItem 
              active={activeTab === 'dashboard'} 
              onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }}
              icon={<LayoutDashboard size={20} />}
              label="Painel"
            />
            <NavItem 
              active={activeTab === 'animals'} 
              onClick={() => { setActiveTab('animals'); setIsSidebarOpen(false); }}
              icon={<Dna size={20} />}
              label="Rebanho"
            />
            <NavItem 
              active={activeTab === 'inseminations'} 
              onClick={() => { setActiveTab('inseminations'); setIsSidebarOpen(false); }}
              icon={<Calendar size={20} />}
              label="Inseminações"
            />
            <NavItem 
              active={activeTab === 'sanitary'} 
              onClick={() => { setActiveTab('sanitary'); setIsSidebarOpen(false); }}
              icon={<AlertTriangle size={20} />}
              label="Sanitário"
            />
            <NavItem 
              active={activeTab === 'iatf'} 
              onClick={() => { setActiveTab('iatf'); setIsSidebarOpen(false); }}
              icon={<Clock size={20} />}
              label="Protocolos IATF"
            />
            <NavItem 
              active={activeTab === 'reports'} 
              onClick={() => { setActiveTab('reports'); setIsSidebarOpen(false); }}
              icon={<ChevronRight size={20} />}
              label="Relatórios"
            />
            <NavItem 
              active={activeTab === 'notifications'} 
              onClick={() => { setActiveTab('notifications'); setIsSidebarOpen(false); }}
              icon={<Bell size={20} />}
              label="Notificações"
              badge={unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined}
            />
          </nav>

          <div className="pt-6 border-t border-stone-100">
            <div className="px-4 py-2 mb-4">
              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Assinatura</p>
              <p className="text-xs font-semibold text-emerald-700">CRIADO POR ADILIO AMBROSIO</p>
            </div>
            <NavItem 
              active={false} 
              onClick={() => {}}
              icon={<Settings size={20} />}
              label="Configurações"
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 min-h-screen flex flex-col">
        {/* Header */}
        <header className="h-16 bg-white border-b border-stone-200 px-6 flex items-center justify-between sticky top-0 z-30">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 lg:hidden text-stone-500 hover:bg-stone-100 rounded-lg"
          >
            <Menu size={24} />
          </button>

          <div className="flex-1 max-w-md mx-4 hidden sm:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input 
                type="text" 
                placeholder="Buscar animais, raças..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-stone-100 border-transparent focus:bg-white focus:border-emerald-500 focus:ring-0 rounded-xl text-sm transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab('notifications')}
              className="p-2 text-stone-500 hover:bg-stone-100 rounded-lg relative"
            >
              <Bell size={20} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
              )}
            </button>
            <div className="w-8 h-8 rounded-full bg-stone-200 overflow-hidden border border-stone-300">
              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent('adiliovirgo@hotmail.com')}`} alt="User" />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6 flex-1 max-w-6xl mx-auto w-full">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">Olá, Produtor</h2>
                    <p className="text-stone-500">Aqui está o resumo do seu rebanho hoje.</p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-stone-400 uppercase tracking-wider">Data Atual</p>
                    <p className="text-lg font-semibold">{format(new Date(), "dd 'de' MMMM", { locale: ptBR })}</p>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard 
                    icon={<Dna className="text-blue-600" />} 
                    label="Total de Animais" 
                    value={animals.length} 
                    color="blue"
                  />
                  <StatCard 
                    icon={<Clock className="text-amber-600" />} 
                    label="Inseminações Pendentes" 
                    value={inseminations.filter(i => i.status === 'pending').length} 
                    color="amber"
                  />
                  <StatCard 
                    icon={<Baby className="text-emerald-600" />} 
                    label="Gestantes Ativas" 
                    value={activePregnancies.length} 
                    color="emerald"
                  />
                  <StatCard 
                    icon={<CheckCircle2 className="text-purple-600" />} 
                    label="Taxa de Sucesso" 
                    value={inseminations.length > 0 ? `${Math.round((inseminations.filter(i => i.status === 'confirmed').length / inseminations.length) * 100)}%` : '0%'} 
                    color="purple"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Upcoming Calvings */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <Calendar size={20} className="text-emerald-600" />
                        Próximos Partos
                      </h3>
                      <button className="text-sm font-medium text-emerald-600 hover:underline">Ver todos</button>
                    </div>
                    
                    <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm">
                      {activePregnancies.length > 0 ? (
                        <div className="divide-y divide-stone-100">
                          {activePregnancies.slice(0, 5).map(pregnancy => {
                            const animal = animals.find(a => a.id === pregnancy.animalId);
                            const daysUntil = differenceInDays(parseISO(pregnancy.expectedCalvingDate), new Date());
                            return (
                              <div key={pregnancy.id} className="p-4 flex items-center justify-between hover:bg-stone-50 transition-colors">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-stone-100 rounded-xl flex items-center justify-center text-stone-600">
                                    <Baby size={24} />
                                  </div>
                                  <div>
                                    <p className="font-bold">{animal?.name || 'Vaca #' + pregnancy.animalId.slice(0, 4)}</p>
                                    <p className="text-sm text-stone-500">{animal?.breed || 'Raça não informada'}</p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className={cn(
                                    "font-bold",
                                    daysUntil <= 7 ? "text-red-600" : "text-stone-900"
                                  )}>
                                    {format(parseISO(pregnancy.expectedCalvingDate), 'dd/MM/yyyy')}
                                  </p>
                                  <p className="text-xs text-stone-500 uppercase tracking-wider">
                                    {daysUntil === 0 ? 'Hoje!' : daysUntil === 1 ? 'Amanhã' : `Em ${daysUntil} dias`}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-12 text-center">
                          <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-300">
                            <Calendar size={32} />
                          </div>
                          <p className="text-stone-500">Nenhum parto previsto para os próximos dias.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recent Notifications */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <Bell size={20} className="text-amber-600" />
                      Alertas Recentes
                    </h3>
                    <div className="space-y-3">
                      {notifications.slice(0, 4).map(notification => (
                        <div 
                          key={notification.id} 
                          className={cn(
                            "p-4 rounded-2xl border transition-all",
                            notification.read ? "bg-white border-stone-200 opacity-60" : "bg-white border-amber-200 shadow-sm ring-1 ring-amber-100"
                          )}
                        >
                          <div className="flex gap-3">
                            <div className={cn(
                              "mt-1 w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                              notification.type === 'warning' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                            )}>
                              {notification.type === 'warning' ? <AlertTriangle size={16} /> : <Info size={16} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold truncate">{notification.title}</p>
                              <p className="text-xs text-stone-600 line-clamp-2 mt-0.5">{notification.message}</p>
                              <p className="text-[10px] text-stone-400 mt-2 uppercase tracking-wider">
                                {format(parseISO(notification.date), "HH:mm '•' dd/MM")}
                              </p>
                            </div>
                            {!notification.read && (
                              <button 
                                onClick={() => markNotificationRead(notification.id)}
                                className="text-stone-300 hover:text-emerald-600 transition-colors"
                              >
                                <CheckCircle2 size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {notifications.length === 0 && (
                        <p className="text-center py-8 text-stone-400 text-sm">Sem notificações no momento.</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'animals' && (
              <motion.div 
                key="animals"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Rebanho</h2>
                  <button 
                    onClick={() => setIsAddingAnimal(true)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    <Plus size={20} />
                    Novo Animal
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredAnimals.map(animal => (
                    <div key={animal.id} className="bg-white border border-stone-200 rounded-2xl p-5 hover:shadow-md transition-shadow group relative">
                      <button 
                        onClick={() => deleteAnimal(animal.id)}
                        className="absolute top-4 right-4 p-2 text-stone-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 bg-stone-100 rounded-2xl flex items-center justify-center text-stone-400">
                          <Dna size={32} />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{animal.name}</h3>
                          <p className="text-stone-500 text-sm">{animal.breed}</p>
                        </div>
                      </div>
                      <div className="space-y-2 pt-4 border-t border-stone-50">
                        <div className="flex justify-between text-sm">
                          <span className="text-stone-400">Nascimento</span>
                          <span className="font-medium">{format(parseISO(animal.birthDate), 'dd/MM/yyyy')}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-stone-400">Inseminações</span>
                          <span className="font-medium">{inseminations.filter(i => i.animalId === animal.id).length}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredAnimals.length === 0 && (
                    <div className="col-span-full py-20 text-center">
                      <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-300">
                        <Dna size={40} />
                      </div>
                      <p className="text-stone-500">Nenhum animal encontrado.</p>
                      <button 
                        onClick={() => setIsAddingAnimal(true)}
                        className="mt-4 text-emerald-600 font-bold hover:underline"
                      >
                        Adicionar meu primeiro animal
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'inseminations' && (
              <motion.div 
                key="inseminations"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Inseminações</h2>
                  <button 
                    onClick={() => setIsAddingInsemination(true)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    <Plus size={20} />
                    Registrar Inseminação
                  </button>
                </div>

                <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-stone-50 border-bottom border-stone-200">
                          <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Animal</th>
                          <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Data</th>
                          <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Sêmen</th>
                          <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {inseminations.map(insemination => {
                          const animal = animals.find(a => a.id === insemination.animalId);
                          return (
                            <tr key={insemination.id} className="hover:bg-stone-50 transition-colors">
                              <td className="px-6 py-4">
                                <p className="font-bold">{animal?.name || 'Vaca #' + insemination.animalId.slice(0, 4)}</p>
                              </td>
                              <td className="px-6 py-4 text-stone-600">
                                {format(parseISO(insemination.date), 'dd/MM/yyyy')}
                              </td>
                              <td className="px-6 py-4 text-stone-600">
                                {insemination.semenUsed}
                              </td>
                              <td className="px-6 py-4">
                                <StatusBadge status={insemination.status} />
                              </td>
                              <td className="px-6 py-4 text-right">
                                {insemination.status === 'pending' && (
                                  <div className="flex items-center justify-end gap-2">
                                    <button 
                                      onClick={() => confirmPregnancy(insemination.id)}
                                      className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                      title="Confirmar Prenhez"
                                    >
                                      <CheckCircle2 size={20} />
                                    </button>
                                    <button 
                                      onClick={() => markInseminationFailed(insemination.id)}
                                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                      title="Falhou"
                                    >
                                      <XCircle size={20} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {inseminations.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-20 text-center text-stone-400">
                              Nenhuma inseminação registrada.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div 
                key="notifications"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Notificações</h2>
                  <button 
                    onClick={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                    className="text-sm font-medium text-emerald-600 hover:underline"
                  >
                    Marcar todas como lidas
                  </button>
                </div>

                <div className="space-y-4">
                  {notifications.map(notification => (
                    <div 
                      key={notification.id} 
                      className={cn(
                        "p-6 rounded-2xl border transition-all flex gap-6",
                        notification.read ? "bg-white border-stone-200" : "bg-white border-emerald-200 shadow-sm ring-1 ring-emerald-50"
                      )}
                    >
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                        notification.type === 'warning' ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
                      )}>
                        {notification.type === 'warning' ? <AlertTriangle size={24} /> : <Info size={24} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-1">
                          <h3 className="font-bold text-lg">{notification.title}</h3>
                          <span className="text-xs text-stone-400 uppercase tracking-wider font-medium">
                            {format(parseISO(notification.date), "dd 'de' MMMM, HH:mm", { locale: ptBR })}
                          </span>
                        </div>
                        <p className="text-stone-600">{notification.message}</p>
                        {!notification.read && (
                          <button 
                            onClick={() => markNotificationRead(notification.id)}
                            className="mt-4 text-sm font-bold text-emerald-600 hover:text-emerald-700"
                          >
                            Marcar como lida
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <div className="py-20 text-center bg-white border border-stone-200 rounded-2xl">
                      <Bell size={48} className="mx-auto text-stone-200 mb-4" />
                      <p className="text-stone-500">Você não tem notificações.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'sanitary' && (
              <motion.div 
                key="sanitary"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Controle Sanitário</h2>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setIsAddingVaccination(true)}
                      className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-emerald-700 transition-colors shadow-sm"
                    >
                      <Plus size={20} />
                      Vacina
                    </button>
                    <button 
                      onClick={() => setIsAddingHealthExam(true)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      <Plus size={20} />
                      Exame
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="font-bold text-lg">Vacinações Recentes</h3>
                    <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden divide-y divide-stone-100">
                      {vaccinations.map(v => {
                        const animal = animals.find(a => a.id === v.animalId);
                        return (
                          <div key={v.id} className="p-4 flex items-center justify-between">
                            <div>
                              <p className="font-bold">{v.vaccineName}</p>
                              <p className="text-sm text-stone-500">{animal?.name} ({animal?.identificationNumber})</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">{format(parseISO(v.date), 'dd/MM/yyyy')}</p>
                              <p className="text-xs text-stone-400">Lote: {v.batch}</p>
                            </div>
                          </div>
                        );
                      })}
                      {vaccinations.length === 0 && <p className="p-8 text-center text-stone-400">Nenhuma vacina registrada.</p>}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="font-bold text-lg">Exames Sanitários</h3>
                    <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden divide-y divide-stone-100">
                      {healthExams.map(e => {
                        const animal = animals.find(a => a.id === e.animalId);
                        return (
                          <div key={e.id} className="p-4 flex items-center justify-between">
                            <div>
                              <p className="font-bold">{e.examName}</p>
                              <p className="text-sm text-stone-500">{animal?.name} ({animal?.identificationNumber})</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">{e.result}</p>
                              <p className="text-xs text-stone-400">{format(parseISO(e.date), 'dd/MM/yyyy')}</p>
                            </div>
                          </div>
                        );
                      })}
                      {healthExams.length === 0 && <p className="p-8 text-center text-stone-400">Nenhum exame registrado.</p>}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'iatf' && (
              <motion.div 
                key="iatf"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Protocolos IATF</h2>
                  <button 
                    onClick={() => setIsAddingIATF(true)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    <Plus size={20} />
                    Novo Protocolo
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {iatfProtocols.map(p => {
                    const animal = animals.find(a => a.id === p.animalId);
                    return (
                      <div key={p.id} className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-bold text-lg">{p.name}</h3>
                            <p className="text-sm text-stone-500">{animal?.name} ({animal?.identificationNumber})</p>
                          </div>
                          <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase">
                            {p.status === 'active' ? 'Em curso' : 'Finalizado'}
                          </span>
                        </div>
                        <div className="space-y-3">
                          {p.steps.map((step, idx) => (
                            <div key={idx} className="flex items-center gap-3 text-sm">
                              <div className={cn(
                                "w-5 h-5 rounded-full border flex items-center justify-center shrink-0",
                                step.completed ? "bg-emerald-500 border-emerald-500 text-white" : "border-stone-300"
                              )}>
                                {step.completed && <CheckCircle2 size={12} />}
                              </div>
                              <span className={step.completed ? "text-stone-400 line-through" : "text-stone-700"}>
                                Dia {step.day}: {step.description}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {iatfProtocols.length === 0 && (
                    <div className="col-span-full py-20 text-center bg-white border border-stone-200 rounded-2xl">
                      <Clock size={48} className="mx-auto text-stone-200 mb-4" />
                      <p className="text-stone-500">Nenhum protocolo IATF em andamento.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'reports' && (
              <motion.div 
                key="reports"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Relatórios e Documentação</h2>
                  <div className="flex gap-2">
                    <button 
                      onClick={exportPSDA}
                      className="bg-stone-800 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-stone-900 transition-colors shadow-sm"
                    >
                      <Download size={20} />
                      Exportar Tudo
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <ReportCard 
                    title="Certificado de Inseminação" 
                    description="Emissão de certificados digitais para animais inseminados."
                    icon={<FileText size={24} />}
                    onClick={() => setSelectedReport('insemination_cert')}
                  />
                  <ReportCard 
                    title="Relatório Sanitário" 
                    description="Documento padronizado para inspeção oficial (SIM/SISBI)."
                    icon={<ShieldCheck size={24} />}
                    onClick={() => setSelectedReport('sanitary_report')}
                  />
                  <ReportCard 
                    title="Taxa de Prenhez" 
                    description="Análise estatística do sucesso reprodutivo do rebanho."
                    icon={<PieChart size={24} />}
                    onClick={() => setSelectedReport('pregnancy_rate')}
                  />
                  <ReportCard 
                    title="Exportação PSDA" 
                    description="Arquivo formatado para a Plataforma de Defesa Agropecuária."
                    icon={<Share2 size={24} />}
                    onClick={exportPSDA}
                  />
                </div>

                {/* Report Viewer Modal */}
                <Modal 
                  isOpen={!!selectedReport} 
                  onClose={() => setSelectedReport(null)} 
                  title={
                    selectedReport === 'insemination_cert' ? 'Certificados de Inseminação' :
                    selectedReport === 'sanitary_report' ? 'Relatório Sanitário Consolidado' :
                    selectedReport === 'pregnancy_rate' ? 'Análise de Taxa de Prenhez' : 'Relatório'
                  }
                  footer={
                    <div className="flex justify-end gap-3 w-full">
                      <button 
                        onClick={() => setSelectedReport(null)}
                        className="px-6 py-2 border border-stone-200 rounded-xl font-medium hover:bg-stone-50 transition-colors"
                      >
                        Fechar
                      </button>
                      <button 
                        onClick={exportToWord}
                        className="bg-blue-600 text-white px-6 py-2 rounded-xl flex items-center gap-2 font-medium hover:bg-blue-700 transition-colors shadow-sm"
                      >
                        <FileText size={20} />
                        Baixar Word (.docx)
                      </button>
                    </div>
                  }
                >
                  <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                    {selectedReport === 'insemination_cert' && (
                      <div className="space-y-4">
                        {inseminations.map(ins => {
                          const animal = animals.find(a => a.id === ins.animalId);
                          return (
                            <div key={ins.id} className="p-6 border border-stone-200 rounded-2xl bg-stone-50">
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <h4 className="font-bold text-lg">Certificado #{ins.id.slice(0, 8).toUpperCase()}</h4>
                                  <p className="text-sm text-stone-500">Emitido em {format(new Date(), 'dd/MM/yyyy')}</p>
                                </div>
                                <button className="text-emerald-600 hover:text-emerald-700">
                                  <Download size={20} />
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <p className="text-stone-400 uppercase text-[10px] font-bold">Animal</p>
                                  <p className="font-medium">{animal?.name} ({animal?.identificationNumber})</p>
                                </div>
                                <div>
                                  <p className="text-stone-400 uppercase text-[10px] font-bold">Data IA</p>
                                  <p className="font-medium">{format(parseISO(ins.date), 'dd/MM/yyyy')}</p>
                                </div>
                                <div>
                                  <p className="text-stone-400 uppercase text-[10px] font-bold">Sêmen</p>
                                  <p className="font-medium">{ins.semenUsed}</p>
                                </div>
                                <div>
                                  <p className="text-stone-400 uppercase text-[10px] font-bold">Inseminador</p>
                                  <p className="font-medium">{ins.inseminator}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {inseminations.length === 0 && <p className="text-center py-10 text-stone-400">Nenhuma inseminação para certificar.</p>}
                      </div>
                    )}

                    {selectedReport === 'sanitary_report' && (
                      <div className="space-y-6">
                        <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
                          <p className="text-sm text-blue-700">Este relatório consolida todas as vacinas e exames realizados no rebanho para fins de fiscalização.</p>
                        </div>
                        <div className="space-y-4">
                          <h4 className="font-bold border-b pb-2">Vacinações</h4>
                          {vaccinations.map(v => {
                            const animal = animals.find(a => a.id === v.animalId);
                            return (
                              <div key={v.id} className="flex justify-between text-sm py-2 border-b border-stone-100">
                                <span>{animal?.name} - {v.vaccineName}</span>
                                <span className="font-mono text-stone-500">{format(parseISO(v.date), 'dd/MM/yyyy')}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="space-y-4">
                          <h4 className="font-bold border-b pb-2">Exames</h4>
                          {healthExams.map(e => {
                            const animal = animals.find(a => a.id === e.animalId);
                            return (
                              <div key={e.id} className="flex justify-between text-sm py-2 border-b border-stone-100">
                                <span>{animal?.name} - {e.examName}</span>
                                <span className="font-bold text-emerald-600">{e.result}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {selectedReport === 'pregnancy_rate' && (
                      <div className="text-center space-y-8 py-6">
                        <div className="relative inline-flex items-center justify-center">
                          <svg className="w-48 h-48 transform -rotate-90">
                            <circle
                              cx="96"
                              cy="96"
                              r="88"
                              stroke="currentColor"
                              strokeWidth="12"
                              fill="transparent"
                              className="text-stone-100"
                            />
                            <circle
                              cx="96"
                              cy="96"
                              r="88"
                              stroke="currentColor"
                              strokeWidth="12"
                              fill="transparent"
                              strokeDasharray={552.92}
                              strokeDashoffset={552.92 - (552.92 * Number(calculatePregnancyRate())) / 100}
                              className="text-emerald-500 transition-all duration-1000"
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center">
                            <span className="text-4xl font-black text-stone-800">{calculatePregnancyRate()}%</span>
                            <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Sucesso</span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4">
                          <div className="p-4 bg-stone-50 rounded-2xl">
                            <p className="text-2xl font-bold text-stone-800">{inseminations.length}</p>
                            <p className="text-[10px] font-bold text-stone-400 uppercase">Total IA</p>
                          </div>
                          <div className="p-4 bg-emerald-50 rounded-2xl">
                            <p className="text-2xl font-bold text-emerald-600">{inseminations.filter(i => i.status === 'confirmed').length}</p>
                            <p className="text-[10px] font-bold text-emerald-400 uppercase">Prenhezes</p>
                          </div>
                          <div className="p-4 bg-amber-50 rounded-2xl">
                            <p className="text-2xl font-bold text-amber-600">{inseminations.filter(i => i.status === 'pending').length}</p>
                            <p className="text-[10px] font-bold text-amber-400 uppercase">Pendentes</p>
                          </div>
                        </div>

                        <p className="text-sm text-stone-500 px-6">
                          A taxa de prenhez é calculada com base nas inseminações confirmadas em relação ao total de procedimentos realizados.
                        </p>
                      </div>
                    )}
                  </div>
                </Modal>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Modals */}
      <Modal isOpen={isAddingAnimal} onClose={() => setIsAddingAnimal(false)} title="Adicionar Animal">
        <form onSubmit={addAnimal} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Nº Identificação</label>
              <input 
                name="identificationNumber" 
                required 
                type="text" 
                placeholder="Ex: 1234"
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Nome</label>
              <input 
                name="name" 
                required 
                type="text" 
                placeholder="Ex: Mimosa"
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Espécie</label>
              <select 
                name="species" 
                required 
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none bg-white"
              >
                <option value="Bovino">Bovino</option>
                <option value="Bubalino">Bubalino</option>
                <option value="Ovino">Ovino</option>
                <option value="Caprino">Caprino</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Raça</label>
              <input 
                name="breed" 
                required 
                type="text" 
                placeholder="Ex: Nelore"
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Data de Nascimento</label>
            <input 
              name="birthDate" 
              required 
              type="date" 
              className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
            />
          </div>
          <button 
            type="submit" 
            className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-sm mt-6"
          >
            Salvar Animal
          </button>
        </form>
      </Modal>

      <Modal isOpen={isAddingInsemination} onClose={() => setIsAddingInsemination(false)} title="Registrar Inseminação">
        <form onSubmit={addInsemination} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Animal</label>
            <select 
              name="animalId" 
              required 
              className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none bg-white"
            >
              <option value="">Selecione um animal</option>
              {animals.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.identificationNumber})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Data</label>
              <input 
                name="date" 
                required 
                type="date" 
                defaultValue={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Inseminador</label>
              <input 
                name="inseminator" 
                required 
                type="text" 
                placeholder="Nome do técnico"
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Sêmen Utilizado</label>
              <input 
                name="semenUsed" 
                required 
                type="text" 
                placeholder="Ex: Touro Brutus"
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Lote</label>
              <input 
                name="batch" 
                required 
                type="text" 
                placeholder="Ex: L-2024"
                className="w-full px-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
            <p className="text-xs text-emerald-800 font-medium uppercase tracking-wider mb-1">Previsão de Parto</p>
            <p className="text-sm text-emerald-700">O parto será previsto para aproximadamente 283 dias após esta data.</p>
          </div>
          <button 
            type="submit" 
            className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-sm mt-6"
          >
            Registrar Inseminação
          </button>
        </form>
      </Modal>

      <Modal isOpen={isAddingVaccination} onClose={() => setIsAddingVaccination(false)} title="Registrar Vacina">
        <form onSubmit={addVaccination} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Animal</label>
            <select name="animalId" required className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none bg-white">
              <option value="">Selecione um animal</option>
              {animals.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.identificationNumber})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Nome da Vacina</label>
            <input name="vaccineName" required type="text" placeholder="Ex: Febre Aftosa" className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Data</label>
              <input name="date" required type="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
            </div>
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Lote</label>
              <input name="batch" required type="text" placeholder="Ex: V-123" className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
            </div>
          </div>
          <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-sm mt-6">
            Salvar Registro
          </button>
        </form>
      </Modal>

      <Modal isOpen={isAddingHealthExam} onClose={() => setIsAddingHealthExam(false)} title="Registrar Exame">
        <form onSubmit={addHealthExam} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Animal</label>
            <select name="animalId" required className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none bg-white">
              <option value="">Selecione um animal</option>
              {animals.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.identificationNumber})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Nome do Exame</label>
            <input name="examName" required type="text" placeholder="Ex: Brucelose" className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Resultado</label>
              <input name="result" required type="text" placeholder="Ex: Negativo" className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
            </div>
            <div>
              <label className="block text-sm font-bold text-stone-700 mb-1">Veterinário</label>
              <input name="veterinarian" required type="text" placeholder="Nome do médico" className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
            </div>
          </div>
          <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-sm mt-6">
            Salvar Registro
          </button>
        </form>
      </Modal>

      <Modal isOpen={isAddingIATF} onClose={() => setIsAddingIATF(false)} title="Novo Protocolo IATF">
        <form onSubmit={addIATF} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Animal</label>
            <select name="animalId" required className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none bg-white">
              <option value="">Selecione um animal</option>
              {animals.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.identificationNumber})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Nome do Protocolo</label>
            <input name="name" required type="text" placeholder="Ex: Protocolo 3 Doses" className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
          </div>
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1">Data de Início (D0)</label>
            <input name="startDate" required type="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none" />
          </div>
          <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-sm mt-6">
            Iniciar Protocolo
          </button>
        </form>
      </Modal>
    </div>
  );
}

// Components
function NavItem({ active, onClick, icon, label, badge }: { 
  active: boolean; 
  onClick: () => void; 
  icon: React.ReactNode; 
  label: string;
  badge?: number;
}) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium relative",
        active 
          ? "bg-emerald-50 text-emerald-700" 
          : "text-stone-500 hover:bg-stone-50 hover:text-stone-900"
      )}
    >
      {icon}
      <span>{label}</span>
      {badge !== undefined && (
        <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
          {badge}
        </span>
      )}
    </button>
  );
}

function StatCard({ icon, label, value, color }: { 
  icon: React.ReactNode; 
  label: string; 
  value: string | number;
  color: 'blue' | 'amber' | 'emerald' | 'purple';
}) {
  const colors = {
    blue: 'bg-blue-50 border-blue-100',
    amber: 'bg-amber-50 border-amber-100',
    emerald: 'bg-emerald-50 border-emerald-100',
    purple: 'bg-purple-50 border-purple-100',
  };

  return (
    <div className={cn("p-5 rounded-2xl border bg-white shadow-sm", colors[color])}>
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 bg-white rounded-lg shadow-sm">
          {icon}
        </div>
        <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: Insemination['status'] }) {
  const configs = {
    pending: { label: 'Pendente', class: 'bg-amber-100 text-amber-700 icon', icon: <Clock size={14} /> },
    confirmed: { label: 'Confirmado', class: 'bg-emerald-100 text-emerald-700 icon', icon: <CheckCircle2 size={14} /> },
    failed: { label: 'Falhou', class: 'bg-red-100 text-red-700 icon', icon: <XCircle size={14} /> },
  };

  const config = configs[status];

  return (
    <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 w-fit", config.class)}>
      {config.icon}
      {config.label}
    </span>
  );
}

function ReportCard({ title, description, icon, onClick }: { title: string; description: string; icon: React.ReactNode; onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      className="bg-white border border-stone-200 rounded-2xl p-6 hover:shadow-md transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="w-12 h-12 bg-stone-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-50 transition-colors">
          {icon}
        </div>
      </div>
      <h3 className="font-bold text-lg mb-2">{title}</h3>
      <p className="text-sm text-stone-500 leading-relaxed">{description}</p>
    </div>
  );
}

function Modal({ isOpen, onClose, title, children, footer }: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string; 
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden"
          >
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h3 className="text-xl font-bold">{title}</h3>
              <button onClick={onClose} className="p-2 text-stone-400 hover:bg-stone-100 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              {children}
            </div>
            {footer && (
              <div className="p-6 border-t border-stone-100 bg-stone-50">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
