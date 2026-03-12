export interface Animal {
  id: string;
  identificationNumber: string;
  name: string;
  species: string;
  breed: string;
  birthDate: string;
}

export interface Insemination {
  id: string;
  animalId: string;
  date: string;
  inseminator: string;
  semenUsed: string;
  batch: string;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface Pregnancy {
  id: string;
  animalId: string;
  inseminationId: string;
  expectedCalvingDate: string;
  status: 'active' | 'completed' | 'aborted';
}

export interface Vaccination {
  id: string;
  animalId: string;
  vaccineName: string;
  date: string;
  batch: string;
  nextDoseDate?: string;
}

export interface HealthExam {
  id: string;
  animalId: string;
  examName: string;
  date: string;
  result: string;
  veterinarian: string;
}

export interface IATFProtocol {
  id: string;
  animalId: string;
  name: string;
  startDate: string;
  steps: {
    day: number;
    description: string;
    completed: boolean;
  }[];
  status: 'active' | 'finished';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'info' | 'warning' | 'success';
  read: boolean;
}
