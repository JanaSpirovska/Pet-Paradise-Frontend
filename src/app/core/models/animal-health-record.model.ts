export type AnimalHealthRecordType =
  | 'VACCINATION'
  | 'CHECKUP'
  | 'TREATMENT'
  | 'MEDICATION'
  | 'OTHER';

export interface AnimalHealthRecord {
  id: number;
  animalId: number;
  recordType: AnimalHealthRecordType;
  recordDate: string;
  description: string;
  nextDueDate: string | null;
}

export type NewAnimalHealthRecord = Omit<AnimalHealthRecord, 'id' | 'animalId'>;
