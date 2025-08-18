export interface Salesperson {
  id: string;
  email: string;
  name: string;
  phone: string;
  territory: string[];
  createdAt: Date;
  active: boolean;
}

export interface Shop {
  id: string;
  name: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  businessType: string;
  potentialValue: number;
  status: 'prospect' | 'contacted' | 'interested' | 'client' | 'lost';
  assignedSalesperson: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Meeting {
  id: string;
  shopId: string;
  salespersonId: string;
  scheduledDate: Date;
  duration: number;
  type: 'initial' | 'follow-up' | 'demo' | 'closing';
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  notes: string;
  outcome: string;
  nextActions: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesOrder {
  id: string;
  shopId: string;
  salespersonId: string;
  services: ServiceItem[];
  totalValue: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'completed';
  validUntil: Date;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  price: number;
  quantity: number;
  category: 'website' | 'hosting' | 'maintenance' | 'seo' | 'design';
}

export interface Request {
  id: string;
  shopId: string;
  salespersonId: string;
  type: 'quote' | 'support' | 'change' | 'new-feature';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  description: string;
  status: 'open' | 'in-progress' | 'waiting' | 'completed' | 'cancelled';
  assignedTo?: string;
  dueDate?: Date;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Territory {
  id: string;
  name: string;
  coordinates: {
    lat: number;
    lng: number;
  }[];
  salespersonId: string;
  color: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'salesperson' | 'admin' | 'manager';
  permissions: string[];
  lastLogin: Date;
}

export interface CRMConfig {
  mapApiKey: string;
  company: {
    name: string;
    logo: string;
    colors: {
      primary: string;
      secondary: string;
    };
  };
  services: ServiceItem[];
}