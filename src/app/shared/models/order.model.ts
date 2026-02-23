export interface Order {
  id?: number;
  orderNumber: string;
  skuCode: string;
  customerName: string;
  address: string;
  requestedQty: number;
  allocatedQty: number;
  status: 'PENDING' | 'PARTIAL' | 'COMPLETED';
  createdAt: string | Date;
  mrp: number;
}


