export interface Fabric {
  id: number;
  name: string;
  width: number; // in meters
  grammage: number; // in g/m²
}

export interface ConversionHistory {
  id: number;
  fabric_name: string;
  kg: number;
  meters: number;
  cost_per_kg: number;
  cost_per_meter: number;
  timestamp: string;
}

export interface PackageHistory {
  id: number;
  name: string;
  package_qty: number;
  units_per_package: number;
  total_cost: number;
  cost_per_unit: number;
  timestamp: string;
}
