export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export type Species = 'DOG' | 'CAT';
export type EnergyLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type AnimalStatus = 'AVAILABLE' | 'ADOPTED' | 'DELETED';

export interface Animal {
  id: number;
  species: Species;
  breed: string;
  animalName: string;
  age: number;
  gender: 'MALE' | 'FEMALE';
  goodWithKids: boolean;
  energyLevel: EnergyLevel;
  cuddly: boolean;
  friendly: boolean;
  requiresYard: boolean;
  status: AnimalStatus;
}

export interface CustomerProfile {
  id?: number;
  name?: string;
  email?: string;
  hasYard: boolean;
  activityLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  hasKids: boolean;
  preferredSpecies: Species | null;
}

export type ProductCategory =
  | 'FOOD'
  | 'TOY'
  | 'ACCESSORY'
  | 'CLOTHING_ITEM'
  | 'PET_FURNITURE'
  | 'PET_HABITAT';

export interface Product {
  id: number;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  quantity: number;
  status: 'AVAILABLE' | 'OUT_OF_STOCK' | 'DELETED';
}

export interface Order {
  id: number;
  orderDate: string;
  shippingStatus: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED';
  orderItems?: OrderItem[] | null;
}

export interface OrderItem {
  id: number;
  quantity: number;
  product: Pick<Product, 'id' | 'name' | 'price'>;
}

export interface BreedReport {
  breed: string;
  count: number;
}

export interface AuditEntry {
  id: number;
  action: string;
  entityType: string;
  entityId: number;
  timestamp: string;
}
