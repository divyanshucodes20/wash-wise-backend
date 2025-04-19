export interface LaundryItemType {
  id: string;
  type: string;
  quantity: number;
  weight: number;
  isAcceptable: boolean;
  charge?: number;
  laundryEntryId: string;
}